"use client";

import { useFrame } from "@react-three/fiber";
import { runtime } from "@/lib/runtime";
import { useGame } from "@/store/game";

/** Drives the gate crossing: warp 0→1 (lensing + chroma + FOV), then the ending. */
export function WarpSystem() {
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const game = useGame.getState();
    if (game.phase !== "warp") return;
    const duration = game.reducedMotion ? 1.2 : 3.4;
    runtime.warp = Math.min(1, runtime.warp + dt / duration);
    if (runtime.warp >= 1) {
      game.unlock("event-horizon");
      game.setPhase("ending");
    }
  });
  return null;
}
