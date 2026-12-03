"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, ToneMappingMode, type ChromaticAberrationEffect } from "postprocessing";
import { MathUtils, Vector2, Vector3 } from "three";
import { LensingEffect } from "@/shaders/lensing";
import { ExposureEffect, GradeEffect } from "@/shaders/grade";
import { LensFlareEffect } from "@/shaders/flare";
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
const seg = new Vector3();
const toB = new Vector3();
const closest = new Vector3();
/** Bodies that can eclipse the star (the gate's horizon counts too). */
const occluders = Object.values(WORLD)
  .filter((b) => b.id !== "education" && (b.radius > 0 || b.id === "gate"))
  .map((b) => ({ pos: new Vector3(...b.position), r: b.id === "gate" ? GATE_HORIZON * 2.6 : b.radius }));

/**
 * Cinematic, restrained post chain. Order matters:
 * lensing (bends the HDR frame) → bloom (true emissives only: high threshold)
 * → anamorphic star flare (HDR, occlusion-aware) → exposure (eye adaptation)
 * → ACES filmic → grade → CA (boost/warp only) / grain / vignette.
 */
export function Effects() {
  const quality = useGame((s) => s.quality);
  const reduced = useGame((s) => s.reducedMotion);
  const lensing = useMemo(() => new LensingEffect(), []);
  const exposure = useMemo(() => new ExposureEffect(), []);
  const grade = useMemo(() => new GradeEffect(), []);
  const flare = useMemo(() => new LensFlareEffect(), []);
  useDispose(lensing, exposure, grade, flare);
  const ca = useRef<ChromaticAberrationEffect>(null);
  const adapted = useRef(1);
  const flareVis = useRef(0);

  useFrame(({ camera, size, clock }, dt) => {
    const open = isGateOpen(useGame.getState().decoded.length);

    // ── star lens flare: on-screen + occlusion by any body ──
    tmp.copy(starPos).project(camera);
    const starOnScreen = tmp.z < 1 && Math.abs(tmp.x) < 1.15 && Math.abs(tmp.y) < 1.15;
    let vis = starOnScreen ? 1 - MathUtils.smoothstep(Math.max(Math.abs(tmp.x), Math.abs(tmp.y)), 0.85, 1.15) : 0;
    if (vis > 0) {
      flare.uniform<Vector2>("uPos").value.set(tmp.x * 0.5 + 0.5, tmp.y * 0.5 + 0.5);
      seg.copy(starPos).sub(camera.position);
      const len = seg.length();
      seg.divideScalar(len);
      for (const b of occluders) {
        const k = MathUtils.clamp(toB.copy(b.pos).sub(camera.position).dot(seg), 0, len - STAR_RADIUS);
        const miss = closest.copy(camera.position).addScaledVector(seg, k).distanceTo(b.pos);
        vis *= MathUtils.smoothstep(miss, b.r * 0.92, b.r * 1.08);
        if (vis <= 0) break;
      }
    }
    flareVis.current += (vis - flareVis.current) * (1 - Math.exp(-10 * Math.min(dt, 0.1)));
    flare.uniform<number>("uVisible").value = flareVis.current * (useGame.getState().quality === "low" ? 0.6 : 1);
    flare.uniform<number>("uAspect").value = size.width / size.height;
    flare.uniform<number>("uGhosts").value = useGame.getState().quality === "low" ? 0 : 1;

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
        <primitive object={flare} />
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
      <Bloom mipmapBlur intensity={0.5} luminanceThreshold={1.05} luminanceSmoothing={0.2} radius={0.7} />
      <primitive object={flare} />
      <primitive object={exposure} />
      {tonemap}
      <primitive object={grade} />
      <ChromaticAberration ref={ca} offset={caOffset} radialModulation modulationOffset={0.3} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={quality === "high" ? 0.18 : 0.12} />
      <Vignette offset={0.3} darkness={0.6} />
    </EffectComposer>
  );
}
