"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  IcosahedronGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Group,
  type Mesh,
} from "three";
import { beamFragment, beamVertex } from "@/shaders/beam";
import { WORLD } from "@/lib/world";
import { createNoise3 } from "@/lib/rng";
import { palette } from "@/lib/palette";
import { useBeamUniforms, useShaderTime } from "@/hooks/useShaderTime";
import { useDispose } from "@/hooks/useDispose";

/** Lumpy asteroid from a displaced icosphere (CPU noise, computed once). */
export function makeAsteroid(radius: number, seed: number, detail = 3, roughness = 0.32): BufferGeometry {
  const g = new IcosahedronGeometry(radius, detail);
  const noise = createNoise3(seed);
  const p = g.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const d = noise(n.x * 1.6, n.y * 1.6, n.z * 1.6) * 0.75 + noise(n.x * 4, n.y * 4, n.z * 4) * 0.25;
    v.copy(n).multiplyScalar(radius * (1 + d * roughness));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const ROCKS = [
  { r: 3.1, seed: 11, orbit: 5.2, speed: 0.22, phase: 0, tilt: 0.2 },
  { r: 2.5, seed: 23, orbit: 5.2, speed: 0.22, phase: Math.PI, tilt: 0.2 },
  { r: 1.8, seed: 37, orbit: 8.4, speed: -0.14, phase: 1.2, tilt: -0.5 },
  { r: 1.5, seed: 41, orbit: 8.4, speed: -0.14, phase: 1.2 + Math.PI, tilt: -0.5 },
];
const LINKS: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [0, 3],
  [1, 2],
];

const UP = new Vector3(0, 1, 0);
const a = new Vector3();
const b = new Vector3();
const dir = new Vector3();
const q = new Quaternion();

/** Al Manaseer Belt — asteroids bound together by light beams: a team. */
export function ManaseerBelt() {
  const rocks = useRef<(Group | null)[]>([]);
  const links = useRef<(Mesh | null)[]>([]);
  const geos = useMemo(() => ROCKS.map((r) => makeAsteroid(r.r, r.seed)), []);
  useDispose(geos);
  const amber = useBeamUniforms(palette.signal, 0.85, 5, 9);
  const cyan = useBeamUniforms(palette.holo, 0.7, -4, 7);
  useShaderTime(amber, cyan);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    ROCKS.forEach((cfg, i) => {
      const g = rocks.current[i];
      if (!g) return;
      const ang = cfg.phase + t * cfg.speed;
      g.position.set(Math.cos(ang) * cfg.orbit, Math.sin(ang) * cfg.orbit * Math.sin(cfg.tilt), Math.sin(ang) * cfg.orbit * Math.cos(cfg.tilt));
      g.rotation.x = t * 0.1 * (i + 1);
      g.rotation.y = t * 0.07 * (i + 2);
    });
    LINKS.forEach(([i, j], k) => {
      const m = links.current[k];
      const ga = rocks.current[i];
      const gb = rocks.current[j];
      if (!m || !ga || !gb) return;
      a.copy(ga.position);
      b.copy(gb.position);
      dir.subVectors(b, a);
      const len = dir.length();
      m.position.copy(a).addScaledVector(dir, 0.5);
      q.setFromUnitVectors(UP, dir.divideScalar(len));
      m.quaternion.copy(q);
      m.scale.set(1, len, 1);
    });
  });

  return (
    <group position={WORLD.manaseer.position} scale={WORLD.manaseer.size / 10}>
      {ROCKS.map((cfg, i) => (
        <group key={cfg.seed} ref={(el) => void (rocks.current[i] = el)}>
          <mesh geometry={geos[i]}>
            <meshStandardMaterial color={palette.rock} roughness={0.95} metalness={0.05} flatShading />
          </mesh>
          {/* beacon core where the beams anchor */}
          <mesh>
            <sphereGeometry args={[0.35, 10, 10]} />
            <meshBasicMaterial color={i < 2 ? [3, 1.3, 0.35] : [0.5, 2.6, 3]} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {LINKS.map((_, k) => (
        <mesh key={k} ref={(el) => void (links.current[k] = el)}>
          <cylinderGeometry args={[0.09, 0.09, 1, 6, 1, true]} />
          <shaderMaterial
            vertexShader={beamVertex}
            fragmentShader={beamFragment}
            uniforms={k % 2 === 0 ? amber : cyan}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      ))}
    </group>
  );
}
