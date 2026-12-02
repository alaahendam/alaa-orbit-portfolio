import { Color, type IUniform } from "three";

/** One light rig for the whole system — mirrored by the scene's real lights. */
export const SUN_COLOR = new Color("#ffdcae");
export const SUN_INTENSITY = 2.6;
export const FILL_COLOR = new Color("#16233a").multiplyScalar(0.35);

/** Uniforms consumed by shaders/lighting.ts. Shared objects, never mutated. */
export function sunUniforms(): Record<string, IUniform> {
  return {
    uSunColor: { value: SUN_COLOR },
    uSunIntensity: { value: SUN_INTENSITY },
    uFillColor: { value: FILL_COLOR },
  };
}
