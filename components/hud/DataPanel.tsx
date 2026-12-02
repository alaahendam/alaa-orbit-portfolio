"use client";

import { AnimatePresence, motion } from "framer-motion";
import { fragments } from "@/data/profile";
import { GlitchText } from "@/components/hud/GlitchText";
import { TOTAL_FRAGMENTS, useGame } from "@/store/game";

/** Holographic readout of a decrypted fragment (the actual CV entry). */
export function DataPanel() {
  const id = useGame((s) => s.activePanel);
  const openPanel = useGame((s) => s.openPanel);
  const setLogOpen = useGame((s) => s.setLogOpen);
  const reduced = useGame((s) => s.reducedMotion);
  const index = fragments.findIndex((f) => f.id === id);
  const fragment = index >= 0 ? fragments[index] : null;

  return (
    <AnimatePresence>
      {fragment && (
        <motion.aside
          key={fragment.id}
          role="dialog"
          aria-labelledby="fragment-title"
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: 40, filter: "blur(6px)" }}
          animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: 30, filter: "blur(4px)" }}
          transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
          className="pointer-events-auto fixed inset-x-3 bottom-3 z-30 max-h-[62dvh] overflow-y-auto border border-holo/40 bg-ink/85 p-5 text-bone shadow-[0_0_40px_rgba(124,244,255,0.12)] backdrop-blur-md sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-24 sm:max-h-[calc(100dvh-20rem)] sm:w-[430px]"
        >
          <div aria-hidden="true" className="scanlines pointer-events-none absolute inset-0 opacity-60" />
          <div aria-hidden="true" className="pointer-events-none absolute left-0 top-0 h-3 w-3 border-l border-t border-holo" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-holo" />

          <div className="relative">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-holo">
                Fragment {String(index + 1).padStart(2, "0")}/{String(TOTAL_FRAGMENTS).padStart(2, "0")} · decrypted
              </p>
              <button
                type="button"
                onClick={() => openPanel(null)}
                className="border border-line px-2 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-dust hover:border-holo hover:text-holo"
              >
                Close <span className="text-dust/70">[esc]</span>
              </button>
            </div>

            <h2 id="fragment-title" className="mt-4 font-display text-3xl font-semibold uppercase leading-tight tracking-[0.06em] text-holo [text-shadow:0_0_18px_rgba(124,244,255,0.45)]">
              <GlitchText text={fragment.codename} duration={600} />
            </h2>
            <p className="mt-1 font-mono text-xs italic text-dust">{fragment.lore}</p>

            <div className="mt-5 border-t border-line pt-4">
              <p className="font-display text-xl font-semibold text-bone">
                <GlitchText text={fragment.organization} delay={250} duration={500} />
              </p>
              <p className="font-display text-base text-signal">
                <GlitchText text={fragment.role} delay={350} duration={600} />
              </p>
              {(fragment.period || fragment.location) && (
                <p className="mt-1 font-mono text-xs uppercase tracking-[0.14em] text-dust">
                  {[fragment.period?.label, fragment.location].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>

            <ul className="mt-4 space-y-2.5 text-sm leading-relaxed">
              {fragment.highlights.map((h, i) => (
                <li key={h} className="flex gap-3">
                  <span aria-hidden="true" className="mt-[0.6em] h-px w-3 shrink-0 bg-signal" />
                  <GlitchText text={h} delay={500 + i * 160} duration={650} />
                </li>
              ))}
            </ul>

            {fragment.tech.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Technologies">
                {fragment.tech.map((t) => (
                  <li key={t} className="border border-holo/30 px-2 py-0.5 font-mono text-[11px] text-holo">
                    {t}
                  </li>
                ))}
              </ul>
            )}

            <button
              type="button"
              onClick={() => {
                openPanel(null);
                setLogOpen(true);
              }}
              className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-dust underline-offset-4 hover:text-signal hover:underline"
            >
              Open ship&apos;s log [tab]
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
