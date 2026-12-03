"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, Color, Object3D, type InstancedMesh } from "three";
import { surfaceVertex } from "@/shaders/common";
import { harborFragment } from "@/shaders/planet";
import { WORLD } from "@/lib/world";
import { createRng } from "@/lib/rng";
import { palette } from "@/lib/palette";
import { useShaderTime } from "@/hooks/useShaderTime";

const PLANET_R = 7;
const LANES = [
  { radius: 11, tilt: [0.12, 0, 0.05] as const, speed: 0.12, ships: 12 },
  { radius: 13.5, tilt: [-0.35, 0, 0.25] as const, speed: -0.08, ships: 10 },
  { radius: 16, tilt: [0.5, 0, -0.3] as const, speed: 0.06, ships: 8 },
];
const SHIPS = LANES.reduce((n, l) => n + l.ships, 0);
const CONTAINER_COLORS = [palette.signal, palette.burnt, palette.bone, palette.holo, "#8b5a2b"];

const dummy = new Object3D();
const laneObj = new Object3D();

/** PortPro Harbor — a cargo world with container ships holding their docking lanes. */
export function PortProHarbor() {
  const hulls = useRef<InstancedMesh>(null);
  const cargo = useRef<InstancedMesh>(null);
  const uniforms = useMemo(() => ({ uTime: { value: 0 } }), []);
  useShaderTime(uniforms);

  const ships = useMemo(() => {
    const rng = createRng(4242);
    const list: { lane: number; offset: number; color: Color; wobble: number }[] = [];
    LANES.forEach((lane, li) => {
      for (let k = 0; k < lane.ships; k++) {
        list.push({
          lane: li,
          offset: (k / lane.ships) * Math.PI * 2 + rng() * 0.2,
          color: new Color(CONTAINER_COLORS[Math.floor(rng() * CONTAINER_COLORS.length)]).multiplyScalar(0.9),
          wobble: rng() * 6,
        });
      }
    });
    return list;
  }, []);

  useLayoutEffect(() => {
    ships.forEach((s, i) => cargo.current?.setColorAt(i, s.color));
    if (cargo.current?.instanceColor) cargo.current.instanceColor.needsUpdate = true;
  }, [ships]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (!hulls.current || !cargo.current) return;
    ships.forEach((s, i) => {
      const lane = LANES[s.lane];
      const a = s.offset + t * lane.speed;
      laneObj.rotation.set(lane.tilt[0], lane.tilt[1], lane.tilt[2]);
      laneObj.updateMatrix();
      dummy.position.set(Math.cos(a) * lane.radius, Math.sin(t * 0.8 + s.wobble) * 0.08, Math.sin(a) * lane.radius);
      dummy.position.applyMatrix4(laneObj.matrix);
      // face along the direction of travel
      dummy.rotation.set(lane.tilt[0], -a + (lane.speed > 0 ? 0 : Math.PI), lane.tilt[2]);
      dummy.updateMatrix();
      hulls.current!.setMatrixAt(i, dummy.matrix);
      dummy.position.y += 0.32;
      dummy.updateMatrix();
      cargo.current!.setMatrixAt(i, dummy.matrix);
    });
    hulls.current.instanceMatrix.needsUpdate = true;
    cargo.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={WORLD.portpro.position} scale={WORLD.portpro.size / PLANET_R}>
      <mesh rotation={[0.3, 0, 0.1]}>
        <sphereGeometry args={[PLANET_R, 64, 64]} />
        <shaderMaterial vertexShader={surfaceVertex} fragmentShader={harborFragment} uniforms={uniforms} />
      </mesh>
      {/* docking lanes */}
      {LANES.map((lane, i) => (
        <group key={i} rotation={[lane.tilt[0], lane.tilt[1], lane.tilt[2]]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[lane.radius, 0.035, 4, 160]} />
            <meshBasicMaterial
              color={i === 0 ? [2.2, 0.9, 0.25] : [0.35, 1.5, 1.7]}
              toneMapped={false}
              transparent
              opacity={0.55}
              blending={AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
      <instancedMesh ref={hulls} args={[undefined, undefined, SHIPS]} frustumCulled={false}>
        <boxGeometry args={[0.38, 0.22, 1.5]} />
        <meshStandardMaterial color="#3a3f47" metalness={0.6} roughness={0.5} flatShading />
      </instancedMesh>
      <instancedMesh ref={cargo} args={[undefined, undefined, SHIPS]} frustumCulled={false}>
        <boxGeometry args={[0.34, 0.42, 1.1]} />
        <meshStandardMaterial roughness={0.7} emissive={palette.signal} emissiveIntensity={0.08} />
      </instancedMesh>
    </group>
  );
}
