"use client";

import { useEffect } from "react";
import { runtime } from "@/lib/runtime";

const FLIGHT_KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
  "Space",
  "KeyE",
]);

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/**
 * Keyboard + mouse-drag flight input. Writes straight into `runtime.input`
 * (no React state) so the ship reads it every frame at zero cost.
 */
export function useFlightInput(enabled: boolean): void {
  useEffect(() => {
    const held = new Set<string>();
    const input = runtime.input;

    const recompute = () => {
      const k = (c: string) => (held.has(c) ? 1 : 0);
      input.thrust = k("KeyW") - k("KeyS");
      input.yaw = k("KeyA") + k("ArrowLeft") - k("KeyD") - k("ArrowRight");
      input.pitch = k("ArrowUp") - k("ArrowDown");
      input.boost = held.has("ShiftLeft") || held.has("ShiftRight");
      input.brake = held.has("Space");
      input.scan = held.has("KeyE");
    };

    const clear = () => {
      held.clear();
      input.steering = false;
      recompute();
    };

    if (!enabled) {
      clear();
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!FLIGHT_KEYS.has(e.code)) return;
      // keep the page from scrolling, but let Space/arrows still work on focused buttons
      if (e.code === "Space" || e.code.startsWith("Arrow")) {
        if (!(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLAnchorElement)) e.preventDefault();
      }
      held.add(e.code);
      recompute();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.code);
      recompute();
    };

    const toSteer = (e: PointerEvent) => {
      input.steerX = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      input.steerY = Math.max(-1, Math.min(1, -((e.clientY / window.innerHeight) * 2 - 1)));
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (!(e.target instanceof HTMLCanvasElement)) return;
      input.steering = true;
      toSteer(e);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (input.steering) toSteer(e);
    };
    const onPointerUp = () => {
      input.steering = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", clear);
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", clear);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      clear();
    };
  }, [enabled]);
}
