"use client";

import { useEffect, useMemo, type Ref } from "react";
import { ShaderMaterial, type Blending, type IUniform, type Side } from "three";

interface SharedShaderMaterialProps {
  vertexShader: string;
  fragmentShader: string;
  /** Kept BY REFERENCE: mutate `uniforms.x.value` in useFrame and it reaches the GPU. */
  uniforms: Record<string, IUniform>;
  defines?: Record<string, string | number | boolean>;
  transparent?: boolean;
  depthWrite?: boolean;
  depthTest?: boolean;
  blending?: Blending;
  side?: Side;
  premultipliedAlpha?: boolean;
  ref?: Ref<ShaderMaterial>;
}

/**
 * Drop-in for R3F's `<shaderMaterial>` that keeps the uniforms object by reference.
 *
 * Why: @react-three/fiber 9.x applies the `uniforms` prop by COPYING each
 * uniform into the material ({...uniform}), so a memoised uniforms object
 * mutated every frame (uTime, uOpen, uProgress…) never reaches the GPU.
 * Constructing the material ourselves with `new ShaderMaterial({ uniforms })`
 * keeps the same object, so per-frame mutations just work.
 */
export function SharedShaderMaterial({
  vertexShader,
  fragmentShader,
  uniforms,
  defines,
  ref,
  ...rest
}: SharedShaderMaterialProps) {
  const material = useMemo(
    () => new ShaderMaterial(defines ? { vertexShader, fragmentShader, uniforms, defines } : { vertexShader, fragmentShader, uniforms }),
    [vertexShader, fragmentShader, uniforms, defines],
  );
  useEffect(() => () => material.dispose(), [material]);
  return <primitive object={material} attach="material" ref={ref} {...rest} />;
}
