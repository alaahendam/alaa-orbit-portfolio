"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, type Group, type ShaderMaterial } from "three";
import { starsFragment, starsVertex } from "@/shaders/skybox";
import { createRng } from "@/lib/rng";
import { palette } from "@/lib/palette";
import { useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

/** Far stars, parented to the camera so they behave like they're at infinity. */
export function Starfield() {
  const group = useRef<Group>(null);
  const mat = useRef<ShaderMaterial>(null);
  const low = useGame((s) => s.quality === "low");
  const dpr = useThree((s) => s.viewport.dpr);
  const count = low ? 1400 : 3600;

  const geometry = useMemo(() => {
    const rng = createRng(1337);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const seed = new Float32Array(count);
    const warm = new Color("#f3e9d6");
    const amber = new Color(palette.signal);
    const cyan = new Color(palette.holo);
    const tmp = new Color();
    for (let i = 0; i < count; i++) {
      // uniform on sphere, slightly concentrated toward the galactic band
      const u = rng() * 2 - 1;
      const t = rng() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const r = 900 + rng() * 300;
      pos[i * 3] = s * Math.cos(t) * r;
      pos[i * 3 + 1] = u * r * (rng() < 0.35 ? 0.25 : 1);
      pos[i * 3 + 2] = s * Math.sin(t) * r;
      const pick = rng();
      tmp.copy(pick < 0.84 ? warm : pick < 0.94 ? amber : cyan);
      const b = 0.35 + rng() * 0.75;
      col[i * 3] = tmp.r * b;
      col[i * 3 + 1] = tmp.g * b;
      col[i * 3 + 2] = tmp.b * b;
      size[i] = rng() < 0.03 ? 5 + rng() * 4 : 1.2 + rng() * 2.4;
      seed[i] = rng();
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aColor", new BufferAttribute(col, 3));
    g.setAttribute("aSize", new BufferAttribute(size, 1));
    g.setAttribute("aSeed", new BufferAttribute(seed, 1));
    return g;
  }, [count]);

  useDispose(geometry);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixelRatio: { value: 1 } }), []);

  useFrame(({ camera, clock }) => {
    if (group.current) group.current.position.copy(camera.position);
    if (mat.current) {
      mat.current.uniforms.uTime.value = clock.elapsedTime;
      mat.current.uniforms.uPixelRatio.value = dpr;
    }
  });

  return (
    <group ref={group}>
      <points geometry={geometry} frustumCulled={false} renderOrder={-9}>
        <shaderMaterial
          ref={mat}
          vertexShader={starsVertex}
          fragmentShader={starsFragment}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
        />
      </points>
    </group>
  );
}
