"use client";

import { setTouchControl } from "@/lib/runtime";

const btn =
  "pointer-events-auto flex h-14 w-14 select-none items-center justify-center border font-mono text-[10px] uppercase tracking-[0.12em] backdrop-blur-sm active:scale-95";

/**
 * Touch flight: hold to thrust or brake. Steering is a drag on the 3D view
 * (useTouchSteer); together they give phones full manual flight next to
 * tap-to-travel.
 */
export function MobileFlightButtons() {
  const hold = setTouchControl;
  const handlers = (key: "thrust" | "brake") => ({
    onPointerDown: () => hold(key, true),
    onPointerUp: () => hold(key, false),
    onPointerLeave: () => hold(key, false),
    onPointerCancel: () => hold(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  return (
    <div className="fixed bottom-[13.5rem] right-3 z-20 flex flex-col gap-2">
      <button type="button" aria-label="Hold to thrust" className={`${btn} border-signal bg-signal/15 text-signal`} {...handlers("thrust")}>
        ▲<span className="sr-only"> Thrust</span>
      </button>
      <button type="button" aria-label="Hold to brake" className={`${btn} border-line bg-ink/60 text-bone`} {...handlers("brake")}>
        ■<span className="sr-only"> Brake</span>
      </button>
    </div>
  );
}
