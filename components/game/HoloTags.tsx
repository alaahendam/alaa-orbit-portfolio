"use client";

import { SharedShaderMaterial } from "@/components/game/SharedShaderMaterial";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { AdditiveBlending, Color, Vector3, type Group } from "three";
import { fragments, GATE_THRESHOLD, type FragmentId } from "@/data/profile";
import { hologramFragment, hologramVertex } from "@/shaders/hologram";
import { runtime } from "@/lib/runtime";
import { WORLD, type TargetId } from "@/lib/world";
import { FONT_BODY, FONT_DISPLAY, palette } from "@/lib/palette";
import { useShaderTime } from "@/hooks/useShaderTime";
import { isGateOpen, useGame } from "@/store/game";

const W = 12;
const H = 3.4;
const SHOW_DISTANCE = 95;

function useHoloUniforms(corrupt: number) {
  return useMemo(
    () => ({
      uTime: { value: 0 },
      uOpacity: { value: 0.5 },
      uCorrupt: { value: corrupt },
      uColor: { value: new Color(palette.holo) },
      uCorruptColor: { value: new Color(palette.burnt) },
      uAspect: { value: [W, H] },
    }),
    [corrupt],
  );
}

/** A hologram panel floating above a world object: corrupted until decoded. */
function HoloTag({ id, title, index }: { id: TargetId; title: string; index: number }) {
  const body = WORLD[id];
  const decoded = useGame((s) => (id === "gate" ? isGateOpen(s.decoded.length) : s.decoded.includes(id as FragmentId)));
  const count = useGame((s) => s.decoded.length);
  const group = useRef<Group>(null);
  const uniforms = useHoloUniforms(decoded ? 0 : 1);
  useShaderTime(uniforms);
  const pos = useMemo(() => new Vector3(...body.position), [body.position]);
  const lift = body.size * 1.25 + 6;
  const showDistance = Math.max(body.scanRange * 1.6, SHOW_DISTANCE);

  useFrame(() => {
    if (!group.current) return;
    const d = runtime.ship.position.distanceTo(pos);
    const g = useGame.getState();
    // restraint: only the object you're actually scanning (and the gate as
    // you close in) projects a hologram — the world stays clean otherwise
    const relevant = id === "gate" ? d < 900 : g.scanTarget === id;
    group.current.visible = relevant && d < showDistance && g.travelTarget === null;
    // keep the tag legible: scale with distance
    group.current.scale.setScalar(Math.max(0.8, d / 90));
  });

  const label =
    id === "gate"
      ? decoded
        ? "SIGNAL GATE · OPEN"
        : `SIGNAL GATE · LOCKED ${Math.min(count, GATE_THRESHOLD)}/${GATE_THRESHOLD}`
      : decoded
        ? title.toUpperCase()
        : "/// CORRUPTED FRAGMENT ///";
  const sub =
    id === "gate"
      ? decoded
        ? "FLY INTO THE HORIZON"
        : "DECODE MORE FRAGMENTS"
      : decoded
        ? `FRAGMENT ${String(index).padStart(2, "0")} · DECODED`
        : `FRAGMENT ${String(index).padStart(2, "0")} · HOLD E TO SCAN`;

  return (
    <group ref={group} position={[body.position[0], body.position[1] + lift, body.position[2]]}>
      <Billboard>
        <mesh>
          <planeGeometry args={[W, H, 1, 24]} />
          <SharedShaderMaterial
            vertexShader={hologramVertex}
            fragmentShader={hologramFragment}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={AdditiveBlending}
          />
        </mesh>
        <Text font={FONT_DISPLAY} fontSize={1.05} letterSpacing={0.1} position={[0, 0.45, 0.01]} anchorX="center" anchorY="middle">
          {label}
          <meshBasicMaterial color={decoded ? [0.6, 2.2, 2.4] : [2.4, 0.8, 0.25]} toneMapped={false} />
        </Text>
        <Text font={FONT_BODY} fontSize={0.55} letterSpacing={0.22} position={[0, -0.75, 0.01]} anchorX="center" anchorY="middle">
          {sub}
          <meshBasicMaterial color={[1.6, 1.5, 1.35]} toneMapped={false} />
        </Text>
      </Billboard>
    </group>
  );
}

export function HoloTags() {
  return (
    <>
      {fragments.map((f, i) => (
        <HoloTag key={f.id} id={f.id} title={f.codename} index={i + 1} />
      ))}
      <HoloTag id="gate" title="Signal Gate" index={0} />
    </>
  );
}
