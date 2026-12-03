"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, MeshBasicMaterial } from "three";
import { WORLD } from "@/lib/world";
import { palette } from "@/lib/palette";
import { useGame } from "@/store/game";

const MODULES = 12;
const RADIUS = 9;
const ARC = ((Math.PI * 2) / MODULES) * 0.9;
const PERIOD = 7;

/** ASSET Ring — independent modules that drift apart and snap back: micro-frontends. */
export function AssetRing() {
  const ring = useRef<Group>(null);
  const modules = useRef<(Group | null)[]>([]);
  const joints = useRef<(MeshBasicMaterial | null)[]>([]);
  const core = useRef<Group>(null);

  useFrame(({ clock }, dt) => {
    const reduced = useGame.getState().reducedMotion;
    const t = clock.elapsedTime;
    if (ring.current) ring.current.rotation.z += dt * 0.08;
    if (core.current) core.current.rotation.y += dt * 0.6;
    for (let i = 0; i < MODULES; i++) {
      const g = modules.current[i];
      if (!g) continue;
      // each module has its own deploy cycle; staggered like independent releases
      const local = ((t + i * 0.37) % PERIOD) / PERIOD;
      const apart = reduced ? 0 : Math.max(0, Math.sin(local * Math.PI * 2)) ** 3;
      const mid = (i + 0.5) * ((Math.PI * 2) / MODULES);
      g.position.set(Math.cos(mid) * apart * 3.2, Math.sin(mid) * apart * 3.2, Math.sin(local * Math.PI * 2) * apart * 1.5);
      g.rotation.z = i * ((Math.PI * 2) / MODULES) + apart * 0.12;
      const j = joints.current[i];
      if (j) {
        const snapped = 1 - Math.min(apart * 4, 1);
        j.color.setRGB(0.3 + snapped * 0.5, 1.2 + snapped * 2.2, 1.4 + snapped * 2.4);
        j.opacity = 0.25 + snapped * 0.75;
      }
    }
  });

  return (
    <group position={WORLD.asset.position} rotation={[1.1, 0.4, 0]} scale={WORLD.asset.size / RADIUS}>
      <group ref={ring}>
        {Array.from({ length: MODULES }, (_, i) => (
          <group key={i} ref={(el) => void (modules.current[i] = el)}>
            <mesh>
              <torusGeometry args={[RADIUS, 1.15, 6, 10, ARC]} />
              <meshStandardMaterial
                color="#6b717c"
                metalness={0.6}
                roughness={0.4}
                emissive="#1a2a30"
                emissiveIntensity={1}
                flatShading
              />
            </mesh>
            {/* inner habitat strip */}
            <mesh>
              <torusGeometry args={[RADIUS - 1.05, 0.12, 4, 10, ARC]} />
              <meshBasicMaterial color={[2.2, 0.95, 0.3]} toneMapped={false} />
            </mesh>
            {/* snap joint at the module's leading edge */}
            <mesh position={[Math.cos(ARC) * RADIUS, Math.sin(ARC) * RADIUS, 0]}>
              <boxGeometry args={[0.6, 0.6, 2.6]} />
              <meshBasicMaterial ref={(el) => void (joints.current[i] = el)} toneMapped={false} transparent />
            </mesh>
          </group>
        ))}
        {/* hub + spokes */}
        <group ref={core}>
          <mesh>
            <octahedronGeometry args={[1.8, 0]} />
            <meshStandardMaterial color="#2a2e35" metalness={0.8} roughness={0.3} emissive={palette.signal} emissiveIntensity={0.25} flatShading />
          </mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} rotation={[0, 0, (k * Math.PI) / 3]}>
              <boxGeometry args={[RADIUS * 2 - 2.4, 0.08, 0.08]} />
              <meshBasicMaterial color={[0.3, 1.4, 1.6]} toneMapped={false} transparent opacity={0.5} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
