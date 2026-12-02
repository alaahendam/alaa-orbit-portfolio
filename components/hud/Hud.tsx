"use client";

import { useEffect } from "react";
import { DataPanel } from "@/components/hud/DataPanel";
import { ScanPrompt } from "@/components/hud/ScanPrompt";
import { useGame } from "@/store/game";

/** Everything drawn over the canvas. */
export function Hud() {
  const phase = useGame((s) => s.phase);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") useGame.getState().openPanel(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const playing = phase === "playing";
  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      {playing && <ScanPrompt />}
      <DataPanel />
    </div>
  );
}
