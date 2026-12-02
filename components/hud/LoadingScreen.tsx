"use client";

import Link from "next/link";
import { LOAD_STEPS, useLoading } from "@/lib/loading";
import { profile } from "@/data/profile";

/** Themed loading screen with real step-based progress. Also the SSR'd first paint. */
export function LoadingScreen() {
  const done = useLoading((s) => s.done);
  const completed = LOAD_STEPS.filter((s) => done[s.id]).length;
  const pct = Math.round((completed / LOAD_STEPS.length) * 100);
  const current = LOAD_STEPS.find((s) => !done[s.id]);

  return (
    <div className="scanlines fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink px-6 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.35em] text-dust">Last Signal · The Hendam System</p>
      <h1 className="chroma mt-5 font-display text-4xl font-bold uppercase tracking-[0.06em] text-bone sm:text-6xl">
        {profile.name}
      </h1>
      <p className="mt-2 font-display text-xl text-signal sm:text-2xl">{profile.title}</p>

      <div className="mt-12 w-72 max-w-full" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Loading the game">
        <div className="flex justify-between font-mono text-[11px] uppercase tracking-[0.2em] text-dust">
          <span className="caret">{current ? current.label : "Ready"}</span>
          <span className="text-signal">{String(pct).padStart(3, "0")}%</span>
        </div>
        <div className="mt-2 h-px w-full bg-line">
          <div className="h-px bg-signal transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <p className="mt-12 max-w-md font-mono text-xs leading-relaxed text-dust">
        Not here to play?{" "}
        <Link href="/recruiter" className="text-holo underline underline-offset-4 hover:text-bone">
          Open Recruiter Mode
        </Link>{" "}
        for the full CV.
      </p>
    </div>
  );
}
