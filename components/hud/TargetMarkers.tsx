"use client";

import { useRef } from "react";
import { runtime } from "@/lib/runtime";
import { TARGET_IDS, WORLD, type TargetId } from "@/lib/world";
import { nextHint, targetLabel } from "@/lib/targets";
import { useRafLoop } from "@/hooks/useRafLoop";
import { isGateOpen, useGame } from "@/store/game";

const EDGE = 46;
const distances = new Map<TargetId, number>();

/**
 * Targeting brackets over every object, plus an edge arrow pointing at the
 * nearest undecoded fragment so nobody gets lost. Click a marker to select it
 * as the autopilot destination (F engages); a tap on touch engages directly.
 */
export function TargetMarkers() {
  const decoded = useGame((s) => s.decoded);
  const discovered = useGame((s) => s.discovered);
  const travel = useGame((s) => s.travelTarget);
  const selected = useGame((s) => s.selectedTarget);
  const touch = useGame((s) => s.touch);
  const setTravelTarget = useGame((s) => s.setTravelTarget);
  const setSelected = useGame((s) => s.setSelectedTarget);
  const setTravel = (id: TargetId) => (touch ? setTravelTarget(id) : setSelected(id));
  const gateOpen = isGateOpen(decoded.length);
  const els = useRef(new Map<TargetId, HTMLButtonElement>());
  const dists = useRef(new Map<TargetId, HTMLSpanElement>());
  const arrow = useRef<HTMLDivElement>(null);
  const arrowLabel = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<TargetId | null>(null);

  useRafLoop(() => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (const id of TARGET_IDS) {
      const m = runtime.markers.get(id);
      const el = els.current.get(id);
      if (!m || !el) continue;
      distances.set(id, m.distance);
      const hiddenGate = id === "gate" && !gateOpen && !useGame.getState().discovered.includes("gate");
      const show = m.onScreen && !hiddenGate && m.distance > WORLD[id].size * 1.2 && m.distance < 6000;
      el.style.opacity = show ? "1" : "0";
      el.style.pointerEvents = show ? "auto" : "none";
      el.style.transform = `translate3d(${m.x}px, ${m.y}px, 0) translate(-50%, -50%)`;
      const d = dists.current.get(id);
      if (d) d.textContent = `${Math.round(m.distance)} km`;
    }

    // off-screen hint arrow toward the nearest pending target
    const hint = nextHint(distances, useGame.getState().decoded, gateOpen);
    const a = arrow.current;
    if (!a) return;
    const hm = hint ? runtime.markers.get(hint) : undefined;
    if (!hint || !hm || hm.onScreen) {
      a.style.opacity = "0";
      return;
    }
    const cx = w / 2;
    const cy = h / 2;
    let dx = hm.x - cx;
    let dy = hm.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const scale = Math.min((cx - EDGE) / Math.abs(dx || 1e-6), (cy - EDGE) / Math.abs(dy || 1e-6));
    const ang = Math.atan2(dy, dx);
    a.style.opacity = "1";
    a.style.transform = `translate3d(${cx + dx * scale}px, ${cy + dy * scale}px, 0) translate(-50%, -50%)`;
    const chevron = a.firstElementChild as HTMLElement | null;
    if (chevron) chevron.style.transform = `rotate(${ang}rad)`;
    if (hintRef.current !== hint && arrowLabel.current) {
      hintRef.current = hint;
      arrowLabel.current.textContent = targetLabel(hint, useGame.getState().discovered, useGame.getState().decoded);
    }
  });

  return (
    <div className="pointer-events-none fixed inset-0" aria-hidden="true">
      {TARGET_IDS.map((id) => {
        const isDecoded = id !== "gate" && decoded.includes(id);
        const color = id === "gate" ? (gateOpen ? "text-bone" : "text-burnt") : isDecoded ? "text-holo" : "text-signal";
        return (
          <button
            key={id}
            type="button"
            tabIndex={-1}
            ref={(el) => {
              if (el) els.current.set(id, el);
            }}
            onClick={() => setTravel(id)}
            className={`group absolute left-0 top-0 flex flex-col items-center opacity-0 transition-opacity duration-200 ${color}`}
          >
            <span
              className={`relative block h-9 w-9 ${travel === id ? "animate-pulse" : ""} ${selected === id ? "scale-125 outline outline-1 outline-offset-4 outline-current/40" : ""}`}
              style={{
                background:
                  "linear-gradient(currentColor,currentColor) top left/10px 1px no-repeat, linear-gradient(currentColor,currentColor) top left/1px 10px no-repeat, linear-gradient(currentColor,currentColor) top right/10px 1px no-repeat, linear-gradient(currentColor,currentColor) top right/1px 10px no-repeat, linear-gradient(currentColor,currentColor) bottom left/10px 1px no-repeat, linear-gradient(currentColor,currentColor) bottom left/1px 10px no-repeat, linear-gradient(currentColor,currentColor) bottom right/10px 1px no-repeat, linear-gradient(currentColor,currentColor) bottom right/1px 10px no-repeat",
              }}
            />
            <span className="mt-1 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.18em] drop-shadow-[0_0_4px_rgba(0,0,0,0.9)]">
              {targetLabel(id, discovered, decoded)}
            </span>
            <span
              ref={(el) => {
                if (el) dists.current.set(id, el);
              }}
              className="font-mono text-[10px] text-dust"
            />
            <span className="mt-0.5 hidden font-mono text-[9px] uppercase tracking-[0.2em] text-dust group-hover:block">
              {selected === id ? "press F to engage" : "click to select"}
            </span>
          </button>
        );
      })}
      <div ref={arrow} className="absolute left-0 top-0 flex flex-col items-center text-signal opacity-0 transition-opacity">
        <span className="block font-display text-2xl leading-none">➤</span>
        <span ref={arrowLabel} className="mt-1 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.18em]" />
      </div>
    </div>
  );
}
