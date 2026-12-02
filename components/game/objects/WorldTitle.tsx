"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import type { MeshBasicMaterial } from "three";
import { profile } from "@/data/profile";
import { FONT_BODY, FONT_DISPLAY } from "@/lib/palette";
import { useGame } from "@/store/game";

/** The name, floating in space just ahead of where the ship wakes up. */
export function WorldTitle() {
  const title = useRef<MeshBasicMaterial>(null);
  const sub = useRef<MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const reduced = useGame.getState().reducedMotion;
    // hologram flicker: mostly steady, occasional drop-outs
    const glitch = !reduced && Math.sin(t * 7.3) * Math.sin(t * 2.1) > 0.92 ? 0.35 : 1;
    if (title.current) title.current.opacity = 0.92 * glitch;
    if (sub.current) sub.current.opacity = 0.85 * glitch;
  });

  return (
    <group position={[8, 20, 64]}>
      <Text font={FONT_DISPLAY} fontSize={6.2} letterSpacing={0.08} anchorX="center" anchorY="bottom">
        {profile.name.toUpperCase()}
        <meshBasicMaterial ref={title} color={[2.3, 0.95, 0.3]} toneMapped={false} transparent />
      </Text>
      <Text font={FONT_BODY} fontSize={1.7} letterSpacing={0.42} anchorX="center" anchorY="top" position={[0, -0.8, 0]}>
        {profile.title.toUpperCase()}
        <meshBasicMaterial ref={sub} color={[0.45, 1.9, 2.1]} toneMapped={false} transparent />
      </Text>
    </group>
  );
}
