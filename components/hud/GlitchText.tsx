"use client";

import { useEffect, useState } from "react";
import { useGame } from "@/store/game";

const GLYPHS = "!<>-_\\/[]{}=+*^?#01ΔΣ§¤";

interface GlitchTextProps {
  text: string;
  /** ms before decoding starts */
  delay?: number;
  /** ms for the whole string to resolve */
  duration?: number;
  className?: string;
}

/**
 * Decrypt-style reveal: characters resolve left-to-right out of noise.
 * Screen readers always get the final text; reduced motion skips the effect.
 */
export function GlitchText({ text, delay = 0, duration = 700, className }: GlitchTextProps) {
  const reduced = useGame((s) => s.reducedMotion);
  const [frame, setFrame] = useState<{ text: string; shown: string } | null>(null);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const start = performance.now() + delay;
    const tick = (now: number) => {
      const t = Math.min(Math.max((now - start) / duration, 0), 1);
      const revealed = Math.floor(t * text.length);
      let out = text.slice(0, revealed);
      for (let i = revealed; i < text.length; i++) {
        out += text[i] === " " ? " " : now < start ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      setFrame({ text, shown: out });
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, delay, duration, reduced]);

  const shown = reduced || !frame || frame.text !== text ? text : frame.shown;
  return (
    <span className={className}>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
