"use client";

import type { FragmentId } from "@/data/profile";
import { TARGET_IDS } from "@/lib/world";
import { targetLabel } from "@/lib/targets";
import { isGateOpen, TOTAL_FRAGMENTS, useGame } from "@/store/game";

/**
 * Touch controls: no flight sticks. Tap a destination and the ship flies
 * there on autopilot with a cinematic camera; scan with the on-screen button.
 */
export function MobileDock() {
  const decoded = useGame((s) => s.decoded);
  const discovered = useGame((s) => s.discovered);
  const travel = useGame((s) => s.travelTarget);
  const setTravel = useGame((s) => s.setTravelTarget);
  const gateOpen = isGateOpen(decoded.length);

  const targets = TARGET_IDS.filter((id) => id !== "gate" || gateOpen);

  return (
    <nav
      aria-label="Destinations"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-md"
    >
      <div className="flex items-center justify-between px-3 pt-2 font-mono text-[10px] uppercase tracking-[0.22em] text-dust">
        <span>
          Signal <span className="text-signal">{decoded.length}</span>/{TOTAL_FRAGMENTS}
        </span>
        <span>{travel ? "Autopilot engaged" : "Tap a destination"}</span>
      </div>
      <ul className="flex gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
        {targets.map((id) => {
          const done = id !== "gate" && decoded.includes(id as FragmentId);
          const active = travel === id;
          return (
            <li key={id} className="shrink-0">
              <button
                type="button"
                onClick={() => setTravel(active ? null : id)}
                aria-pressed={active}
                className={`min-h-11 border px-3 py-2 font-mono text-[11px] uppercase tracking-[0.14em] ${
                  active
                    ? "border-signal bg-signal text-ink"
                    : id === "gate"
                      ? "border-bone text-bone"
                      : done
                        ? "border-holo/50 text-holo"
                        : "border-line text-bone"
                }`}
              >
                {done ? "◆ " : id === "gate" ? "◎ " : "◇ "}
                {targetLabel(id, discovered, decoded).replace(" · corrupted", "")}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
