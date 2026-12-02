"use client";

import { useEffect, useRef } from "react";

/**
 * Runs a callback every animation frame without React re-renders.
 * HUD instruments use it to write straight to DOM/SVG/canvas refs.
 */
export function useRafLoop(callback: (dt: number, time: number) => void, active = true): void {
  const cb = useRef(callback);
  useEffect(() => {
    cb.current = callback;
  });
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      cb.current(dt, now / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);
}
