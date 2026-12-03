"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import { ConeGeometry, EdgesGeometry, Vector3, type Group } from "three";
import { EASTER_EGG } from "@/lib/world";
import { FONT_DISPLAY, palette } from "@/lib/palette";
import { runtime } from "@/lib/runtime";
import { useGame } from "@/store/game";
import { useDispose } from "@/hooks/useDispose";

const POS = new Vector3(...EASTER_EGG.position);

/** Easter egg: a lone pyramid drifting far off the charts. */
export function PyramidEgg() {
  const spin = useRef<Group>(null);
  const [near, setNear] = useState(false);
  const nearRef = useRef(false);
  const geo = useMemo(() => new ConeGeometry(4, 5.5, 4, 1), []);
  const edges = useMemo(() => new EdgesGeometry(geo), [geo]);
  useDispose(geo, edges);

  useFrame((_, dt) => {
    const d = runtime.ship.position.distanceTo(POS);
    if (spin.current) {
      spin.current.rotation.y += dt * 0.15;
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
          <meshStandardMaterial color="#c9a36a" roughness={0.9} flatShading />
        </mesh>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={palette.signal} />
        </lineSegments>
        <mesh position={[0, 2.9, 0]}>
          <octahedronGeometry args={[0.3, 0]} />
          <meshBasicMaterial color={[3, 1.6, 0.4]} toneMapped={false} />
        </mesh>
      </group>
      {near && (
        <Billboard position={[0, 6, 0]}>
          <Text font={FONT_DISPLAY} fontSize={0.9} letterSpacing={0.12} anchorX="center">
            {"ERROR 404 · PHARAOH NOT FOUND"}
            <meshBasicMaterial color={[2.2, 1, 0.35]} toneMapped={false} />
          </Text>
        </Billboard>
      )}
    </group>
  );
}
