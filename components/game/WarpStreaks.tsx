"use client";

import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Vector3 } from "three";
import { createRng } from "@/lib/rng";
import { runtime } from "@/lib/runtime";
import { useDispose } from "@/hooks/useDispose";
import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";

const COUNT = 420;
const SIZE = 700;

const vertex = /* glsl */ `
attribute float aTail;
uniform vec3 uOrigin;
uniform vec3 uDir;
uniform float uSize;
uniform float uWarp;
varying float vFade;
void main(){
  // wrap around the camera like dust, then stretch tails back along travel
  vec3 p = mod(position - uOrigin + uSize * 0.5, uSize) - uSize * 0.5 + uOrigin;
  p -= uDir * aTail * uWarp * 160.0;
  float d = length(p - uOrigin);
  vFade = (1.0 - smoothstep(uSize * 0.2, uSize * 0.5, d)) * uWarp * (1.0 - aTail * 0.9);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`;
const fragment = /* glsl */ `
varying float vFade;
void main(){
  if (vFade < 0.01) discard;
  vec3 c = vec3(0.85, 0.9, 1.0) * vFade * 1.6;
  gl_FragColor = vec4(c, vFade);
}
`;

const dir = new Vector3();

/** Star streaks during autopilot warp: line segments stretched along travel. */
export function WarpStreaks() {
  const geometry = useMemo(() => {
    const rng = createRng(77);
    const pos = new Float32Array(COUNT * 2 * 3);
    const tail = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) {
      const x = (rng() - 0.5) * SIZE;
      const y = (rng() - 0.5) * SIZE;
      const z = (rng() - 0.5) * SIZE;
      pos.set([x, y, z, x, y, z], i * 6);
      tail[i * 2] = 0;
      tail[i * 2 + 1] = 1;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aTail", new BufferAttribute(tail, 1));
    return g;
  }, []);
  useDispose(geometry);

  const uniforms = useMemo(
    () => ({
      uOrigin: { value: new Vector3() },
      uDir: { value: new Vector3(0, 0, -1) },
      uSize: { value: SIZE },
      uWarp: { value: 0 },
    }),
    [],
  );

  useFrame(({ camera }) => {
    uniforms.uOrigin.value.copy(camera.position);
    dir.copy(runtime.ship.velocity);
    if (dir.lengthSq() > 1) uniforms.uDir.value.copy(dir.normalize());
    uniforms.uWarp.value = runtime.travelWarp;
  });

  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <SharedShaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </lineSegments>
  );
}
