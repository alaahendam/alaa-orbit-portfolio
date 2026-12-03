"use client";

import { useRef } from "react";
import { travel } from "@/lib/autopilot";
import { codenameOf } from "@/lib/targets";
import { useRafLoop } from "@/hooks/useRafLoop";
import { useGame } from "@/store/game";

const PHASE_LABEL: Record<string, string> = {
  align: "Aligning",
  warp: "Warp",
  approach: "Approach",
  cinematic: "Arrived",
};

/** Bottom-left of centre: selected destination + autopilot state. */
export function AutopilotPrompt() {
  const selected = useGame((s) => s.selectedTarget);
  const engaged = useGame((s) => s.travelTarget);
  const touch = useGame((s) => s.touch);
  const setSelected = useGame((s) => s.setSelectedTarget);
  const setTravel = useGame((s) => s.setTravelTarget);
  const state = useRef<HTMLSpanElement>(null);

  useRafLoop(() => {
    if (state.current) state.current.textContent = travel.phase ? PHASE_LABEL[travel.phase] : "Engaged";
  }, engaged !== null);

  if (touch || (!selected && !engaged)) return null;
  const id = engaged ?? selected;
  if (!id) return null;

  return (
    <div className="pointer-events-auto fixed bottom-40 left-3 z-20" role="status" aria-live="polite">
      <div className="flex items-center gap-3 border border-line bg-ink/70 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] backdrop-blur-sm">
        <span className="text-dust">{engaged ? "Autopilot" : "Destination"}</span>
        <span className="text-bone">{codenameOf(id)}</span>
        {engaged ? (
          <>
            <span ref={state} className="text-holo">
              Engaged
            </span>
            <button
              type="button"
              onClick={() => setTravel(null)}
              className="border border-line px-2 py-0.5 text-dust hover:border-burnt hover:text-burnt"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setTravel(id)}
              className="border border-signal px-2 py-0.5 text-signal hover:bg-signal hover:text-ink"
            >
              Engage <kbd className="text-dust">[F]</kbd>
            </button>
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Clear destination"
              className="text-dust hover:text-bone"
            >
              ✕
            </button>
          </>
        )}
      </div>
    </div>
  );
}
