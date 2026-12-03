"use client";

import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, Object3D, type Group, type InstancedMesh, type MeshBasicMaterial } from "three";
import { WORLD } from "@/lib/world";
import { createRng } from "@/lib/rng";

const S = WORLD.certifications.size / 4.5; // model units → world
const DEBRIS = 48;
const dummy = new Object3D();

const foil = { color: "#8c6a30", metalness: 0.92, roughness: 0.34 } as const;
const frame = { color: "#7b8088", metalness: 0.7, roughness: 0.45 } as const;
const pv = { color: "#0b1626", metalness: 0.55, roughness: 0.28 } as const;

/**
 * Certifications — an old derelict satellite, tumbling slowly inside its own
 * debris field: tarnished gold foil, one snapped solar wing, a dish, and a
 * beacon that still (barely) flickers.
 */
export function DerelictSatellite() {
  const tumble = useRef<Group>(null);
  const field = useRef<Group>(null);
  const debris = useRef<InstancedMesh>(null);
  const beacon = useRef<MeshBasicMaterial>(null);

  useLayoutEffect(() => {
    const m = debris.current;
    if (!m) return;
    const rng = createRng(404);
    for (let i = 0; i < DEBRIS; i++) {
      const r = 3 + Math.pow(rng(), 0.7) * 9;
      const th = rng() * Math.PI * 2;
      const ph = Math.acos(rng() * 2 - 1);
      dummy.position.set(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.6, r * Math.sin(ph) * Math.sin(th));
      dummy.rotation.set(rng() * 6, rng() * 6, rng() * 6);
      const s = 0.08 + Math.pow(rng(), 3) * 0.6;
      dummy.scale.set(s * (1 + rng() * 3), s * 0.15, s * (1 + rng()));
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ clock }, dt) => {
    if (tumble.current) {
      tumble.current.rotation.x += dt * 0.045;
      tumble.current.rotation.y += dt * 0.03;
      tumble.current.rotation.z += dt * 0.017;
    }
    if (field.current) field.current.rotation.y += dt * 0.012;
    if (beacon.current) {
      // a dying strobe: rare, uneven flickers
      const t = clock.elapsedTime;
      const on = Math.sin(t * 2.1) > 0.97 || (Math.sin(t * 7.3) > 0.995 && Math.sin(t * 0.7) > 0);
      beacon.current.color.setRGB(on ? 5 : 0.03, on ? 1.2 : 0.01, on ? 0.4 : 0.01);
    }
  });

  return (
    <group position={WORLD.certifications.position} scale={S}>
      <group ref={tumble}>
        {/* bus wrapped in foil */}
        <mesh>
          <cylinderGeometry args={[0.9, 0.9, 2.4, 8]} />
          <meshStandardMaterial {...foil} flatShading />
        </mesh>
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.6, 0.9, 0.3, 8]} />
          <meshStandardMaterial {...frame} />
        </mesh>
        {/* intact wing */}
        <mesh position={[-1.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 1.2, 4]} />
          <meshStandardMaterial {...frame} />
        </mesh>
        <mesh position={[-3.9, 0, 0]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[3.6, 0.04, 1.5]} />
          <meshStandardMaterial {...pv} />
        </mesh>
        {/* snapped wing, hanging by its harness */}
        <mesh position={[1.3, 0, 0]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.05, 0.05, 0.8, 4]} />
          <meshStandardMaterial {...frame} />
        </mesh>
        <mesh position={[2.7, -1.1, 0.5]} rotation={[-1.1, 0.5, -0.8]}>
          <boxGeometry args={[2.4, 0.04, 1.5]} />
          <meshStandardMaterial {...pv} />
        </mesh>
        {/* dish + antenna */}
        <mesh position={[0, -1.6, 0.4]} rotation={[2.4, 0, 0]}>
          <sphereGeometry args={[0.85, 16, 6, 0, Math.PI * 2, 0, 0.9]} />
          <meshStandardMaterial color="#b7b2a6" metalness={0.6} roughness={0.5} side={DoubleSide} />
        </mesh>
        <mesh position={[0.35, 2.3, 0.3]} rotation={[0.2, 0, -0.35]}>
          <cylinderGeometry args={[0.02, 0.02, 2, 4]} />
          <meshStandardMaterial {...frame} />
        </mesh>
        <mesh position={[0.7, 3.2, 0.5]}>
          <sphereGeometry args={[0.07, 6, 4]} />
          <meshBasicMaterial ref={beacon} toneMapped={false} />
        </mesh>
      </group>
      <group ref={field}>
        <instancedMesh ref={debris} args={[undefined, undefined, DEBRIS]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#6d6a64" metalness={0.7} roughness={0.5} />
        </instancedMesh>
      </group>
    </group>
  );
}
