"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  IcosahedronGeometry,
  Object3D,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Group,
  type InstancedMesh,
  type Mesh,
} from "three";
import { beamFragment, beamVertex } from "@/shaders/beam";
import { WORLD } from "@/lib/world";
import { createNoise3, createRng } from "@/lib/rng";
import { useBeamUniforms, useShaderTime } from "@/hooks/useShaderTime";
import { useDispose } from "@/hooks/useDispose";
import { useGame, type Quality } from "@/store/game";

/** Lumpy asteroid from a displaced icosphere (CPU noise, computed once). */
export function makeAsteroid(radius: number, seed: number, detail = 3, roughness = 0.32): BufferGeometry {
  const g = new IcosahedronGeometry(radius, detail);
  const noise = createNoise3(seed);
  const p = g.attributes.position;
  const v = new Vector3();
  const n = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    n.copy(v).normalize();
    const d =
      noise(n.x * 1.4, n.y * 1.4, n.z * 1.4) * 0.7 +
      noise(n.x * 3.5, n.y * 3.5, n.z * 3.5) * 0.22 +
      noise(n.x * 9, n.y * 9, n.z * 9) * 0.08;
    v.copy(n).multiplyScalar(radius * (1 + d * roughness));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

const SPREAD = WORLD.manaseer.size;
const COUNTS: Record<Quality, number> = { low: 60, medium: 120, high: 180 };
const TEAM = [
  { pos: [-24, 6, 10], r: 9, seed: 11 },
  { pos: [18, -4, 20], r: 7.5, seed: 23 },
  { pos: [10, 10, -26], r: 8, seed: 37 },
  { pos: [-14, -8, -18], r: 6.5, seed: 41 },
] as const;
const LINKS: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 0],
  [0, 2],
];

const UP = new Vector3(0, 1, 0);
const a = new Vector3();
const b = new Vector3();
const dir = new Vector3();
const q = new Quaternion();
const dummy = new Object3D();
const rock = { color: "#7d736b", roughness: 0.96, metalness: 0.02 } as const;

/**
 * Al Manaseer Belt — a slow-drifting asteroid cluster. Four larger "team"
 * rocks carry beacons and are linked by faint laser comms, with small data
 * packets travelling between them: nothing here moves alone.
 */
export function ManaseerBelt() {
  const quality = useGame((s) => s.quality);
  const count = COUNTS[quality];
  const cluster = useRef<Group>(null);
  const team = useRef<(Group | null)[]>([]);
  const links = useRef<(Mesh | null)[]>([]);
  const packets = useRef<(Mesh | null)[]>([]);
  const fields = useRef<(InstancedMesh | null)[]>([]);

  const baseGeos = useMemo(() => [makeAsteroid(1, 3, 2), makeAsteroid(1, 7, 2, 0.4), makeAsteroid(1, 19, 2, 0.25)], []);
  const teamGeos = useMemo(() => TEAM.map((t) => makeAsteroid(t.r, t.seed, 4, 0.34)), []);
  useDispose(baseGeos, teamGeos);
  const beam = useBeamUniforms("#9fe9ff", 0.16, 3, 6);
  useShaderTime(beam);

  // distribute rocks once: flattened cloud, heavy-tailed sizes
  useLayoutEffect(() => {
    const rng = createRng(808);
    const per = Math.ceil(count / baseGeos.length);
    fields.current.forEach((m) => {
      if (!m) return;
      for (let i = 0; i < per; i++) {
        const r = SPREAD * Math.pow(rng(), 0.6);
        const th = rng() * Math.PI * 2;
        dummy.position.set(Math.cos(th) * r, (rng() - 0.5) * SPREAD * 0.35, Math.sin(th) * r);
        dummy.rotation.set(rng() * 6, rng() * 6, rng() * 6);
        const s = 0.9 + Math.pow(rng(), 3) * 6.5;
        dummy.scale.set(s, s * (0.7 + rng() * 0.5), s * (0.8 + rng() * 0.4));
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.count = per;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    });
  }, [count, baseGeos.length]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (cluster.current) cluster.current.rotation.y += dt * 0.01;
    TEAM.forEach((cfg, i) => {
      const g = team.current[i];
      if (!g) return;
      g.position.set(cfg.pos[0] + Math.sin(t * 0.05 + i) * 1.5, cfg.pos[1] + Math.cos(t * 0.04 + i) * 1.2, cfg.pos[2]);
      g.rotation.x = t * 0.02 * (i + 1);
      g.rotation.y = t * 0.015 * (i + 2);
    });
    LINKS.forEach(([i, j], k) => {
      const m = links.current[k];
      const ga = team.current[i];
      const gb = team.current[j];
      if (!m || !ga || !gb) return;
      a.copy(ga.position);
      b.copy(gb.position);
      dir.subVectors(b, a);
      const len = dir.length();
      m.position.copy(a).addScaledVector(dir, 0.5);
      q.setFromUnitVectors(UP, dir.divideScalar(len));
      m.quaternion.copy(q);
      m.scale.set(1, len, 1);
      // a data packet riding the link
      const p = packets.current[k];
      if (p) {
        const f = (t * 0.18 + k * 0.37) % 1;
        p.position.copy(a).addScaledVector(dir, len * f);
        p.visible = f > 0.05 && f < 0.95;
      }
    });
  });

  return (
    <group position={WORLD.manaseer.position}>
      <group ref={cluster}>
        {baseGeos.map((g, i) => (
          <instancedMesh
            key={i}
            ref={(el) => void (fields.current[i] = el)}
            args={[g, undefined, Math.ceil(COUNTS.high / baseGeos.length)]}
          >
            <meshStandardMaterial {...rock} />
          </instancedMesh>
        ))}
        {TEAM.map((cfg, i) => (
          <group key={cfg.seed} ref={(el) => void (team.current[i] = el)} position={[...cfg.pos]}>
            <mesh geometry={teamGeos[i]}>
              <meshStandardMaterial {...rock} color="#867b72" />
            </mesh>
            {/* comm beacon on the surface */}
            <mesh position={[0, cfg.r * 1.02, 0]}>
              <sphereGeometry args={[0.28, 8, 6]} />
              <meshBasicMaterial color={[4, 2.4, 1.1]} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {LINKS.map((_, k) => (
          <mesh key={k} ref={(el) => void (links.current[k] = el)}>
            <cylinderGeometry args={[0.05, 0.05, 1, 5, 1, true]} />
            <SharedShaderMaterial
              vertexShader={beamVertex}
              fragmentShader={beamFragment}
              uniforms={beam}
              transparent
              depthWrite={false}
              blending={AdditiveBlending}
            />
          </mesh>
        ))}
        {LINKS.map((_, k) => (
          <mesh key={k} ref={(el) => void (packets.current[k] = el)}>
            <sphereGeometry args={[0.18, 6, 4]} />
            <meshBasicMaterial color={[1.6, 3.2, 3.6]} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
