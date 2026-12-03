"use client";

import { useRef } from "react";
import { fragments, type FragmentId } from "@/data/profile";
import { runtime } from "@/lib/runtime";
import { useRafLoop } from "@/hooks/useRafLoop";
import { useGame } from "@/store/game";

const R = 26;
const C = 2 * Math.PI * R;

/** Bottom-centre prompt: hold E (or the on-screen button) to scan. */
export function ScanPrompt() {
  const target = useGame((s) => s.scanTarget);
  const decoded = useGame((s) => (s.scanTarget ? s.decoded.includes(s.scanTarget as FragmentId) : false));
  const activePanel = useGame((s) => s.activePanel);
  const touch = useGame((s) => s.touch);
  // the arrival shot plays out before the prompt appears
  const busy = useGame((s) => s.cinematic || (s.travelTarget !== null && s.travelTarget !== s.scanTarget));
  const ring = useRef<SVGCircleElement>(null);

  useRafLoop(() => {
    if (ring.current) ring.current.style.strokeDashoffset = String(C * (1 - runtime.scan.progress));
  }, target !== null);

  if (!target || target === activePanel || busy) return null;
  const fragment = fragments.find((f) => f.id === target);
  const name = fragment?.codename;

  const press = (on: boolean) => {
    runtime.input.scan = on;
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-28 z-20 flex justify-center sm:bottom-32" aria-live="polite">
      <div className="flex items-center gap-4 border border-line bg-ink/70 px-4 py-3 backdrop-blur-sm">
        <svg width="60" height="60" viewBox="0 0 60 60" aria-hidden="true" className="-rotate-90">
          <circle cx="30" cy="30" r={R} fill="none" stroke="rgba(233,227,211,0.15)" strokeWidth="2" />
          <circle
            ref={ring}
            cx="30"
            cy="30"
            r={R}
            fill="none"
            stroke="var(--holo)"
            strokeWidth="3"
            strokeDasharray={C}
            strokeDashoffset={C}
          />
        </svg>
        <div className="font-mono">
          <p className="text-[11px] uppercase tracking-[0.24em] text-dust">{decoded ? "Fragment decoded" : "Corrupted fragment in range"}</p>
          <p className="font-display text-lg uppercase tracking-[0.1em] text-bone">{name}</p>
          {!touch && (
            <p className="mt-0.5 text-xs uppercase tracking-[0.18em] text-holo">
              {decoded ? "Press" : "Hold"} <kbd className="border border-holo/60 px-1.5 text-holo">E</kbd>{" "}
              {decoded ? "to review" : "to scan"}
            </p>
          )}
        </div>
        {touch && (
          <button
            type="button"
            className="pointer-events-auto ml-2 h-14 w-24 select-none border border-holo bg-holo/10 font-mono text-sm uppercase tracking-[0.2em] text-holo active:bg-holo active:text-ink"
            onPointerDown={() => press(true)}
            onPointerUp={() => press(false)}
            onPointerLeave={() => press(false)}
            onPointerCancel={() => press(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {decoded ? "View" : "Scan"}
          </button>
        )}
      </div>
    </div>
  );
}
