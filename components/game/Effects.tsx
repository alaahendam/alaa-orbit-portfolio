"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode, type ChromaticAberrationEffect } from "postprocessing";
import { MathUtils, Vector2, Vector3 } from "three";
import { LensingEffect } from "@/shaders/lensing";
import { ExposureEffect, GradeEffect } from "@/shaders/grade";
import { GATE_HORIZON, WORLD } from "@/lib/world";
import { runtime } from "@/lib/runtime";
import { STAR_RADIUS } from "@/lib/world";
import { isGateOpen, useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

const gatePos = new Vector3(...WORLD.gate.position);
const starPos = new Vector3(...WORLD.education.position);
const tmp = new Vector3();
const edge = new Vector3();
const camRight = new Vector3();
const camFwd = new Vector3();
const caOffset = new Vector2(0, 0);

/**
 * Cinematic, restrained post chain. Order matters:
 * lensing (bends the HDR frame) → bloom (true emissives only: high threshold)
 * → exposure (eye adaptation) → ACES filmic → grade → grain / vignette / CA.
 */
export function Effects() {
  const quality = useGame((s) => s.quality);
  const reduced = useGame((s) => s.reducedMotion);
  const lensing = useMemo(() => new LensingEffect(), []);
  const exposure = useMemo(() => new ExposureEffect(), []);
  const grade = useMemo(() => new GradeEffect(), []);
  useDispose(lensing, exposure, grade);
  const ca = useRef<ChromaticAberrationEffect>(null);
  const adapted = useRef(1);

  useFrame(({ camera, size, clock }, dt) => {
    const open = isGateOpen(useGame.getState().decoded.length);

    // ── gravitational lensing around the gate ──
    tmp.copy(gatePos).project(camera);
    const behind = tmp.z > 1;
    camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize().multiplyScalar(GATE_HORIZON * 1.6);
    edge.copy(gatePos).add(camRight).project(camera);
    const aspect = size.width / size.height;
    const cx = tmp.x * 0.5 + 0.5;
    const cy = tmp.y * 0.5 + 0.5;
    const radius = Math.abs(edge.x * 0.5 + 0.5 - cx) * aspect;
    lensing.uniform<Vector2>("uCenter").value.set(cx, cy);
    lensing.uniform<number>("uRadius").value = radius;
    lensing.uniform<number>("uAspect").value = aspect;
    // with the ray-marched hole (medium/high) the post lens only bends the
    // background starfield, gently; on low it also fakes the photon ring
    const raymarched = useGame.getState().quality !== "low";
    const base = raymarched ? 0.45 : open ? 0.9 : 0.6;
    lensing.uniform<number>("uStrength").value = behind || radius > 3 ? 0 : base + runtime.warp * 1.2;
    lensing.uniform<number>("uRing").value = raymarched ? 0 : 1;
    // the frame-dragging swirl is centred on the hole: never spin around a
    // point behind the camera
    lensing.uniform<number>("uWarp").value = reduced || behind ? 0 : runtime.warp;
    lensing.uniform<number>("uTime").value = clock.elapsedTime;

    // ── eye adaptation: stop down when the star dominates the view ──
    camera.getWorldDirection(camFwd);
    tmp.copy(starPos).sub(camera.position);
    const dist = Math.max(tmp.length(), 1);
    const facing = Math.max(0, camFwd.dot(tmp.divideScalar(dist)));
    const angular = Math.min(STAR_RADIUS / dist, 1); // ~angular radius
    const glare = Math.pow(facing, 6) * MathUtils.clamp(angular * 5, 0.2, 1);
    const target = 1.15 - glare * 0.7;
    // eyes adapt faster to brightness than to darkness
    const rate = target < adapted.current ? 2.2 : 0.8;
    adapted.current += (target - adapted.current) * (1 - Math.exp(-rate * Math.min(dt, 0.1)));
    exposure.exposure = adapted.current * (1 + runtime.warp * 0.6);

    // ── chromatic aberration only on boost / warp ──
    if (ca.current) {
      const boost = runtime.ship.boosting ? Math.min(runtime.ship.speed / 180, 1) : 0;
      const k = reduced ? 0 : boost * 0.0016 + runtime.warp * 0.004 + runtime.travelWarp * 0.003;
      caOffset.set(k, k * 0.5);
      ca.current.offset.copy(caOffset);
    }
  });

  const tonemap = <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />;

  if (quality === "low") {
    return (
      <EffectComposer multisampling={0}>
        <primitive object={lensing} />
        <Bloom mipmapBlur levels={5} intensity={0.45} luminanceThreshold={1.1} luminanceSmoothing={0.15} />
        <primitive object={exposure} />
        {tonemap}
        <primitive object={grade} />
        <Vignette offset={0.32} darkness={0.55} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      <primitive object={lensing} />
      <Bloom mipmapBlur intensity={0.55} luminanceThreshold={1.05} luminanceSmoothing={0.2} radius={0.7} />
      <primitive object={exposure} />
      {tonemap}
      <primitive object={grade} />
      <ChromaticAberration ref={ca} offset={caOffset} radialModulation modulationOffset={0.3} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={quality === "high" ? 0.22 : 0.16} />
      <Vignette offset={0.3} darkness={0.6} />
    </EffectComposer>
  );
}
