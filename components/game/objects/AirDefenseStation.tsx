"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, Object3D, Quaternion, Vector3, type Group, type InstancedMesh } from "three";
import { planetVertex } from "@/shaders/surface";
import { moonFragment } from "@/shaders/moon";
import { WORLD } from "@/lib/world";
import { sunUniforms } from "@/lib/lighting";
import { createRng } from "@/lib/rng";
import { useGame } from "@/store/game";
import { NavLights, type NavLight } from "@/components/game/objects/NavLights";

const R = WORLD["air-defense"].size;
const BAND_R = R * 1.005;
const UP = new Vector3(0, 1, 0);
const BLOCKS = 72;
const RADAR_ANGLES = [0.4, 2.5, 4.4];

const hullMat = { color: "#5b5f66", metalness: 0.75, roughness: 0.42 } as const;
const darkMat = { color: "#2e3136", metalness: 0.6, roughness: 0.55 } as const;

/** One radar array on the fortress band: mast, slowly sweeping dish, feed horn. */
function RadarArray({ angle, speed }: { angle: number; speed: number }) {
  const dish = useRef<Group>(null);
  const dir = useMemo(() => new Vector3(Math.cos(angle), 0, Math.sin(angle)), [angle]);
  const quat = useMemo(() => new Quaternion().setFromUnitVectors(UP, dir), [dir]);
  useFrame((_, dt) => {
    if (dish.current) dish.current.rotation.y += dt * speed;
  });
  return (
    <group position={dir.clone().multiplyScalar(BAND_R + R * 0.06)} quaternion={quat}>
      <mesh position={[0, R * 0.06, 0]}>
        <cylinderGeometry args={[R * 0.012, R * 0.02, R * 0.12, 8]} />
        <meshStandardMaterial {...darkMat} />
      </mesh>
      <group ref={dish} position={[0, R * 0.13, 0]}>
        <group rotation={[0, 0, 1.15]}>
          <mesh>
            <sphereGeometry args={[R * 0.09, 24, 8, 0, Math.PI * 2, 0, 0.75]} />
            <meshStandardMaterial color="#a9adb3" metalness={0.55} roughness={0.35} side={DoubleSide} />
          </mesh>
          <mesh position={[0, R * 0.05, 0]}>
            <cylinderGeometry args={[R * 0.004, R * 0.004, R * 0.1, 4]} />
            <meshStandardMaterial {...darkMat} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/**
 * Air Defense Station — a cratered, airless moon girdled by an armored
 * equatorial fortress band: slowly sweeping radar arrays, gun-metal blocks,
 * and aviation strobes. Everything is lit by the star alone.
 */
export function AirDefenseStation() {
  const moon = useRef<Group>(null);
  const blocks = useRef<InstancedMesh>(null);
  const detail = useGame((s) => (s.quality === "low" ? 0 : 1));
  const uniforms = useMemo(
    () => ({ ...sunUniforms(), uRadius: { value: R }, uDetail: { value: detail } }),
    [detail],
  );

  useLayoutEffect(() => {
    const m = blocks.current;
    if (!m) return;
    const rng = createRng(1921);
    const d = new Object3D();
    for (let i = 0; i < BLOCKS; i++) {
      const a = (i / BLOCKS) * Math.PI * 2 + rng() * 0.02;
      const h = R * (0.03 + rng() * 0.07);
      d.position.set(Math.cos(a) * (BAND_R + h * 0.5), (rng() - 0.5) * R * 0.1, Math.sin(a) * (BAND_R + h * 0.5));
      d.rotation.set(0, -a, 0);
      d.scale.set(h, R * (0.04 + rng() * 0.06), R * (0.05 + rng() * 0.06));
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  const lights = useMemo<NavLight[]>(() => {
    const list: NavLight[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = BAND_R + R * 0.075;
      list.push({ position: [Math.cos(a) * r, R * 0.07, Math.sin(a) * r], kind: i % 3 === 0 ? "white" : i % 2 ? "red" : "green", phase: i * 0.13 });
    }
    return list;
  }, []);

  useFrame((_, dt) => {
    if (moon.current) moon.current.rotation.y += dt * 0.012;
  });

  return (
    <group position={WORLD["air-defense"].position} rotation={[0.32, 0, 0.18]}>
      <group ref={moon}>
        <mesh>
          <sphereGeometry args={[R, 128, 96]} />
          <SharedShaderMaterial vertexShader={planetVertex} fragmentShader={moonFragment} uniforms={uniforms} />
        </mesh>
        {/* armored equatorial band: hexagonal cross-section ring + bulwark blocks */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[BAND_R, R * 0.045, 6, 160]} />
          <meshStandardMaterial {...hullMat} flatShading />
        </mesh>
        <instancedMesh ref={blocks} args={[undefined, undefined, BLOCKS]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial {...darkMat} />
        </instancedMesh>
        {RADAR_ANGLES.map((a, i) => (
          <RadarArray key={a} angle={a} speed={0.12 + i * 0.05} />
        ))}
        <NavLights lights={lights} size={R * 0.006} period={2.2} />
      </group>
    </group>
  );
}
