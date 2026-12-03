"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo } from "react";
import { AdditiveBlending, Color } from "three";
import { atmosphereFragment, atmosphereVertex } from "@/shaders/atmosphere";
import { sunUniforms } from "@/lib/lighting";

interface AtmosphereProps {
  radius: number;
  /** shell thickness as a fraction of radius */
  thickness?: number;
  color: string;
  density?: number;
}

/** Thin scattering shell around a planet. */
export function Atmosphere({ radius, thickness = 0.05, color, density = 1 }: AtmosphereProps) {
  const uniforms = useMemo(
    () => ({ ...sunUniforms(), uRayleigh: { value: new Color(color) }, uDensity: { value: density } }),
    [color, density],
  );
  return (
    <mesh scale={radius * (1 + thickness)}>
      <sphereGeometry args={[1, 64, 48]} />
      <SharedShaderMaterial
        vertexShader={atmosphereVertex}
        fragmentShader={atmosphereFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </mesh>
  );
}
