import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { fragments, GATE_THRESHOLD, type FragmentId } from "@/data/profile";
import { ACHIEVEMENTS, type AchievementId } from "@/lib/achievements";
import { TARGET_IDS, type TargetId } from "@/lib/world";

export type Phase = "loading" | "boot" | "reveal" | "playing" | "warp" | "ending";
export type Quality = "low" | "medium" | "high";
export type QualityMode = "auto" | Quality;
export const QUALITY_ORDER: Quality[] = ["low", "medium", "high"];

export interface Toast {
  id: number;
  kind: "achievement" | "system";
  title: string;
  body: string;
}

interface GameState {
  hydrated: boolean;
  phase: Phase;
  decoded: FragmentId[];
  discovered: TargetId[];
  achievements: AchievementId[];
  eggFound: boolean;
  toasts: Toast[];
  activePanel: FragmentId | null;
  logOpen: boolean;
  helpOpen: boolean;
  helpSeen: boolean;
  muted: boolean;
  /** Effective render tier. */
  quality: Quality;
  /** "auto" lets PerformanceMonitor move `quality`; otherwise it is pinned. */
  qualityMode: QualityMode;
  reducedMotion: boolean;
  touch: boolean;
  /** Current target in scan range (changes rarely; the per-frame progress lives in runtime). */
  scanTarget: TargetId | null;
  /** Autopilot engaged toward this target (F, tap-to-travel, Ship's Log). */
  travelTarget: TargetId | null;
  /** Destination picked on the radar / markers / log, waiting for F. */
  selectedTarget: TargetId | null;
  /** Arrival framing is playing (scan prompt waits for it). */
  cinematic: boolean;

  setPhase: (phase: Phase) => void;
  decode: (id: FragmentId) => void;
  discover: (id: TargetId) => void;
  unlock: (id: AchievementId) => void;
  findEgg: () => void;
  pushToast: (toast: Omit<Toast, "id">) => void;
  dismissToast: (id: number) => void;
  openPanel: (id: FragmentId | null) => void;
  setLogOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
  toggleMuted: () => void;
  /** Automatic tier change (ignored unless qualityMode is "auto"). */
  setQuality: (q: Quality) => void;
  setQualityMode: (m: QualityMode) => void;
  setReducedMotion: (v: boolean) => void;
  setTouch: (v: boolean) => void;
  setScanTarget: (id: TargetId | null) => void;
  setTravelTarget: (id: TargetId | null) => void;
  setSelectedTarget: (id: TargetId | null) => void;
  setCinematic: (v: boolean) => void;
  resetProgress: () => void;
}

/** localStorage can throw (Safari private mode, quota, disabled storage). */
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* storage unavailable — progress just won't persist */
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

let toastSeq = 0;

export const TOTAL_FRAGMENTS = fragments.length;

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      phase: "loading",
      decoded: [],
      discovered: [],
      achievements: [],
      eggFound: false,
      toasts: [],
      activePanel: null,
      logOpen: false,
      helpOpen: false,
      helpSeen: false,
      muted: true,
      quality: "high",
      qualityMode: "auto",
      reducedMotion: false,
      touch: false,
      scanTarget: null,
      travelTarget: null,
      selectedTarget: null,
      cinematic: false,

      setPhase: (phase) => set({ phase }),

      decode: (id) => {
        const { decoded, unlock, pushToast } = get();
        if (decoded.includes(id)) {
          set({ activePanel: id });
          return;
        }
        const next = [...decoded, id];
        set({ decoded: next, activePanel: id });
        if (next.length === 1) unlock("first-contact");
        if (next.length === GATE_THRESHOLD) {
          pushToast({
            kind: "system",
            title: "Signal Gate unlocked",
            body: "Enough of the signal is restored. Coordinates uploaded to radar.",
          });
        }
        if (next.length === TOTAL_FRAGMENTS) unlock("full-decode");
      },

      discover: (id) => {
        const { discovered, unlock } = get();
        if (discovered.includes(id)) return;
        const next = [...discovered, id];
        set({ discovered: next });
        if (TARGET_IDS.every((t) => next.includes(t))) unlock("explorer");
      },

      unlock: (id) => {
        const { achievements, pushToast } = get();
        if (achievements.includes(id)) return;
        set({ achievements: [...achievements, id] });
        pushToast({ kind: "achievement", title: ACHIEVEMENTS[id].title, body: ACHIEVEMENTS[id].description });
      },

      findEgg: () => {
        if (get().eggFound) return;
        set({ eggFound: true });
        get().unlock("pharaoh");
      },

      pushToast: (toast) => {
        toastSeq += 1;
        const id = toastSeq;
        set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id }] }));
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      openPanel: (id) => set({ activePanel: id }),
      setLogOpen: (logOpen) => set({ logOpen }),
      setHelpOpen: (helpOpen) => set(helpOpen ? { helpOpen } : { helpOpen, helpSeen: true }),
      toggleMuted: () => set((s) => ({ muted: !s.muted })),
      setQuality: (quality) => {
        if (get().qualityMode === "auto") set({ quality });
      },
      setQualityMode: (qualityMode) =>
        set(qualityMode === "auto" ? { qualityMode } : { qualityMode, quality: qualityMode }),
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setTouch: (touch) => set({ touch }),
      setScanTarget: (scanTarget) => set({ scanTarget }),
      setTravelTarget: (travelTarget) => set(travelTarget ? { travelTarget, selectedTarget: travelTarget } : { travelTarget }),
      setSelectedTarget: (selectedTarget) => set({ selectedTarget }),
      setCinematic: (cinematic) => set({ cinematic }),
      resetProgress: () =>
        set({ decoded: [], discovered: [], achievements: [], eggFound: false, activePanel: null, logOpen: false }),
    }),
    {
      name: "last-signal-v1",
      storage: createJSONStorage(() => safeStorage),
      skipHydration: true,
      partialize: (s) => ({
        decoded: s.decoded,
        discovered: s.discovered,
        achievements: s.achievements,
        eggFound: s.eggFound,
        helpSeen: s.helpSeen,
        muted: s.muted,
        qualityMode: s.qualityMode,
      }),
      onRehydrateStorage: () => (state) => {
        const mode = state?.qualityMode ?? "auto";
        useGame.setState(mode === "auto" ? { hydrated: true } : { hydrated: true, quality: mode });
      },
    },
  ),
);

export const isGateOpen = (decodedCount: number) => decodedCount >= GATE_THRESHOLD;
