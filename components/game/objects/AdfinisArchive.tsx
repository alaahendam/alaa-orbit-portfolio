"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { OctahedronGeometry, Quaternion, Vector3, type Group } from "three";
import { planetVertex } from "@/shaders/surface";
import { iceFragment } from "@/shaders/ice";
import { WORLD } from "@/lib/world";
import { sunUniforms } from "@/lib/lighting";
import { createRng } from "@/lib/rng";
import { useDispose } from "@/hooks/useDispose";
import { Atmosphere } from "@/components/game/objects/Atmosphere";
import { NavLights, type NavLight } from "@/components/game/objects/NavLights";

const R = WORLD.adfinis.size;
const UP = new Vector3(0, 1, 0);
const SATS = 5;

/** Reflective crystal: picks up the sky through scene.environment. */
const crystal = { color: "#d6ecf5", metalness: 0.1, roughness: 0.06, envMapIntensity: 2.2 } as const;

/**
 * Adfinis Archive — an icy world crowned with reflective crystal spires.
 * Its satellites each carry the very same shard geometry (one shared
 * instance): a shared component library, made literal.
 */
export function AdfinisArchive() {
  const world = useRef<Group>(null);
  const sats = useRef<(Group | null)[]>([]);
  const uniforms = useMemo(() => ({ ...sunUniforms(), uRadius: { value: R } }), []);

  // the shared component
  const shard = useMemo(() => {
    const g = new OctahedronGeometry(1, 0);
    g.scale(0.32, 1.6, 0.32);
    g.translate(0, 1.2, 0); // base sits at the origin
    return g;
  }, []);
  useDispose(shard);

  const spires = useMemo(() => {
    const rng = createRng(1125);
    return Array.from({ length: 22 }, (_, i) => {
      // clustered fields of spires around three sites
      const site = new Vector3(...([[0.4, 0.8, 0.3], [-0.7, 0.1, 0.6], [0.2, -0.5, -0.8]] as const)[i % 3]).normalize();
      const d = site.add(new Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.5)).normalize();
      const tilt = new Quaternion().setFromUnitVectors(UP, d.clone().add(new Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.3)).normalize());
      return { position: d.multiplyScalar(R * 0.985), quaternion: tilt, scale: 1.6 + rng() * 4.5 };
    });
  }, []);

  const satLights = useMemo<NavLight[]>(() => [{ position: [0, 0.9, 0], kind: "white" }], []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (world.current) world.current.rotation.y += dt * 0.01;
    for (let i = 0; i < SATS; i++) {
      const s = sats.current[i];
      if (!s) continue;
      const a = t * (0.03 - i * 0.003) + (i / SATS) * Math.PI * 2;
      const r = R * (1.7 + i * 0.18);
      const incl = (i % 2 ? 1 : -1) * (0.25 + i * 0.12);
      s.position.set(Math.cos(a) * r, Math.sin(a) * r * Math.sin(incl), Math.sin(a) * r * Math.cos(incl));
      s.rotation.y = -a;
    }
  });

  return (
    <group position={WORLD.adfinis.position} rotation={[0.2, 0, -0.25]}>
      <group ref={world}>
        <mesh>
          <sphereGeometry args={[R, 128, 96]} />
          <SharedShaderMaterial vertexShader={planetVertex} fragmentShader={iceFragment} uniforms={uniforms} />
        </mesh>
        {spires.map((s, i) => (
          <mesh key={i} geometry={shard} position={s.position} quaternion={s.quaternion} scale={s.scale}>
            <meshStandardMaterial {...crystal} />
          </mesh>
        ))}
      </group>
      <Atmosphere radius={R} thickness={0.035} color="#7fc7ff" density={0.55} />
      {Array.from({ length: SATS }, (_, i) => (
        <group key={i} ref={(el) => void (sats.current[i] = el)}>
          {/* bus + panels */}
          <mesh>
            <boxGeometry args={[1.4, 1.1, 1.4]} />
            <meshStandardMaterial color="#9a9fa7" metalness={0.65} roughness={0.4} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * 2.4, 0, 0]}>
              <boxGeometry args={[3, 0.06, 1.2]} />
              <meshStandardMaterial color="#0d1b30" metalness={0.6} roughness={0.25} />
            </mesh>
          ))}
          {/* the same shard, reused by every satellite */}
          <mesh geometry={shard} position={[0, -0.55, 0]} rotation={[Math.PI, 0, 0]} scale={0.55}>
            <meshStandardMaterial {...crystal} />
          </mesh>
          <NavLights lights={satLights} size={0.12} period={2 + i * 0.3} />
        </group>
      ))}
    </group>
  );
}
