"use client";

import { useRef } from "react";
import { runtime } from "@/lib/runtime";
import { useRafLoop } from "@/hooks/useRafLoop";

/**
 * Event-horizon readout during the gate crossing: the time-dilation factor
 * climbs toward infinity while the ship clock barely moves.
 */
export function TimeDilation() {
  const factor = useRef<HTMLSpanElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const local = useRef(0);

  useRafLoop((dt) => {
    const w = runtime.warp;
    // γ = 1/√(1 − r_s/r) with r → r_s as w → 1
    const gamma = 1 / Math.sqrt(Math.max(1e-4, 1 - Math.min(w, 0.9999)));
    local.current += dt / gamma;
    if (factor.current) factor.current.textContent = gamma > 999 ? "∞" : gamma.toFixed(gamma < 10 ? 2 : 0);
    if (clock.current) clock.current.textContent = local.current.toFixed(3);
  });

  return (
    <div className="pointer-events-none fixed left-1/2 top-1/3 z-30 -translate-x-1/2 text-center font-mono uppercase" aria-live="off">
      <p className="text-[10px] tracking-[0.4em] text-dust">Approaching event horizon</p>
      <p className="mt-2 text-sm tracking-[0.3em] text-bone">
        Time dilation ×<span ref={factor} className="text-signal">1.00</span>
      </p>
      <p className="mt-1 text-[10px] tracking-[0.3em] text-dust">
        Ship clock <span ref={clock}>0.000</span> s
      </p>
    </div>
  );
}
