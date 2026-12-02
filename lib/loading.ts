import { create } from "zustand";

export type LoadStep = "module" | "fonts" | "shaders" | "frame";

export const LOAD_STEPS: { id: LoadStep; label: string }[] = [
  { id: "module", label: "Downloading flight software" },
  { id: "fonts", label: "Loading glyph tables" },
  { id: "shaders", label: "Compiling shaders" },
  { id: "frame", label: "First light" },
];

interface LoadState {
  done: Record<LoadStep, boolean>;
  mark: (step: LoadStep) => void;
}

export const useLoading = create<LoadState>()((set) => ({
  done: { module: false, fonts: false, shaders: false, frame: false },
  mark: (step) => set((s) => ({ done: { ...s.done, [step]: true } })),
}));
