"use client";

import Link from "next/link";
import { profile } from "@/data/profile";
import { useGame, type QualityMode } from "@/store/game";

const btn =
  "pointer-events-auto border border-line bg-ink/70 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-bone backdrop-blur-sm transition-colors hover:border-holo hover:text-holo";

/** Always-on top bar: identity, Recruiter Mode, log, help, sound, quality. */
export function TopBar() {
  const muted = useGame((s) => s.muted);
  const toggleMuted = useGame((s) => s.toggleMuted);
  const setLogOpen = useGame((s) => s.setLogOpen);
  const setHelpOpen = useGame((s) => s.setHelpOpen);
  const logOpen = useGame((s) => s.logOpen);
  const quality = useGame((s) => s.quality);
  const qualityMode = useGame((s) => s.qualityMode);
  const setQualityMode = useGame((s) => s.setQualityMode);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex items-start justify-between gap-3 p-3 sm:p-4">
      <div className="hidden sm:block">
        <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-dust">
          <span className="text-signal">Last Signal</span> · The Hendam System
        </p>
        <p className="font-display text-lg font-semibold uppercase tracking-[0.08em] text-bone">
          {profile.name} <span className="font-normal text-signal">— {profile.title}</span>
        </p>
      </div>
      <nav aria-label="Game" className="ml-auto flex flex-wrap justify-end gap-2">
        <button type="button" className={btn} onClick={() => setLogOpen(!logOpen)} aria-keyshortcuts="Tab">
          Log <span className="hidden text-dust sm:inline">[tab]</span>
        </button>
        <button type="button" className={btn} onClick={() => setHelpOpen(true)} aria-keyshortcuts="?">
          ? <span className="sr-only">Controls</span>
        </button>
        <button type="button" className={btn} onClick={toggleMuted} aria-pressed={!muted} aria-keyshortcuts="M">
          {muted ? "Sound off" : "Sound on"}
        </button>
        <label className={`${btn} flex items-center gap-2`}>
          <span className="hidden text-dust sm:inline">Quality</span>
          <select
            value={qualityMode}
            onChange={(e) => setQualityMode(e.target.value as QualityMode)}
            className="cursor-pointer bg-transparent text-bone outline-none [&>option]:bg-ink"
            aria-label={`Graphics quality (currently ${quality})`}
          >
            <option value="auto">Auto · {quality}</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <Link
          href="/recruiter"
          className="pointer-events-auto border border-signal bg-signal px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-ink transition-colors hover:bg-bone hover:border-bone"
        >
          Recruiter mode
        </Link>
      </nav>
    </header>
  );
}
