"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedBufferAttribute,
  Object3D,
  PlaneGeometry,
  Vector3,
  type InstancedMesh,
  type LineBasicMaterial,
} from "three";
import { nebulaFragment, nebulaVertex } from "@/shaders/nebula";
import { NebulaVolume } from "@/components/game/objects/NebulaVolume";
import { skillGroups, type SkillGroup } from "@/data/profile";
import { WORLD } from "@/lib/world";
import { createRng } from "@/lib/rng";
import { FONT_BODY, FONT_DISPLAY, palette } from "@/lib/palette";
import { runtime } from "@/lib/runtime";
import { useShaderTime } from "@/hooks/useShaderTime";
import { useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

const CENTER = new Vector3(...WORLD.skills.position);
const NEB_SCALE = WORLD.skills.size / 30;
const REVEAL_FAR = 100 * NEB_SCALE;
const REVEAL_NEAR = 40 * NEB_SCALE;
const LABEL_DISTANCE = 80 * NEB_SCALE;

const GROUP_COLORS: Record<SkillGroup["id"], string> = {
  frontend: palette.holo,
  backend: palette.signal,
  architecture: palette.bone,
  databases: palette.burnt,
  ai: "#9ff7d8",
};
/** Where each constellation sits inside the nebula (local space). */
const GROUP_CENTERS: Record<SkillGroup["id"], [number, number, number]> = {
  frontend: [-20, 3, 2],
  backend: [16, 14, -10],
  architecture: [18, -10, 8],
  databases: [-6, -16, -12],
  ai: [-4, 20, 14],
};

interface Star {
  name: string;
  group: SkillGroup["id"];
  position: Vector3;
}

function buildConstellations(): { stars: Star[]; lines: Float32Array } {
  const rng = createRng(808);
  const stars: Star[] = [];
  const segs: number[] = [];
  for (const g of skillGroups) {
    const c = GROUP_CENTERS[g.id];
    const spread = 4.5 + g.skills.length * 0.6;
    const groupStars: Vector3[] = [];
    const n = g.skills.length;
    g.skills.forEach((s, i) => {
      // fibonacci sphere → even spacing, fewer overlapping labels
      const y = 1 - (2 * (i + 0.5)) / n;
      const ring = Math.sqrt(1 - y * y);
      const a = i * 2.39996 + rng() * 0.3;
      const r = spread * (0.8 + rng() * 0.3);
      const p = new Vector3(c[0] + Math.cos(a) * ring * r, c[1] + y * r * 0.85, c[2] + Math.sin(a) * ring * r);
      groupStars.push(p);
      stars.push({ name: s.learning ? `${s.name} · learning` : s.name, group: g.id, position: p });
    });
    // constellation: chain each star to its nearest unchained neighbour
    const used = new Set<number>([0]);
    let cur = 0;
    while (used.size < groupStars.length) {
      let best = -1;
      let bestD = Infinity;
      groupStars.forEach((p, j) => {
        if (used.has(j)) return;
        const d = p.distanceTo(groupStars[cur]);
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      });
      segs.push(...groupStars[cur].toArray(), ...groupStars[best].toArray());
      used.add(best);
      cur = best;
    }
  }
  return { stars, lines: new Float32Array(segs) };
}

const dummy = new Object3D();


/**
 * Skill Nebula — a volumetric cloud (ray-marched on medium/high, layered
 * billboards on low). The skills inside are dim, unlabelled star clusters
 * until the nebula is scanned; then they brighten into labelled
 * constellations.
 */
export function SkillNebula() {
  const quality = useGame((s) => s.quality);
  const low = quality === "low";
  const scanned = useGame((s) => s.decoded.includes("skills"));
  const clouds = useRef<InstancedMesh>(null);
  const starMesh = useRef<InstancedMesh>(null);
  const lineMat = useRef<LineBasicMaterial>(null);
  const [labels, setLabels] = useState(false);
  const labelsRef = useRef(false);
  const count = low ? 10 : 22;

  const { stars, lines } = useMemo(() => buildConstellations(), []);

  const cloudGeo = useMemo(() => {
    const rng = createRng(4040);
    const g = new PlaneGeometry(1, 1);
    const scale = new Float32Array(count);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      scale[i] = 26 + rng() * 30;
      seed[i] = rng();
    }
    g.setAttribute("aScale", new InstancedBufferAttribute(scale, 1));
    g.setAttribute("aSeed", new InstancedBufferAttribute(seed, 1));
    return g;
  }, [count]);

  const cloudUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: low ? 0.34 : 0.22 },
      uRust: { value: new Color("#7a2a0e") },
      uAmber: { value: new Color(palette.signal) },
      uCyan: { value: new Color(palette.holo) },
    }),
    [low],
  );
  useShaderTime(cloudUniforms);

  // dim until scanned, then they light up
  const starColors = useMemo(
    () => stars.map((s) => new Color(GROUP_COLORS[s.group]).multiplyScalar(scanned ? 2.6 : 0.35)),
    [stars, scanned],
  );
  useEffect(() => {
    const sm = starMesh.current;
    if (!sm) return;
    stars.forEach((_, i) => sm.setColorAt(i, starColors[i]));
    if (sm.instanceColor) sm.instanceColor.needsUpdate = true;
  }, [stars, starColors]);

  const lineGeo = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(lines, 3));
    return g;
  }, [lines]);

  useDispose(cloudGeo, lineGeo);
  const placed = useRef(false);
  useFrame(({ clock }) => {
    const sm = starMesh.current;
    if (!placed.current && clouds.current) {
      const rng = createRng(5151);
      for (let i = 0; i < count; i++) {
        dummy.position.set((rng() - 0.5) * 60, (rng() - 0.5) * 34, (rng() - 0.5) * 50);
        dummy.updateMatrix();
        clouds.current.setMatrixAt(i, dummy.matrix);
      }
      clouds.current.instanceMatrix.needsUpdate = true;
      placed.current = true;
    }
    const d = runtime.ship.position.distanceTo(CENTER);
    const reveal = Math.min(Math.max((REVEAL_FAR - d) / (REVEAL_FAR - REVEAL_NEAR), 0), 1);
    if (sm) {
      const t = clock.elapsedTime;
      stars.forEach((s, i) => {
        dummy.position.copy(s.position);
        dummy.scale.setScalar((scanned ? 0.45 + reveal * 0.65 : 0.4) * (0.85 + 0.15 * Math.sin(t * 2 + i)));
        dummy.updateMatrix();
        sm.setMatrixAt(i, dummy.matrix);
      });
      sm.instanceMatrix.needsUpdate = true;
    }
    if (lineMat.current) lineMat.current.opacity = scanned ? reveal * 0.35 : 0;
    const want = scanned && d < LABEL_DISTANCE;
    if (want !== labelsRef.current) {
      labelsRef.current = want;
      setLabels(want);
    }
  });

  return (
    <>
    {quality !== "low" && <NebulaVolume quality={quality} />}
    <group position={WORLD.skills.position} scale={NEB_SCALE}>
      {low && (
        <instancedMesh ref={clouds} args={[cloudGeo, undefined, count]} frustumCulled={false}>
          <SharedShaderMaterial
            vertexShader={nebulaVertex}
            fragmentShader={nebulaFragment}
            uniforms={cloudUniforms}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </instancedMesh>
      )}
      <instancedMesh ref={starMesh} args={[undefined, undefined, stars.length]} frustumCulled={false}>
        <icosahedronGeometry args={[0.32, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial ref={lineMat} color={palette.signal} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} />
      </lineSegments>
      {labels && (
        <>
          {stars.map((s) => (
            <Billboard key={s.name} position={[s.position.x, s.position.y + 0.9, s.position.z]}>
              <Text font={FONT_BODY} fontSize={0.9} color={palette.bone} anchorX="center" anchorY="bottom" outlineWidth={0.02} outlineColor={palette.ink}>
                {s.name}
              </Text>
            </Billboard>
          ))}
          {skillGroups.map((g) => {
            const c = GROUP_CENTERS[g.id];
            return (
              <Billboard key={g.id} position={[c[0], c[1] + 4.5 + g.skills.length * 0.6, c[2]]}>
                <Text font={FONT_DISPLAY} fontSize={2} letterSpacing={0.18} anchorX="center" anchorY="middle">
                  {g.label.toUpperCase()}
                  <meshBasicMaterial color={GROUP_COLORS[g.id]} toneMapped={false} />
                </Text>
              </Billboard>
            );
          })}
        </>
      )}
    </group>
    </>
  );
}
