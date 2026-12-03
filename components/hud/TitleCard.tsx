"use client";

import { AnimatePresence, motion } from "framer-motion";
import { profile } from "@/data/profile";
import { useGame } from "@/store/game";

/**
 * Cinematic title card shown once during the intro camera reveal, then gone.
 * (Replaces the old floating 3D name, which broke immersion.)
 */
export function TitleCard() {
  const phase = useGame((s) => s.phase);
  const reduced = useGame((s) => s.reducedMotion);

  return (
    <AnimatePresence>
      {phase === "reveal" && (
        <motion.div
          key="title"
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: reduced ? 1 : [0, 0, 1, 1, 0] }}
          exit={{ opacity: 0, transition: { duration: 0.6 } }}
          transition={reduced ? { duration: 0.3 } : { duration: 6.4, times: [0, 0.12, 0.35, 0.78, 1], ease: "easeInOut" }}
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.6em] text-bone/60">The Hendam System</p>
          <h1 className="mt-4 font-display text-4xl font-semibold uppercase tracking-[0.42em] text-bone/90 sm:text-6xl">
            {profile.name}
          </h1>
          <div className="mt-4 h-px w-40 bg-signal/60" />
          <p className="mt-4 font-display text-sm uppercase tracking-[0.5em] text-signal/80 sm:text-base">{profile.title}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
