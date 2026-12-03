"use client";

import { useEffect, useRef } from "react";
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
import { MobileFlightButtons } from "@/components/hud/MobileFlightButtons";
import { TitleCard } from "@/components/hud/TitleCard";
import { TimeDilation } from "@/components/hud/TimeDilation";
import { AutopilotPrompt } from "@/components/hud/AutopilotPrompt";
import { useHudKeys } from "@/hooks/useHudKeys";
import { useRafLoop } from "@/hooks/useRafLoop";
import { runtime } from "@/lib/runtime";
import { WORLD } from "@/lib/world";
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
    // proximity to anything massive drives the drone swell and the rumble
    let proximity = 0;
    runtime.markers.forEach((m, id) => {
      const size = WORLD[id].size;
      const k = 1 - Math.min(Math.max((m.distance - size * 1.4) / (size * 4.6), 0), 1);
      proximity = Math.max(proximity, k * k * (3 - 2 * k));
    });
    updateAudio({
      signal: g.decoded.length / TOTAL_FRAGMENTS,
      speed: runtime.ship.speed,
      boosting: runtime.ship.boosting,
      proximity,
      travelWarp: runtime.travelWarp,
    });
  }, !muted);

  // event horizon: the instruments shear, smear and lose colour as time dilates
  const instruments = useRef<HTMLDivElement>(null);
  const reduced = useGame((s) => s.reducedMotion);
  useRafLoop((_, time) => {
    const el = instruments.current;
    if (!el) return;
    const w = runtime.warp;
    if (w <= 0) {
      el.style.filter = "";
      el.style.transform = "";
      return;
    }
    const wobble = reduced ? 0 : Math.sin(time * (2 - w * 1.6)) * w * 2.5;
    el.style.filter = `blur(${(w * w * 3).toFixed(2)}px) saturate(${(1 - w * 0.7).toFixed(2)})`;
    el.style.transform = `skewX(${wobble.toFixed(2)}deg) scale(${(1 + w * 0.03).toFixed(3)})`;
    el.style.opacity = String(1 - Math.max(0, w - 0.7) * 3);
  }, phase === "warp");

  const playing = phase === "playing";
  const flying = playing || phase === "warp";
  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      <TopBar />
      {phase === "warp" && <TimeDilation />}
      {flying && (
        <div ref={instruments} className="fixed inset-0 origin-center">
          <TargetMarkers />
          {touch ? (
            <>
              <MobileDock />
              {playing && <MobileFlightButtons />}
            </>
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
          {playing && <ScanPrompt />}
          {playing && <AutopilotPrompt />}
        </div>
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
