"use client";

import { useEffect } from "react";
import { useGame } from "@/store/game";

/** UI shortcuts: Tab (log), ? (help), M (sound), Esc (close top layer). */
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
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
