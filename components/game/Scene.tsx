"use client";

import { Skybox } from "@/components/game/Skybox";
import { Starfield } from "@/components/game/Starfield";
import { SpaceDust } from "@/components/game/SpaceDust";
import { Effects } from "@/components/game/Effects";
import { Ship } from "@/components/game/Ship";
import { CameraRig } from "@/components/game/CameraRig";
import { CoreStar } from "@/components/game/objects/CoreStar";
import { AirDefenseStation } from "@/components/game/objects/AirDefenseStation";
import { GoPlaceLattice } from "@/components/game/objects/GoPlaceLattice";
import { ManaseerBelt } from "@/components/game/objects/ManaseerBelt";
import { PortProHarbor } from "@/components/game/objects/PortProHarbor";
import { AssetRing } from "@/components/game/objects/AssetRing";
import { AdfinisArchive } from "@/components/game/objects/AdfinisArchive";
import { SkillNebula } from "@/components/game/objects/SkillNebula";
import { DerelictSatellite } from "@/components/game/objects/DerelictSatellite";
import { SignalGate } from "@/components/game/objects/SignalGate";
import { PyramidEgg } from "@/components/game/objects/PyramidEgg";
import { WorldTitle } from "@/components/game/objects/WorldTitle";
import { HoloTags } from "@/components/game/HoloTags";
import { ScanSystem } from "@/components/game/ScanSystem";
import { ScanFx } from "@/components/game/ScanFx";
import { Projector } from "@/components/game/Projector";
import { WarpSystem } from "@/components/game/WarpSystem";
import { palette } from "@/lib/palette";

export function Scene() {
  return (
    <>
      <Skybox />
      <Starfield />
      <SpaceDust />

      {/* The core star is the key light of the whole system */}
      <pointLight position={[0, 0, 0]} color="#ffb27a" intensity={3.2} decay={0} />
      <hemisphereLight args={[palette.holo, "#1a0d06", 0.14]} />
      <ambientLight intensity={0.06} />

      <CoreStar />
      <AirDefenseStation />
      <GoPlaceLattice />
      <ManaseerBelt />
      <PortProHarbor />
      <AssetRing />
      <AdfinisArchive />
      <SkillNebula />
      <DerelictSatellite />
      <SignalGate />
      <PyramidEgg />
      <WorldTitle />

      <HoloTags />

      {/* order matters: ship physics → world logic → camera → fx */}
      <Ship />
      <ScanSystem />
      <WarpSystem />
      <CameraRig />
      <ScanFx />
      <Projector />
      <Effects />
    </>
  );
}
