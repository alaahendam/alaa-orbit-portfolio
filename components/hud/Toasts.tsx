"use client";

import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { sfx } from "@/lib/audio";
import { useGame } from "@/store/game";

/** Achievement + system toasts, auto-dismissed. */
export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  const dismiss = useGame((s) => s.dismissToast);
  const reduced = useGame((s) => s.reducedMotion);
  const seen = useRef(new Set<number>());

  useEffect(() => {
    const timers = toasts
      .filter((t) => !seen.current.has(t.id))
      .map((t) => {
        seen.current.add(t.id);
        sfx(t.kind === "achievement" ? "achievement" : "ui");
        return window.setTimeout(() => dismiss(t.id), 5200);
      });
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [toasts, dismiss]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-40 flex flex-col items-center gap-2 px-3" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduced}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            className={`frame min-w-[260px] max-w-md bg-ink/85 px-4 py-3 backdrop-blur-md ${t.kind === "achievement" ? "shadow-[0_0_30px_rgba(255,138,42,0.25)]" : "shadow-[0_0_30px_rgba(124,244,255,0.2)]"}`}
          >
            <p className={`font-mono text-[10px] uppercase tracking-[0.3em] ${t.kind === "achievement" ? "text-signal" : "text-holo"}`}>
              {t.kind === "achievement" ? "Achievement unlocked" : "Transmission"}
            </p>
            <p className="font-display text-lg font-semibold uppercase tracking-[0.08em] text-bone">{t.title}</p>
            <p className="text-sm text-dust">{t.body}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
