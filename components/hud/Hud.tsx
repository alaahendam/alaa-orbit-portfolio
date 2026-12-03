"use client";

import { useEffect } from "react";
import { DataPanel } from "@/components/hud/DataPanel";
import { ScanPrompt } from "@/components/hud/ScanPrompt";
import { TopBar } from "@/components/hud/TopBar";
import { SignalMeter } from "@/components/hud/SignalMeter";
import { Radar } from "@/components/hud/Radar";
import { Speedometer } from "@/components/hud/Speedometer";
import { TargetMarkers } from "@/components/hud/TargetMarkers";
import { ShipLog } from "@/components/hud/ShipLog";
import { Toasts } from "@/components/hud/Toasts";
import { HelpOverlay } from "@/components/hud/HelpOverlay";
import { Ending } from "@/components/hud/Ending";
import { BootSequence } from "@/components/hud/BootSequence";
import { MobileDock } from "@/components/hud/MobileDock";
import { TitleCard } from "@/components/hud/TitleCard";
import { useHudKeys } from "@/hooks/useHudKeys";
import { useRafLoop } from "@/hooks/useRafLoop";
import { runtime } from "@/lib/runtime";
import { setAudioEnabled, updateAudio } from "@/lib/audio";
import { TOTAL_FRAGMENTS, useGame } from "@/store/game";

/** Everything drawn over the canvas. */
export function Hud() {
  const phase = useGame((s) => s.phase);
  const muted = useGame((s) => s.muted);
  const hydrated = useGame((s) => s.hydrated);
  const helpSeen = useGame((s) => s.helpSeen);
  const touch = useGame((s) => s.touch);
  useHudKeys();

  useEffect(() => {
    setAudioEnabled(!muted);
  }, [muted]);

  // first visit: show the controls once the camera has settled
  useEffect(() => {
    if (phase === "playing" && hydrated && !helpSeen) useGame.getState().setHelpOpen(true);
  }, [phase, hydrated, helpSeen]);

  useRafLoop(() => {
    const g = useGame.getState();
    updateAudio(g.decoded.length / TOTAL_FRAGMENTS, runtime.ship.speed, runtime.ship.boosting);
  }, !muted);

  const playing = phase === "playing";
  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      <TopBar />
      {playing && (
        <>
          <TargetMarkers />
          {touch ? (
            <MobileDock />
          ) : (
            <>
              <div className="fixed bottom-3 left-3 hidden sm:block">
                <SignalMeter />
              </div>
              <div className="fixed bottom-3 left-1/2 hidden -translate-x-1/2 md:block">
                <Speedometer />
              </div>
              <div className="fixed bottom-3 right-3">
                <Radar />
              </div>
            </>
          )}
          <ScanPrompt />
        </>
      )}
      <DataPanel />
      <Toasts />
      <ShipLog />
      <HelpOverlay />
      <Ending />
      <BootSequence />
      <TitleCard />
    </div>
  );
}
