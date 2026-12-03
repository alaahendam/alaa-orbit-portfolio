"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BackSide,
  Color,
  Frustum,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Mesh,
  Scene,
  ShaderMaterial,
  Sphere,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Camera,
} from "three";
import { nebulaVolumeFragment, nebulaVolumeVertex } from "@/shaders/nebula";
import { WORLD } from "@/lib/world";
import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useGame, type Quality } from "@/store/game";

const CENTER = new Vector3(...WORLD.skills.position);
const RADIUS = WORLD.skills.size * 1.25;
const SUN_DIR = new Vector3().sub(CENTER).normalize();
/** fraction of the drawing buffer the volume is ray-marched at, and step count */
const TIERS: Record<Exclude<Quality, "low">, { scale: number; steps: number }> = {
  medium: { scale: 0.22, steps: 14 },
  high: { scale: 0.3, steps: 22 },
};

const compositeVertex = /* glsl */ `
void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
/** Upsample the low-res volume onto the proxy sphere (premultiplied). */
const compositeFragment = /* glsl */ `
uniform sampler2D uVolume;
uniform vec2 uResolution;
void main(){ gl_FragColor = texture2D(uVolume, gl_FragCoord.xy / uResolution); }
`;

const bounds = new Sphere(CENTER, RADIUS);
const buffer = new Vector2();
const prevClearColor = new Color();

/**
 * Ray-marched nebula volume rendered OFFSCREEN at a fraction of the
 * resolution (soft media don't need full res), then composited onto the same
 * back-faced proxy sphere in the main pass so bodies and the ship still
 * occlude it correctly. Skipped entirely when the nebula is off-screen.
 */
export function NebulaVolume({ quality }: { quality: Exclude<Quality, "low"> }) {
  const gl = useThree((s) => s.gl);
  const tier = TIERS[quality];

  const volumeUniforms = useMemo(
    () => ({
      uCenter: { value: CENTER },
      uRadius: { value: RADIUS },
      uTime: { value: 0 },
      uSunDir: { value: SUN_DIR },
      uRust: { value: new Color("#5b2a14").multiplyScalar(1.6) },
      uAmber: { value: new Color("#c07a3e").multiplyScalar(1.6) },
      uCyan: { value: new Color("#4b8f9c").multiplyScalar(1.6) },
      uDensity: { value: 1.0 },
    }),
    [],
  );

  const { target, offscreen, material } = useMemo(() => {
    const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, magFilter: LinearFilter, minFilter: LinearFilter, depthBuffer: false });
    const material = new ShaderMaterial({
      vertexShader: nebulaVolumeVertex,
      fragmentShader: nebulaVolumeFragment,
      uniforms: volumeUniforms,
      defines: { STEPS: tier.steps },
      side: BackSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    const offscreen = new Scene();
    const mesh = new Mesh(new SphereGeometry(1, 32, 24), material);
    mesh.position.copy(CENTER);
    mesh.scale.setScalar(RADIUS);
    offscreen.add(mesh);
    return { target, offscreen, material };
  }, [volumeUniforms, tier.steps]);

  useEffect(
    () => () => {
      target.dispose();
      material.dispose();
      offscreen.traverse((o) => {
        if (o instanceof Mesh) o.geometry.dispose();
      });
    },
    [target, material, offscreen],
  );

  const composite = useMemo(
    () => ({ uVolume: { value: target.texture }, uResolution: { value: new Vector2(1, 1) } }),
    [target],
  );

  useFrame(({ camera, clock }) => {
    volumeUniforms.uTime.value = clock.elapsedTime * (useGame.getState().reducedMotion ? 0.35 : 1);
    gl.getDrawingBufferSize(buffer);
    composite.uResolution.value.copy(buffer);
    // cull: nothing to do if the nebula is outside the view frustum
    camera.updateMatrixWorld();
    const visible = bounds.distanceToPoint(camera.position) < 0 || isInFrustum(camera);
    if (!visible) return;
    const w = Math.max(4, Math.round(buffer.x * tier.scale));
    const h = Math.max(4, Math.round(buffer.y * tier.scale));
    if (target.width !== w || target.height !== h) target.setSize(w, h);
    const prev = gl.getRenderTarget();
    gl.getClearColor(prevClearColor);
    const prevAlpha = gl.getClearAlpha();
    gl.setRenderTarget(target);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, false, false);
    gl.render(offscreen, camera);
    gl.setRenderTarget(prev);
    gl.setClearColor(prevClearColor, prevAlpha);
  });

  return (
    <mesh position={CENTER} scale={RADIUS} renderOrder={1}>
      <sphereGeometry args={[1, 32, 24]} />
      <SharedShaderMaterial
        vertexShader={compositeVertex}
        fragmentShader={compositeFragment}
        uniforms={composite}
        side={BackSide}
        transparent
        premultipliedAlpha
        depthWrite={false}
      />
    </mesh>
  );
}

const frustum = new Frustum();
const projView = new Matrix4();
function isInFrustum(camera: Camera): boolean {
  projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(projView);
  return frustum.intersectsSphere(bounds);
}
