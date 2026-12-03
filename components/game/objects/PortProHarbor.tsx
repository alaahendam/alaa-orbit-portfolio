"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, Euler, Object3D, Vector3, type Group, type InstancedMesh } from "three";
import { planetVertex } from "@/shaders/surface";
import { harborFragment } from "@/shaders/planet";
import { ringFragment, ringVertex } from "@/shaders/rings";
import { WORLD } from "@/lib/world";
import { sunUniforms } from "@/lib/lighting";
import { createRng } from "@/lib/rng";
import { useShaderTime } from "@/hooks/useShaderTime";
import { Atmosphere } from "@/components/game/objects/Atmosphere";
import { NavLights, type NavLight } from "@/components/game/objects/NavLights";

const R = WORLD.portpro.size;
const RING_IN = R * 1.5;
const RING_OUT = R * 2.45;
const TILT = new Euler(0.42, 0, 0.18);
const CENTER = new Vector3(...WORLD.portpro.position);
const RING_NORMAL = new Vector3(0, 1, 0).applyEuler(TILT);

/** Convoy lanes inside the ring's inner edge, each on its own inclination. */
const LANES = [
  { radius: R * 1.22, incl: 0.25, node: 0.0, speed: 0.022, ships: 9 },
  { radius: R * 1.3, incl: -0.4, node: 1.3, speed: -0.017, ships: 8 },
  { radius: R * 1.38, incl: 0.65, node: 2.6, speed: 0.013, ships: 7 },
];
const SHIPS = LANES.reduce((n, l) => n + l.ships, 0);

const dummy = new Object3D();
const lane = new Object3D();
const steel = { color: "#8b9098", metalness: 0.6, roughness: 0.45 } as const;

/** An orbital dock: a truss frame with a berth and arms. */
function Dock({ angle, incl }: { angle: number; incl: number }) {
  const lights = useMemo<NavLight[]>(
    () => [
      { position: [3.4, 0, 0], kind: "red" },
      { position: [-3.4, 0, 0], kind: "green", phase: 0.5 },
    ],
    [],
  );
  const r = R * 1.18;
  return (
    <group rotation={[incl, angle, 0]}>
      <group position={[r, 0, 0]}>
        <mesh>
          <boxGeometry args={[6.5, 1.1, 1.1]} />
          <meshStandardMaterial {...steel} />
        </mesh>
        <mesh position={[0, 0, 2.2]}>
          <boxGeometry args={[4.2, 0.5, 3.4]} />
          <meshStandardMaterial color="#5f646b" metalness={0.7} roughness={0.4} />
        </mesh>
        {[-2.6, 2.6].map((x) => (
          <mesh key={x} position={[x, 0, -1.6]}>
            <boxGeometry args={[0.4, 0.4, 3.2]} />
            <meshStandardMaterial {...steel} />
          </mesh>
        ))}
        <NavLights lights={lights} size={0.2} period={1.4} />
      </group>
    </group>
  );
}

/**
 * PortPro Harbor — a ringed cargo world. Orbital docks and slow convoys of
 * container freighters trace their lanes inside the ring.
 */
export function PortProHarbor() {
  const planet = useRef<Group>(null);
  const hulls = useRef<InstancedMesh>(null);
  const cargo = useRef<InstancedMesh>(null);
  const engines = useRef<InstancedMesh>(null);

  const surface = useMemo(
    () => ({
      ...sunUniforms(),
      uTime: { value: 0 },
      uRadius: { value: R },
      uCenter: { value: CENTER },
      uRingNormal: { value: RING_NORMAL },
      uRingInner: { value: RING_IN },
      uRingOuter: { value: RING_OUT },
    }),
    [],
  );
  const ring = useMemo(
    () => ({
      ...sunUniforms(),
      uInner: { value: RING_IN },
      uOuter: { value: RING_OUT },
      uCenter: { value: CENTER },
      uPlanetR: { value: R },
      uRingNormal: { value: RING_NORMAL },
    }),
    [],
  );
  useShaderTime(surface);

  const ships = useMemo(() => {
    const rng = createRng(4242);
    return LANES.flatMap((l, li) =>
      // convoys: ships bunched in small groups along each lane
      Array.from({ length: l.ships }, (_, k) => ({ lane: li, offset: Math.floor(k / 3) * 2.1 + (k % 3) * 0.035 + rng() * 0.01 })),
    );
  }, []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (planet.current) planet.current.rotation.y += dt * 0.006;
    const h = hulls.current;
    const c = cargo.current;
    const e = engines.current;
    if (!h || !c || !e) return;
    ships.forEach((s, i) => {
      const L = LANES[s.lane];
      const a = s.offset + t * L.speed;
      lane.rotation.set(L.incl, L.node, 0);
      lane.updateMatrix();
      dummy.position.set(Math.cos(a) * L.radius, 0, Math.sin(a) * L.radius).applyMatrix4(lane.matrix);
      // nose along the direction of travel
      dummy.quaternion.setFromRotationMatrix(lane.matrix);
      // local +X → orbit tangent (-sin a, 0, cos a); flip for retrograde lanes
      dummy.rotateY(-a - Math.PI / 2 + (L.speed > 0 ? 0 : Math.PI));
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      h.setMatrixAt(i, dummy.matrix);
      dummy.translateY(0.55);
      dummy.updateMatrix();
      c.setMatrixAt(i, dummy.matrix);
      dummy.translateY(-0.55);
      dummy.translateX(-2.2);
      dummy.updateMatrix();
      e.setMatrixAt(i, dummy.matrix);
    });
    h.instanceMatrix.needsUpdate = true;
    c.instanceMatrix.needsUpdate = true;
    e.instanceMatrix.needsUpdate = true;
  });

  return (
    <group position={WORLD.portpro.position} rotation={TILT}>
      <group ref={planet}>
        <mesh>
          <sphereGeometry args={[R, 128, 96]} />
          <SharedShaderMaterial vertexShader={planetVertex} fragmentShader={harborFragment} uniforms={surface} />
        </mesh>
      </group>
      <Atmosphere radius={R} thickness={0.045} color="#5d8ad6" density={0.9} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[RING_IN, RING_OUT, 256, 1]} />
        <SharedShaderMaterial
          vertexShader={ringVertex}
          fragmentShader={ringFragment}
          uniforms={ring}
          transparent
          premultipliedAlpha
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
      {[0.4, 2.5, 4.6].map((a, i) => (
        <Dock key={a} angle={a} incl={(i - 1) * 0.3} />
      ))}
      {/* convoys: hull + container stack + engine glow (oriented along +X) */}
      <instancedMesh ref={hulls} args={[undefined, undefined, SHIPS]} frustumCulled={false}>
        <boxGeometry args={[4.2, 0.6, 0.9]} />
        <meshStandardMaterial {...steel} />
      </instancedMesh>
      <instancedMesh ref={cargo} args={[undefined, undefined, SHIPS]} frustumCulled={false}>
        <boxGeometry args={[3, 0.6, 0.8]} />
        <meshStandardMaterial color="#8a5a34" metalness={0.3} roughness={0.7} />
      </instancedMesh>
      <instancedMesh ref={engines} args={[undefined, undefined, SHIPS]} frustumCulled={false}>
        <sphereGeometry args={[0.28, 6, 4]} />
        <meshBasicMaterial color={[1.4, 2.0, 3.2]} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
