"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { ConeGeometry, Vector3, type Group } from "three";
import { EASTER_EGG } from "@/lib/world";
import { FONT_DISPLAY } from "@/lib/palette";
import { runtime } from "@/lib/runtime";
import { createNoise3 } from "@/lib/rng";
import { useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

const POS = new Vector3(...EASTER_EGG.position);

/** Weathered stone: a pyramid-shaped asteroid, chipped by micrometeorites. */
function makePyramid(): ConeGeometry {
  const g = new ConeGeometry(4, 5.5, 4, 6);
  const noise = createNoise3(1922);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const n = noise(x * 0.9, y * 0.9, z * 0.9) * 0.18;
    p.setXYZ(i, x * (1 + n), y, z * (1 + n));
  }
  g.computeVertexNormals();
  return g;
}

/** Easter egg: a lone pyramid drifting far off the charts. */
export function PyramidEgg() {
  const spin = useRef<Group>(null);
  const [near, setNear] = useState(false);
  const nearRef = useRef(false);
  const geo = useMemo(() => makePyramid(), []);
  useDispose(geo);

  useFrame((_, dt) => {
    const d = runtime.ship.position.distanceTo(POS);
    if (spin.current) {
      spin.current.rotation.y += dt * 0.05;
      // only resolves once you actually venture out here
      spin.current.visible = d < 450;
    }
    const close = d < 160;
    if (close !== nearRef.current) {
      nearRef.current = close;
      setNear(close);
    }
    if (d < EASTER_EGG.range) useGame.getState().findEgg();
  });

  return (
    <group position={EASTER_EGG.position} scale={EASTER_EGG.size / 4}>
      <group ref={spin} rotation={[0.2, 0, 0.1]}>
        <mesh geometry={geo}>
          <meshStandardMaterial color="#a8875a" roughness={0.96} metalness={0.02} flatShading />
        </mesh>
        {/* the gilded capstone still catches the light */}
        <mesh position={[0, 2.55, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[0.45, 0.5, 4]} />
          <meshStandardMaterial color="#d8b25a" metalness={1} roughness={0.25} />
        </mesh>
      </group>
      {near && (
        <Billboard position={[0, 6, 0]}>
          <Text font={FONT_DISPLAY} fontSize={0.6} letterSpacing={0.2} anchorX="center">
            {"ERROR 404 · PHARAOH NOT FOUND"}
            <meshBasicMaterial color={[1.3, 0.75, 0.35]} toneMapped={false} transparent opacity={0.8} />
          </Text>
        </Billboard>
      )}
    </group>
  );
}
