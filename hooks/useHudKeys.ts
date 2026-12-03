"use client";

import { useEffect } from "react";
import { isGateOpen, useGame } from "@/store/game";
import { runtime } from "@/lib/runtime";
import { nextHint } from "@/lib/targets";
import type { TargetId } from "@/lib/world";

/** UI shortcuts: Tab (log), ? (help), M (sound), F (autopilot), Esc (close top layer). */
export function useHudKeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;
      const g = useGame.getState();
      const inDialog = t instanceof HTMLElement && t.closest("[role=dialog][aria-modal=true]") !== null;

      if (e.key === "Escape") {
        if (g.helpOpen) g.setHelpOpen(false);
        else if (g.logOpen) g.setLogOpen(false);
        else if (g.activePanel) g.openPanel(null);
        return;
      }
      if (g.phase !== "playing") return;
      // Tab opens the log; inside a modal it keeps its normal focus behaviour
      if (e.key === "Tab" && !inDialog) {
        e.preventDefault();
        g.setLogOpen(!g.logOpen);
        return;
      }
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        g.setHelpOpen(!g.helpOpen);
        return;
      }
      if ((e.key === "m" || e.key === "M") && !inDialog) g.toggleMuted();
      if ((e.key === "f" || e.key === "F") && !inDialog && !g.logOpen && !g.helpOpen) {
        // engage autopilot: the selected destination, else the nearest
        // stop that still holds a corrupted fragment (or the open gate)
        if (g.travelTarget) return;
        const distances = new Map<TargetId, number>();
        runtime.markers.forEach((m, id) => distances.set(id, m.distance));
        const target = g.selectedTarget ?? nextHint(distances, g.decoded, isGateOpen(g.decoded.length));
        if (target) g.setTravelTarget(target);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
