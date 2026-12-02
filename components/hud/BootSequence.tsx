"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { profile } from "@/data/profile";
import { TOTAL_FRAGMENTS, useGame } from "@/store/game";

interface Line {
  text: string;
  tone?: "dim" | "warn" | "ok" | "signal";
  pause?: number;
}

function script(restored: number): Line[] {
  const lines: Line[] = [
    { text: "> SYSTEM REBOOT ........................ OK", tone: "dim" },
    { text: "> HULL INTEGRITY 97%  ·  REACTOR NOMINAL", tone: "dim" },
    { text: "> NAV COMPUTER: POSITION UNKNOWN", tone: "warn" },
    { text: "> LISTENING ON ALL BANDS...", tone: "dim", pause: 350 },
    { text: "> SIGNAL DETECTED", tone: "signal", pause: 250 },
    { text: `> SOURCE: THE HENDAM SYSTEM  ·  ${TOTAL_FRAGMENTS} CORRUPTED FRAGMENTS`, tone: "signal" },
  ];
  if (restored > 0) {
    lines.push({ text: `> SIGNAL CACHE FOUND  ·  ${restored}/${TOTAL_FRAGMENTS} FRAGMENTS RESTORED`, tone: "ok" });
  }
  lines.push({ text: `> DECODED HEADER: "${profile.name.toUpperCase()} — ${profile.title.toUpperCase()}"`, tone: "ok" });
  lines.push({ text: "> OBJECTIVE: LOCATE · SCAN · DECODE", tone: "dim" });
  return lines;
}

const toneClass: Record<NonNullable<Line["tone"]>, string> = {
  dim: "text-dust",
  warn: "text-burnt",
  ok: "text-holo",
  signal: "text-signal",
};

/** Skippable terminal intro. Any key / click / tap skips straight to the reveal. */
export function BootSequence() {
  const phase = useGame((s) => s.phase);
  const restored = useGame((s) => s.decoded.length);
  const reduced = useGame((s) => s.reducedMotion);
  const [lines] = useState(() => script(useGame.getState().decoded.length));
  const [shown, setShown] = useState(0);
  const done = shown >= lines.length;
  const skipRef = useRef<HTMLButtonElement>(null);

  const finish = useCallback(() => {
    if (useGame.getState().phase === "boot") useGame.getState().setPhase("reveal");
  }, []);

  const engageWithSound = () => {
    if (useGame.getState().muted) useGame.getState().toggleMuted();
    finish();
  };

  // type the lines out
  useEffect(() => {
    if (phase !== "boot") return;
    if (shown >= lines.length) return;
    const delay = reduced ? 30 : 260 + (lines[shown]?.pause ?? 0);
    const t = window.setTimeout(() => setShown((n) => n + 1), delay);
    return () => window.clearTimeout(t);
  }, [phase, shown, lines, reduced]);

  // skip on any key except Tab (keyboard users need to reach the buttons)
  useEffect(() => {
    if (phase !== "boot") return;
    skipRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key === "Shift") return;
      if (e.target instanceof HTMLButtonElement && (e.key === "Enter" || e.key === " ")) return;
      finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, finish]);

  return (
    <AnimatePresence>
      {phase === "boot" && (
        <motion.div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-ink/92 px-5"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.6 } }}
          onClick={(e) => {
            if (!(e.target instanceof HTMLButtonElement)) finish();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Boot sequence"
        >
          <div aria-hidden="true" className="scanlines pointer-events-none absolute inset-0" />
          <div className="relative w-full max-w-2xl">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.35em] text-dust">
              Scout vessel · onboard terminal
            </p>
            <ol className="space-y-1.5 font-mono text-sm sm:text-base" aria-live="polite">
              {lines.slice(0, shown).map((l, i) => (
                <li key={i} className={`${toneClass[l.tone ?? "dim"]} ${l.tone === "signal" ? "chroma flicker" : ""}`}>
                  {l.text}
                </li>
              ))}
              {!done && <li className="caret text-dust" aria-hidden="true" />}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                ref={skipRef}
                type="button"
                onClick={finish}
                className="border border-signal bg-signal px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.24em] text-ink hover:bg-bone"
              >
                {done ? "Engage" : "Skip"} ▶
              </button>
              <button
                type="button"
                onClick={engageWithSound}
                className="border border-line px-5 py-2.5 font-mono text-xs uppercase tracking-[0.24em] text-bone hover:border-holo hover:text-holo"
              >
                Engage with sound
              </button>
              <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-dust">
                Any key to skip{restored > 0 ? " · progress saved" : ""}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
