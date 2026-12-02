"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from "@react-three/postprocessing";
import { BlendFunction, type ChromaticAberrationEffect } from "postprocessing";
import { Vector2, Vector3 } from "three";
import { LensingEffect } from "@/shaders/lensing";
import { GATE_HORIZON, WORLD } from "@/lib/world";
import { runtime } from "@/lib/runtime";
import { isGateOpen, useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

const gatePos = new Vector3(...WORLD.gate.position);
const tmp = new Vector3();
const edge = new Vector3();
const camRight = new Vector3();
const caOffset = new Vector2(0, 0);

export function Effects() {
  const low = useGame((s) => s.quality === "low");
  const reduced = useGame((s) => s.reducedMotion);
  const lensing = useMemo(() => new LensingEffect(), []);
  useDispose(lensing);
  const ca = useRef<ChromaticAberrationEffect>(null);

  useFrame(({ camera, size, clock }) => {
    const open = isGateOpen(useGame.getState().decoded.length);
    // project gate centre & a point on its lensing radius into screen space
    tmp.copy(gatePos).project(camera);
    const behind = tmp.z > 1;
    camRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize().multiplyScalar(GATE_HORIZON * 1.6);
    edge.copy(gatePos).add(camRight).project(camera);
    const aspect = size.width / size.height;
    const cx = tmp.x * 0.5 + 0.5;
    const cy = tmp.y * 0.5 + 0.5;
    const ex = edge.x * 0.5 + 0.5;
    const radius = Math.abs(ex - cx) * aspect;
    lensing.uniform<Vector2>("uCenter").value.set(cx, cy);
    lensing.uniform<number>("uRadius").value = radius;
    lensing.uniform<number>("uAspect").value = aspect;
    const base = open ? 0.9 : 0.45;
    lensing.uniform<number>("uStrength").value = behind || radius > 3 ? 0 : base + runtime.warp * 1.6;
    lensing.uniform<number>("uWarp").value = reduced ? 0 : runtime.warp;
    lensing.uniform<number>("uTime").value = clock.elapsedTime;

    if (ca.current) {
      const boost = runtime.ship.boosting ? Math.min(runtime.ship.speed / 90, 1) : 0;
      const k = reduced ? 0 : 0.0006 + boost * 0.0025 + runtime.warp * 0.012;
      caOffset.set(k, k * 0.6);
      ca.current.offset.copy(caOffset);
    }
  });

  if (low) {
    return (
      <EffectComposer multisampling={0}>
        <primitive object={lensing} />
        <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.6} luminanceSmoothing={0.2} />
        <Vignette offset={0.3} darkness={0.7} />
      </EffectComposer>
    );
  }

  return (
    <EffectComposer multisampling={0}>
      <primitive object={lensing} />
      <Bloom mipmapBlur intensity={1.15} luminanceThreshold={0.55} luminanceSmoothing={0.25} radius={0.75} />
      <ChromaticAberration ref={ca} offset={caOffset} radialModulation modulationOffset={0.25} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.32} />
      <Vignette offset={0.28} darkness={0.78} />
    </EffectComposer>
  );
}
