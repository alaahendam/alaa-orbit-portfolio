"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { fragments } from "@/data/profile";
import { ACHIEVEMENTS, type AchievementId } from "@/lib/achievements";
import { TOTAL_FRAGMENTS, useGame } from "@/store/game";

/** Tab → timeline of decoded fragments. Doubles as a readable CV. */
export function ShipLog() {
  const open = useGame((s) => s.logOpen);
  const setOpen = useGame((s) => s.setLogOpen);
  const decoded = useGame((s) => s.decoded);
  const achievements = useGame((s) => s.achievements);
  const setTravel = useGame((s) => s.setTravelTarget);
  const openPanel = useGame((s) => s.openPanel);
  const resetProgress = useGame((s) => s.resetProgress);
  const reduced = useGame((s) => s.reducedMotion);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) closeBtn.current?.focus();
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="pointer-events-auto fixed inset-0 z-50 flex items-stretch justify-center bg-ink/80 p-3 backdrop-blur-md sm:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="log-title"
            data-ship-log
            className="frame relative flex w-full max-w-4xl flex-col overflow-hidden bg-ink-2/95"
            initial={reduced ? false : { y: 24 }}
            animate={{ y: 0 }}
          >
            <div aria-hidden="true" className="scanlines pointer-events-none absolute inset-0" />
            <header className="relative flex items-center justify-between gap-4 border-b border-line px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-dust">
                  {decoded.length}/{TOTAL_FRAGMENTS} fragments restored
                </p>
                <h2 id="log-title" className="font-display text-2xl font-semibold uppercase tracking-[0.1em] text-bone">
                  Ship&apos;s log
                </h2>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/recruiter"
                  className="border border-signal px-3 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-signal hover:bg-signal hover:text-ink"
                >
                  Full CV
                </Link>
                <button
                  ref={closeBtn}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="border border-line px-3 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-dust hover:border-holo hover:text-holo"
                >
                  Close [esc]
                </button>
              </div>
            </header>

            <div className="relative grid flex-1 gap-8 overflow-y-auto px-5 py-6 lg:grid-cols-[1fr_240px]">
              <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">
                {fragments.map((f, i) => {
                  const ok = decoded.includes(f.id);
                  return (
                    <li key={f.id} className="relative pl-7">
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 top-1.5 h-3 w-3 rotate-45 border ${ok ? "border-holo bg-holo/30" : "border-burnt bg-ink"}`}
                      />
                      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-dust">
                        Fragment {String(i + 1).padStart(2, "0")} · {ok ? f.codename : "corrupted"}
                      </p>
                      {ok ? (
                        <div>
                          <h3 className="font-display text-lg font-semibold text-bone">
                            {f.organization} <span className="font-normal text-signal">· {f.role}</span>
                          </h3>
                          {f.period && <p className="font-mono text-xs text-dust">{f.period.label}</p>}
                          <ul className="mt-1.5 space-y-1 text-sm text-bone/85">
                            {f.highlights.map((h) => (
                              <li key={h}>— {h}</li>
                            ))}
                          </ul>
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              openPanel(f.id);
                            }}
                            className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-holo hover:underline"
                          >
                            Open hologram
                          </button>
                        </div>
                      ) : (
                        <div>
                          <p aria-hidden="true" className="select-none font-mono text-sm text-burnt/80">
                            ▓▒░ ░▒▓█▓▒ ▒░▓ ▓▒░░▒▓
                          </p>
                          <p className="text-sm italic text-dust">{f.lore}</p>
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              setTravel(f.id);
                            }}
                            className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] text-signal hover:underline"
                          >
                            Set autopilot to source
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>

              <aside aria-labelledby="ach-title">
                <h3 id="ach-title" className="mb-3 font-mono text-[10px] uppercase tracking-[0.3em] text-dust">
                  Achievements
                </h3>
                <ul className="space-y-2">
                  {(Object.keys(ACHIEVEMENTS) as AchievementId[]).map((id) => {
                    const got = achievements.includes(id);
                    const a = ACHIEVEMENTS[id];
                    const secret = id === "pharaoh" && !got;
                    return (
                      <li key={id} className={`border px-3 py-2 ${got ? "border-signal/60" : "border-line opacity-60"}`}>
                        <p className={`font-display text-sm uppercase tracking-[0.1em] ${got ? "text-signal" : "text-dust"}`}>
                          {got ? "◆ " : "◇ "}
                          {secret ? "???" : a.title}
                        </p>
                        <p className="text-xs text-dust">{secret ? "Somewhere beyond the charts." : a.description}</p>
                      </li>
                    );
                  })}
                </ul>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Erase all decoded fragments and achievements?")) resetProgress();
                  }}
                  className="mt-6 font-mono text-[10px] uppercase tracking-[0.2em] text-dust hover:text-burnt"
                >
                  Reset progress
                </button>
              </aside>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
