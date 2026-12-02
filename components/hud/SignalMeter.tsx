"use client";

import { useRef } from "react";
import { GATE_THRESHOLD } from "@/data/profile";
import { useRafLoop } from "@/hooks/useRafLoop";
import { TOTAL_FRAGMENTS, useGame } from "@/store/game";

const W = 230;
const H = 46;

/** Decoded-fragments counter with a waveform that cleans up as you progress. */
export function SignalMeter() {
  const count = useGame((s) => s.decoded.length);
  const canvas = useRef<HTMLCanvasElement>(null);
  const integrity = count / TOTAL_FRAGMENTS;

  useRafLoop((_, time) => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (c.width !== W * dpr) {
      c.width = W * dpr;
      c.height = H * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const reduced = useGame.getState().reducedMotion;
    const t = reduced ? 0 : time;
    const noise = 1 - integrity;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = integrity >= 1 ? "#7cf4ff" : "#ff8a2a";
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const clean = Math.sin(x * 0.09 + t * 3) * 0.6 + Math.sin(x * 0.031 - t * 1.3) * 0.4;
      const jitter = (Math.sin(x * 12.9898 + t * 78.233) * 43758.5453) % 1;
      const spike = Math.sin(x * 0.7 + t * 23) * Math.sin(x * 0.13 - t * 5);
      const v = clean * (0.35 + integrity * 0.65) + (jitter * 1.4 + spike) * noise * 0.75;
      const y = H / 2 + v * (H / 2 - 4);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  });

  const gateLeft = Math.max(0, GATE_THRESHOLD - count);
  return (
    <div className="frame bg-ink/60 px-3 py-2 backdrop-blur-sm" role="status" aria-live="polite">
      <div className="flex items-baseline justify-between gap-6 font-mono uppercase">
        <span className="text-[10px] tracking-[0.24em] text-dust">Signal</span>
        <span className="text-sm tracking-[0.14em] text-bone">
          <span className="text-signal">{count}</span>/{TOTAL_FRAGMENTS} fragments
        </span>
      </div>
      <canvas ref={canvas} style={{ width: W, height: H }} aria-hidden="true" />
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-dust">
        Integrity {Math.round(integrity * 100)}% ·{" "}
        {gateLeft > 0 ? (
          <span>gate locked · {gateLeft} more</span>
        ) : (
          <span className="text-holo">gate open</span>
        )}
      </p>
    </div>
  );
}
