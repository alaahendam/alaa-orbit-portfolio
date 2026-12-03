"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ContactLinks } from "@/components/ContactLinks";
import { GlitchText } from "@/components/hud/GlitchText";
import { profile } from "@/data/profile";
import { resetShip, runtime } from "@/lib/runtime";
import { setTimeDilation } from "@/lib/audio";
import { useRafLoop } from "@/hooks/useRafLoop";
import { TOTAL_FRAGMENTS, useGame } from "@/store/game";

/** White-out during the warp, then the "Signal Decoded" contact screen. */
export function Ending() {
  const phase = useGame((s) => s.phase);
  const decoded = useGame((s) => s.decoded.length);
  const reduced = useGame((s) => s.reducedMotion);
  const flash = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useRafLoop(() => {
    if (flash.current) {
      // hold the white-out back for the final quarter: the build-up stays dark
      const k = Math.min(Math.max((runtime.warp - 0.78) / 0.22, 0), 1);
      flash.current.style.opacity = String(k * k);
    }
  }, phase === "warp");

  useEffect(() => {
    if (phase === "ending") heading.current?.focus();
  }, [phase]);

  const keepExploring = () => {
    resetShip();
    setTimeDilation(0);
    runtime.intro = 0;
    useGame.getState().setPhase("reveal");
  };

  return (
    <>
      {phase === "warp" && (
        <div ref={flash} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 bg-[#fff1e0] opacity-0" />
      )}
      <AnimatePresence>
        {phase === "ending" && (
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="ending-title"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink px-5 pb-16 pt-36 sm:py-16"
            initial={{ opacity: 0, backgroundColor: "#fff1e0" }}
            animate={{ opacity: 1, backgroundColor: "#06070a" }}
            transition={{ duration: reduced ? 0.2 : 1.6, ease: "easeOut" }}
          >
            <div aria-hidden="true" className="scanlines pointer-events-none fixed inset-0" />
            <div className="relative w-full max-w-3xl text-center">
              <p className="font-mono text-xs uppercase tracking-[0.4em] text-holo">
                Transmission complete · {decoded}/{TOTAL_FRAGMENTS} fragments
              </p>
              <h2
                id="ending-title"
                ref={heading}
                tabIndex={-1}
                className="chroma mt-4 font-display text-5xl font-bold uppercase tracking-[0.08em] text-bone outline-none sm:text-7xl"
              >
                <GlitchText text="Signal decoded" duration={1100} delay={reduced ? 0 : 600} />
              </h2>
              <p className="mt-6 font-display text-2xl text-bone">
                {profile.name} <span className="text-signal">— {profile.title}</span>
              </p>
              <p className="mx-auto mt-3 max-w-xl text-dust">
                You followed the signal to its source. The rest of the message is a way to reach me.
              </p>
              <p className="mt-6 inline-flex items-center gap-2 border border-holo/50 px-4 py-1.5 font-mono text-sm uppercase tracking-[0.2em] text-holo">
                <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-holo" />
                {profile.availability}
              </p>
              <ContactLinks className="mt-8 justify-center" />
              <div className="mt-10 flex flex-wrap justify-center gap-3 font-mono text-xs uppercase tracking-[0.2em]">
                <button
                  type="button"
                  onClick={keepExploring}
                  className="border border-line px-4 py-2.5 text-dust hover:border-signal hover:text-signal"
                >
                  ↺ Keep exploring
                </button>
                <Link href="/recruiter" className="border border-line px-4 py-2.5 text-dust hover:border-holo hover:text-holo">
                  Read the full CV
                </Link>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
