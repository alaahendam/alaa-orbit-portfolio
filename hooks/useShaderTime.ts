"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, type IUniform } from "three";
import { useGame } from "@/store/game";

export type Uniforms = Record<string, IUniform>;

/** Advance `uTime` on any number of uniform objects (slowed under reduced motion). */
export function useShaderTime(...uniformSets: Uniforms[]): void {
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (useGame.getState().reducedMotion ? 0.35 : 1);
    for (const u of uniformSets) if (u.uTime) u.uTime.value = t;
  });
}

export function useBeamUniforms(color: string, opacity = 0.6, speed = 4, bands = 18): Uniforms {
  return useMemo(
    () => ({
      uColor: { value: new Color(color) },
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
      uBands: { value: bands },
    }),
    [color, opacity, speed, bands],
  );
}
