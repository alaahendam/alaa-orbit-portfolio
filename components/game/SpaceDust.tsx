"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Vector3, type ShaderMaterial } from "three";
import { createRng } from "@/lib/rng";
import { runtime } from "@/lib/runtime";
import { useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

const vertex = /* glsl */ `
uniform vec3 uOrigin;
uniform float uSize;
uniform float uSpeed;
varying float vFade;
void main(){
  // wrap each mote into a box that follows the ship — infinite dust, fixed cost
  vec3 p = mod(position - uOrigin + uSize * 0.5, uSize) - uSize * 0.5 + uOrigin;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = length(p - uOrigin);
  vFade = (1.0 - smoothstep(uSize * 0.25, uSize * 0.5, dist)) * (0.25 + uSpeed);
  gl_PointSize = clamp(60.0 / -mv.z, 1.0, 4.0);
}
`;

const fragment = /* glsl */ `
uniform vec3 uColor;
varying float vFade;
void main(){
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vFade;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor, a);
}
`;

/** Close-range motes around the ship: the main cue for speed and inertia. */
export function SpaceDust() {
  const mat = useRef<ShaderMaterial>(null);
  const low = useGame((s) => s.quality === "low");
  const count = low ? 260 : 700;
  const size = 90;

  const geometry = useMemo(() => {
    const rng = createRng(99);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) pos[i] = (rng() - 0.5) * size;
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    return g;
  }, [count]);

  useDispose(geometry);
  const uniforms = useMemo(
    () => ({
      uOrigin: { value: new Vector3() },
      uSize: { value: size },
      uSpeed: { value: 0 },
      uColor: { value: new Color("#f5d9b8") },
    }),
    [],
  );

  useFrame(() => {
    if (!mat.current) return;
    mat.current.uniforms.uOrigin.value.copy(runtime.ship.position);
    mat.current.uniforms.uSpeed.value = Math.min(runtime.ship.speed / 120, 1);
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <SharedShaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}
