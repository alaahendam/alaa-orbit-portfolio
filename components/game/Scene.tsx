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
import { FILL_COLOR, SUN_COLOR, SUN_INTENSITY } from "@/lib/lighting";

export function Scene() {
  return (
    <>
      <Skybox />
      <Starfield />
      <SpaceDust />

      {/* ONE key light: the star. A whisper of cold galactic fill, no ambient. */}
      <pointLight position={[0, 0, 0]} color={SUN_COLOR} intensity={SUN_INTENSITY} decay={0} />
      <hemisphereLight args={[FILL_COLOR, "#000000", 0.6]} />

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
