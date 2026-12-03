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
import { useGame } from "@/store/game";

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

export default function GameCanvas() {
  const low = useGame((s) => s.quality === "low");
  const setQuality = useGame((s) => s.setQuality);
  const mark = useLoading((s) => s.mark);

  useEffect(() => mark("module"), [mark]);

  return (
    <Canvas
      className="!fixed inset-0"
      dpr={low ? [0.7, 1] : [1, 1.75]}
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
      <PerformanceMonitor onDecline={() => setQuality("low")} flipflops={2} />
      <AdaptiveDpr />
      <Suspense fallback={null}>
        <Scene />
        <LoadTracker />
      </Suspense>
    </Canvas>
  );
}
