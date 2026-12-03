"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo } from "react";
import { Billboard } from "@react-three/drei";
import { AdditiveBlending } from "three";
import { planetVertex } from "@/shaders/surface";
import { surfaceVertex } from "@/shaders/common";
import { coronaFragment, starFragment } from "@/shaders/star";
import { STAR_RADIUS, WORLD } from "@/lib/world";
import { useShaderTime } from "@/hooks/useShaderTime";
import { useGame } from "@/store/game";

const CORONA_HALF = STAR_RADIUS * 3.2;

/**
 * Mansoura Prime — the system's only real light. A granulated photosphere
 * with limb darkening and a faint streamer corona. (The anamorphic flare
 * lives in post-processing, see Effects.)
 */
export function CoreStar() {
  const detail = useGame((s) => (s.quality === "low" ? 0 : 1));
  const surface = useMemo(() => ({ uTime: { value: 0 }, uDetail: { value: detail } }), [detail]);
  const corona = useMemo(() => ({ uTime: { value: 0 }, uStarR: { value: STAR_RADIUS / CORONA_HALF } }), []);
  useShaderTime(surface, corona);

  return (
    <group position={WORLD.education.position}>
      <mesh>
        <sphereGeometry args={[STAR_RADIUS, 96, 64]} />
        <SharedShaderMaterial vertexShader={planetVertex} fragmentShader={starFragment} uniforms={surface} />
      </mesh>
      <Billboard>
        <mesh renderOrder={1}>
          <planeGeometry args={[CORONA_HALF * 2, CORONA_HALF * 2]} />
          <SharedShaderMaterial
            vertexShader={surfaceVertex}
            fragmentShader={coronaFragment}
            uniforms={corona}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
