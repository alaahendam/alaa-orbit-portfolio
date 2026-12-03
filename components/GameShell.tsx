"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { LoadingScreen } from "@/components/hud/LoadingScreen";
import { Hud } from "@/components/hud/Hud";
import { LOAD_STEPS, useLoading } from "@/lib/loading";
import { detectLowEnd, detectTouch, prefersReducedMotion } from "@/lib/device";
import { useGame } from "@/store/game";
import { useFlightInput } from "@/hooks/useFlightInput";
import { useTouchSteer } from "@/hooks/useTouchSteer";
import { runtime } from "@/lib/runtime";

const GameCanvas = dynamic(() => import("@/components/game/GameCanvas"), { ssr: false });

export function GameShell() {
  const phase = useGame((s) => s.phase);
  const allLoaded = useLoading((s) => LOAD_STEPS.every((step) => s.done[step.id]));

  useEffect(() => {
    void useGame.persist.rehydrate();
    if (process.env.NODE_ENV === "development") {
      (window as unknown as { __lastSignal: unknown }).__lastSignal = { useGame, runtime };
    }
    const g = useGame.getState();
    g.setTouch(detectTouch());
    // starting tier (auto mode only): phones / low-end → Low, desktop → Medium,
    // and PerformanceMonitor climbs to High if the GPU has headroom
    g.setQuality(detectLowEnd() ? "low" : "medium");
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    g.setReducedMotion(prefersReducedMotion());
    const onChange = () => useGame.getState().setReducedMotion(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (allLoaded && phase === "loading") useGame.getState().setPhase("boot");
  }, [allLoaded, phase]);

  const touch = useGame((s) => s.touch);
  useFlightInput(phase === "playing" && !touch);
  useTouchSteer(phase === "playing" && touch);

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink">
      <GameCanvas />
      {phase !== "loading" && <Hud />}
      {phase === "loading" && <LoadingScreen />}
    </div>
  );
}
