"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, type Group } from "three";
import { surfaceVertex } from "@/shaders/common";
import { coronaFragment, starFragment } from "@/shaders/star";
import { STAR_RADIUS, WORLD } from "@/lib/world";
import { useShaderTime } from "@/hooks/useShaderTime";
import { useGame } from "@/store/game";
import { Billboard } from "@react-three/drei";

const STAR_R = STAR_RADIUS;
const CORONA_HALF = STAR_RADIUS * 3.3;

/** Mansoura Prime — the pulsing plasma star at the heart of the system (Education). */
export function CoreStar() {
  const group = useRef<Group>(null);
  const surface = useMemo(() => ({ uTime: { value: 0 }, uPulse: { value: 0 } }), []);
  const corona = useMemo(
    () => ({ uTime: { value: 0 }, uPulse: { value: 0 }, uStarR: { value: STAR_R / CORONA_HALF } }),
    [],
  );
  useShaderTime(surface, corona);

  useFrame(({ clock }) => {
    const reduced = useGame.getState().reducedMotion;
    const pulse = reduced ? 0 : Math.pow(Math.sin(clock.elapsedTime * 1.1) * 0.5 + 0.5, 3);
    surface.uPulse.value = pulse;
    corona.uPulse.value = pulse;
    if (group.current) group.current.scale.setScalar(1 + pulse * 0.025);
  });

  return (
    <group ref={group} position={WORLD.education.position}>
      <mesh>
        <sphereGeometry args={[STAR_R, 64, 64]} />
        <shaderMaterial vertexShader={surfaceVertex} fragmentShader={starFragment} uniforms={surface} />
      </mesh>
      <Billboard>
        <mesh renderOrder={1}>
          <planeGeometry args={[CORONA_HALF * 2, CORONA_HALF * 2]} />
          <shaderMaterial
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
