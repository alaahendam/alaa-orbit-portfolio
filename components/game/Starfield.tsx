"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Vector3, type Group, type ShaderMaterial } from "three";
import { starsFragment, starsVertex } from "@/shaders/skybox";
import { createRng } from "@/lib/rng";
import { useGame, type Quality } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

const COUNTS: Record<Quality, number> = { low: 3000, medium: 7000, high: 14000 };
const GAL_N = new Vector3(0.28, 1, 0.22).normalize();

/** Approximate blackbody colour for a temperature in Kelvin (Tanner Helland fit). */
function blackbody(kelvin: number, out: Color): Color {
  const t = kelvin / 100;
  let r: number;
  let g: number;
  let b: number;
  if (t <= 66) {
    r = 255;
    g = 99.47 * Math.log(t) - 161.12;
    b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04;
  } else {
    r = 329.7 * Math.pow(t - 60, -0.1332);
    g = 288.12 * Math.pow(t - 60, -0.0755);
    b = 255;
  }
  const c = (v: number) => Math.min(Math.max(v, 0), 255) / 255;
  return out.setRGB(c(r), c(g), c(b));
}

/**
 * Thousands of stars with a realistic brightness distribution (most are faint,
 * a few are bright enough to bloom), colour temperatures from red dwarfs to
 * blue giants, and a concentration along the Milky Way plane.
 */
export function Starfield() {
  const group = useRef<Group>(null);
  const mat = useRef<ShaderMaterial>(null);
  const quality = useGame((s) => s.quality);
  const dpr = useThree((s) => s.viewport.dpr);
  const count = COUNTS[quality];

  const geometry = useMemo(() => {
    const rng = createRng(1337);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const tmp = new Color();
    const white = new Color(1, 1, 1);
    // basis of the galactic plane
    const ex = new Vector3(1, 0, 0).cross(GAL_N).normalize();
    const ey = GAL_N.clone().cross(ex).normalize();
    const v = new Vector3();
    for (let i = 0; i < count; i++) {
      if (rng() < 0.45) {
        // in-band star: random longitude, gaussian-ish latitude
        const lon = rng() * Math.PI * 2;
        const lat = (rng() + rng() + rng() - 1.5) * 0.18;
        v.copy(ex).multiplyScalar(Math.cos(lon) * Math.cos(lat))
          .addScaledVector(ey, Math.sin(lon) * Math.cos(lat))
          .addScaledVector(GAL_N, Math.sin(lat));
      } else {
        const u = rng() * 2 - 1;
        const t = rng() * Math.PI * 2;
        const s = Math.sqrt(1 - u * u);
        v.set(s * Math.cos(t), u, s * Math.sin(t));
      }
      v.normalize().multiplyScalar(1000);
      v.toArray(pos, i * 3);

      // magnitude: heavy-tailed — faint majority, rare bright ones
      const m = rng();
      const brightness = 0.05 + Math.pow(m, 10) * 4.2 + Math.pow(m, 3) * 0.25;
      // colour temperature, weighted toward sun-like / cool stars
      const kelvin = 2800 + Math.pow(rng(), 1.7) * 11000;
      blackbody(kelvin, tmp).lerp(white, 0.3).multiplyScalar(brightness);
      tmp.toArray(col, i * 3);
      size[i] = 1.1 + Math.pow(m, 6) * 2.6;
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aColor", new BufferAttribute(col, 3));
    g.setAttribute("aSize", new BufferAttribute(size, 1));
    return g;
  }, [count]);
  useDispose(geometry);

  const uniforms = useMemo(() => ({ uPixelRatio: { value: 1 } }), []);

  useFrame(({ camera }) => {
    if (group.current) group.current.position.copy(camera.position);
    if (mat.current) mat.current.uniforms.uPixelRatio.value = dpr;
  });

  return (
    <group ref={group}>
      <points geometry={geometry} frustumCulled={false} renderOrder={-9}>
        <SharedShaderMaterial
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
