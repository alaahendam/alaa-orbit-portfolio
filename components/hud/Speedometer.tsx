"use client";

import { useRef } from "react";
import { runtime } from "@/lib/runtime";
import { useRafLoop } from "@/hooks/useRafLoop";
import { useGame } from "@/store/game";
import { BOOST_SPEED } from "@/lib/flight";
import { travel } from "@/lib/autopilot";

/** Speed readout + boost bar + flight state. */
export function Speedometer() {
  const value = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const state = useRef<HTMLSpanElement>(null);

  useRafLoop(() => {
    const s = runtime.ship;
    if (value.current) value.current.textContent = String(Math.min(Math.round(s.speed * 10), 99999)).padStart(4, "0");
    if (bar.current) {
      bar.current.style.width = `${Math.min(s.speed / BOOST_SPEED, 1) * 100}%`;
      bar.current.style.background = s.boosting ? "var(--holo)" : "var(--signal)";
    }
    if (state.current) {
      const engaged = useGame.getState().travelTarget;
      state.current.textContent = engaged
        ? travel.phase === "warp"
          ? "warp"
          : "autopilot"
        : s.boosting
          ? "boost"
          : s.braking
            ? "brake"
            : s.speed < 0.5
              ? "drift"
              : "cruise";
    }
  });

  return (
    <div className="frame w-48 bg-ink/60 px-3 py-2 backdrop-blur-sm" aria-hidden="true">
      <div className="flex items-baseline justify-between font-mono uppercase">
        <span className="text-[10px] tracking-[0.24em] text-dust">Velocity</span>
        <span ref={state} className="text-[10px] tracking-[0.2em] text-holo" />
      </div>
      <p className="font-display text-3xl tabular-nums tracking-[0.08em] text-bone">
        <span ref={value}>0000</span>
        <span className="ml-1 font-mono text-[10px] text-dust">m/s</span>
      </p>
      <div className="mt-1 h-[3px] w-full bg-line">
        <div ref={bar} className="h-full" style={{ width: 0 }} />
      </div>
    </div>
  );
}
