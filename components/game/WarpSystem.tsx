"use client";

import { useFrame } from "@react-three/fiber";
import { runtime } from "@/lib/runtime";
import { useGame } from "@/store/game";
import { setTimeDilation } from "@/lib/audio";

/** Drives the gate crossing: warp 0→1 (lensing + chroma + FOV), then the ending. */
export function WarpSystem() {
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const game = useGame.getState();
    if (game.phase !== "warp") return;
    // slow, near-silent build-up: progress itself decelerates (time dilation)
    const duration = game.reducedMotion ? 1.5 : 7.5;
    runtime.warp = Math.min(1, runtime.warp + (dt / duration) * (0.6 + runtime.warp * 0.8));
    setTimeDilation(runtime.warp);
    if (runtime.warp >= 1) {
      game.unlock("event-horizon");
      game.setPhase("ending");
    }
  });
  return null;
}
