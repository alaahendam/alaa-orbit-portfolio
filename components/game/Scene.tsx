"use client";

import { Skybox } from "@/components/game/Skybox";
import { Starfield } from "@/components/game/Starfield";
import { SpaceDust } from "@/components/game/SpaceDust";
import { Effects } from "@/components/game/Effects";
import { Ship } from "@/components/game/Ship";
import { CameraRig } from "@/components/game/CameraRig";
import { palette } from "@/lib/palette";

export function Scene() {
  return (
    <>
      <Skybox />
      <Starfield />
      <SpaceDust />

      {/* The core star is the key light of the whole system */}
      <pointLight position={[0, 0, 0]} color="#ffb27a" intensity={3.2} decay={0} />
      <hemisphereLight args={[palette.holo, "#1a0d06", 0.12]} />
      <ambientLight intensity={0.05} />

      <mesh>
        <sphereGeometry args={[9, 48, 48]} />
        <meshBasicMaterial color={[4, 1.6, 0.4]} toneMapped={false} />
      </mesh>

      {/* order matters: ship physics runs before the camera follows it */}
      <Ship />
      <CameraRig />
      <Effects />
    </>
  );
}
