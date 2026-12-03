"use client";

import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import { preloadFont } from "troika-three-text";
import { ACESFilmicToneMapping, SRGBColorSpace } from "three";
import { Scene } from "@/components/game/Scene";
import { FONT_BODY, FONT_DISPLAY, palette } from "@/lib/palette";
import { useLoading } from "@/lib/loading";
import { SHIP_START } from "@/lib/world";
import { QUALITY_ORDER, useGame, type Quality } from "@/store/game";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 —–-.,:;/()&+#%'·▲◆";

function loadFont(font: string): Promise<void> {
  return new Promise((resolve) => {
    // never let a font hiccup block the game: troika falls back to its default
    const timer = window.setTimeout(resolve, 6000);
    preloadFont({ font, characters: GLYPHS }, () => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

/** Drives the real loading steps: fonts → shader compilation → first frames. */
function LoadTracker() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const mark = useLoading((s) => s.mark);
  const frames = useRef(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await Promise.all([loadFont(FONT_DISPLAY), loadFont(FONT_BODY)]);
      if (cancelled) return;
      mark("fonts");
      try {
        await gl.compileAsync(scene, camera);
      } catch {
        gl.compile(scene, camera);
      }
      if (!cancelled) mark("shaders");
    })();
    return () => {
      cancelled = true;
    };
  }, [gl, scene, camera, mark]);

  useFrame(() => {
    const done = useLoading.getState().done;
    if (done.shaders && !done.frame) {
      frames.current += 1;
      if (frames.current > 4) mark("frame");
    }
  });
  return null;
}

/** Render resolution range per tier (AdaptiveDpr moves within it). */
const DPR: Record<Quality, [number, number]> = { low: [0.7, 1], medium: [1, 1.5], high: [1, 2] };

/** Step the automatic tier one notch (only when the player hasn't pinned one). */
function stepQuality(dir: -1 | 1) {
  const g = useGame.getState();
  if (g.qualityMode !== "auto") return;
  const i = QUALITY_ORDER.indexOf(g.quality);
  const next = QUALITY_ORDER[Math.min(Math.max(i + dir, 0), QUALITY_ORDER.length - 1)];
  if (next !== g.quality) g.setQuality(next);
}

export default function GameCanvas() {
  const quality = useGame((s) => s.quality);
  const mark = useLoading((s) => s.mark);

  useEffect(() => mark("module"), [mark]);

  return (
    <Canvas
      className="!fixed inset-0 touch-none"
      dpr={DPR[quality]}
      gl={{
        antialias: false,
        alpha: false,
        stencil: false,
        powerPreference: "high-performance",
        toneMapping: ACESFilmicToneMapping,
        outputColorSpace: SRGBColorSpace,
      }}
      camera={{ fov: 55, near: 0.5, far: 40000, position: [SHIP_START[0], SHIP_START[1] + 40, SHIP_START[2] + 80] }}
      onCreated={({ gl }) => gl.setClearColor(palette.ink)}
      aria-hidden="true"
    >
      {/* auto tiers: down on sustained slow frames, up when there's headroom;
          after a few flip-flops it settles where it is */}
      <PerformanceMonitor
        bounds={(refresh) => (refresh > 90 ? [50, 90] : [45, 58])}
        onDecline={() => stepQuality(-1)}
        onIncline={() => stepQuality(1)}
        flipflops={3}
      />
      <AdaptiveDpr />
      <Suspense fallback={null}>
        <Scene />
        <LoadTracker />
      </Suspense>
    </Canvas>
  );
}
