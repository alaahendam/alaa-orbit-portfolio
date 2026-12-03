"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { GATE_THRESHOLD } from "@/data/profile";
import { useGame } from "@/store/game";

const DESKTOP: [string, string][] = [
  ["W / S", "Thrust / reverse"],
  ["A / D · ← →", "Turn"],
  ["↑ / ↓", "Pitch"],
  ["Drag mouse", "Steer toward the cursor"],
  ["Shift", "Boost"],
  ["Space", "Brake"],
  ["Hold E", "Scan a fragment in range"],
  ["Click marker / blip", "Select a destination"],
  ["F", "Autopilot + warp to it (nearest unexplored if none)"],
  ["Tab", "Ship's log"],
  ["M", "Sound on / off"],
  ["?", "This screen"],
];

const TOUCH: [string, string][] = [
  ["Tap a marker / stop", "Autopilot flies you there"],
  ["Drag the view", "Steer the ship and look around"],
  ["▲ / ■", "Hold to thrust / brake"],
  ["Hold SCAN", "Decode the fragment in range"],
  ["LOG", "Ship's log — your decoded timeline"],
];

/** Controls overlay — shown on first visit, reopened with `?`. */
export function HelpOverlay() {
  const open = useGame((s) => s.helpOpen);
  const setOpen = useGame((s) => s.setHelpOpen);
  const touch = useGame((s) => s.touch);
  const reduced = useGame((s) => s.reducedMotion);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) btn.current?.focus();
  }, [open]);

  const rows = touch ? TOUCH : DESKTOP;
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pointer-events-auto fixed inset-0 z-50 grid place-items-center bg-ink/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <section role="dialog" aria-modal="true" aria-labelledby="help-title" className="frame relative w-full max-w-md bg-ink-2/95 p-6">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-holo">Flight manual</p>
            <h2 id="help-title" className="mt-1 font-display text-2xl font-semibold uppercase tracking-[0.1em]">
              Restore the signal
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-dust">
              Every object in this system holds a corrupted fragment of a career. Fly close, scan, decode. Restore{" "}
              {GATE_THRESHOLD} fragments and the Signal Gate opens.
            </p>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt>
                    <kbd className="border border-line px-1.5 py-0.5 font-mono text-xs text-signal">{k}</kbd>
                  </dt>
                  <dd className="text-bone/90">{v}</dd>
                </div>
              ))}
            </dl>
            <button
              ref={btn}
              type="button"
              onClick={() => setOpen(false)}
              className="mt-6 w-full border border-signal bg-signal py-2.5 font-mono text-xs font-bold uppercase tracking-[0.24em] text-ink hover:bg-bone"
            >
              Engage
            </button>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
