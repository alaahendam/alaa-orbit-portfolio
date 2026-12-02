"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, Color, type Mesh, type ShaderMaterial } from "three";
import { skyboxFragment, skyboxVertex } from "@/shaders/skybox";
import { palette } from "@/lib/palette";

export function Skybox() {
  const mesh = useRef<Mesh>(null);
  const mat = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uInk: { value: new Color(palette.ink) },
      uRust: { value: new Color("#8a3a16") },
      uHolo: { value: new Color(palette.holo) },
    }),
    [],
  );

  useFrame(({ camera, clock }) => {
    if (mesh.current) mesh.current.position.copy(camera.position);
    if (mat.current) mat.current.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <mesh ref={mesh} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[1500, 48, 24]} />
      <shaderMaterial
        ref={mat}
        vertexShader={skyboxVertex}
        fragmentShader={skyboxFragment}
        uniforms={uniforms}
        side={BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}
