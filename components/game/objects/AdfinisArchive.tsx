"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, OctahedronGeometry, Quaternion, Vector3, type Group, type Mesh } from "three";
import { surfaceVertex } from "@/shaders/common";
import { crystalFragment } from "@/shaders/crystal";
import { beamFragment, beamVertex } from "@/shaders/beam";
import { WORLD } from "@/lib/world";
import { createRng } from "@/lib/rng";
import { palette } from "@/lib/palette";
import { useBeamUniforms, useShaderTime, type Uniforms } from "@/hooks/useShaderTime";
import { useDispose } from "@/hooks/useDispose";

const UP = new Vector3(0, 1, 0);
const PORTALS = 4;
const tmp = new Vector3();
const q = new Quaternion();

/**
 * Adfinis Archive — a crystal planet. Every shard is literally the SAME
 * geometry instance, re-used by the core and by each satellite portal:
 * a shared component library, rendered.
 */
export function AdfinisArchive() {
  const portals = useRef<(Group | null)[]>([]);
  const links = useRef<(Mesh | null)[]>([]);
  const core = useRef<Group>(null);
  const crystal = useMemo<Uniforms>(() => ({ uTime: { value: 0 }, uGlow: { value: 0.6 } }), []);
  const beam = useBeamUniforms(palette.holo, 0.8, 6, 14);
  useShaderTime(crystal, beam);

  // the shared component
  const shard = useMemo(() => {
    const g = new OctahedronGeometry(1, 0);
    g.scale(0.55, 1.9, 0.55);
    return g;
  }, []);
  useDispose(shard);

  const shards = useMemo(() => {
    const rng = createRng(1125);
    return Array.from({ length: 16 }, () => {
      const d = new Vector3(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1).normalize();
      return {
        position: d.clone().multiplyScalar(4.3),
        quaternion: new Quaternion().setFromUnitVectors(UP, d),
        scale: 0.8 + rng() * 1.1,
      };
    });
  }, []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (core.current) core.current.rotation.y += dt * 0.1;
    for (let i = 0; i < PORTALS; i++) {
      const p = portals.current[i];
      const l = links.current[i];
      if (!p || !l) continue;
      const a = t * 0.18 + (i / PORTALS) * Math.PI * 2;
      const tilt = (i % 2 ? 1 : -1) * 0.45;
      p.position.set(Math.cos(a) * 12, Math.sin(a) * 12 * Math.sin(tilt), Math.sin(a) * 12 * Math.cos(tilt));
      p.rotation.y = -a;
      tmp.copy(p.position);
      const len = tmp.length() - 5;
      l.position.copy(tmp).multiplyScalar(0.5 + 2.5 / tmp.length());
      q.setFromUnitVectors(UP, tmp.normalize());
      l.quaternion.copy(q);
      l.scale.set(1, len, 1);
    }
  });

  const crystalMat = (
    <shaderMaterial vertexShader={surfaceVertex} fragmentShader={crystalFragment} uniforms={crystal} />
  );

  return (
    <group position={WORLD.adfinis.position} scale={WORLD.adfinis.size / 4.6}>
      <group ref={core}>
        <mesh>
          <icosahedronGeometry args={[4.6, 1]} />
          {crystalMat}
        </mesh>
        {shards.map((s, i) => (
          <mesh key={i} geometry={shard} position={s.position} quaternion={s.quaternion} scale={s.scale}>
            {crystalMat}
          </mesh>
        ))}
      </group>
      {Array.from({ length: PORTALS }, (_, i) => (
        <group key={i} ref={(el) => void (portals.current[i] = el)}>
          <mesh>
            <torusGeometry args={[1.5, 0.12, 6, 32]} />
            <meshStandardMaterial color="#3a3f47" metalness={0.8} roughness={0.3} emissive={palette.holo} emissiveIntensity={0.3} />
          </mesh>
          {/* the same shard, reused inside every portal */}
          <mesh geometry={shard} scale={0.6}>
            {crystalMat}
          </mesh>
        </group>
      ))}
      {Array.from({ length: PORTALS }, (_, i) => (
        <mesh key={i} ref={(el) => void (links.current[i] = el)}>
          <cylinderGeometry args={[0.06, 0.06, 1, 6, 1, true]} />
          <shaderMaterial
            vertexShader={beamVertex}
            fragmentShader={beamFragment}
            uniforms={beam}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
