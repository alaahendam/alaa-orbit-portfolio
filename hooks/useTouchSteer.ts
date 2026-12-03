"use client";

import { useEffect } from "react";
import { runtime } from "@/lib/runtime";

/** Drag distance (CSS px) that counts as full stick deflection. */
const FULL_DEFLECTION = 90;

/**
 * Touch steering: press anywhere on the 3D view and drag — the drag offset
 * from where the finger went down works like a virtual joystick (hold it
 * off-centre to keep turning). Writes the same `runtime.input.steer*` the
 * mouse uses, so the flight model needs nothing new.
 */
export function useTouchSteer(enabled: boolean): void {
  useEffect(() => {
    const input = runtime.input;
    if (!enabled) {
      input.steering = false;
      return;
    }
    let pointer: number | null = null;
    let startX = 0;
    let startY = 0;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || pointer !== null) return;
      // only the 3D view steers — buttons and panels keep their taps
      if (!(e.target instanceof HTMLCanvasElement)) return;
      pointer = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      input.steerX = 0;
      input.steerY = 0;
      input.steering = true;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      input.steerX = clamp((e.clientX - startX) / FULL_DEFLECTION);
      input.steerY = clamp(-(e.clientY - startY) / FULL_DEFLECTION);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      input.steering = false;
      input.steerX = 0;
      input.steerY = 0;
    };

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      input.steering = false;
    };
  }, [enabled]);
}
