"use client";

import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import type { FragmentId } from "@/data/profile";
import { runtime } from "@/lib/runtime";
import { GATE_HORIZON, TARGET_IDS, WORLD, type TargetId } from "@/lib/world";
import { isGateOpen, useGame } from "@/store/game";
import { sfx } from "@/lib/audio";
import { SPEED_DEMON } from "@/lib/flight";

const SCAN_TIME = 1.6;
const positions = Object.fromEntries(TARGET_IDS.map((id) => [id, new Vector3(...WORLD[id].position)])) as Record<
  TargetId,
  Vector3
>;

/**
 * World logic tick: discovery, scan target selection, scan progress,
 * achievements that depend on flight, and the gate trigger.
 */
export function ScanSystem() {
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const game = useGame.getState();
    const ship = runtime.ship.position;
    const scan = runtime.scan;

    if (game.phase !== "playing") {
      scan.progress = 0;
      return;
    }

    // discovery + nearest scannable target
    let nearest: TargetId | null = null;
    let nearestD = Infinity;
    for (const id of TARGET_IDS) {
      const d = ship.distanceTo(positions[id]);
      if (d < WORLD[id].discoverRange && !game.discovered.includes(id)) game.discover(id);
      if (id === "gate") continue;
      if (d < WORLD[id].scanRange && d < nearestD) {
        nearest = id;
        nearestD = d;
      }
    }
    if (nearest !== game.scanTarget) {
      game.setScanTarget(nearest);
      scan.progress = 0;
    }
    scan.target = nearest;

    // scanning
    const holding = runtime.input.scan;
    if (nearest) {
      const id = nearest as FragmentId;
      const already = game.decoded.includes(id);
      if (holding && !scanLatch.held) {
        if (already) {
          scanLatch.held = true;
          if (game.activePanel !== id) game.openPanel(id);
        } else {
          if (scan.progress === 0) sfx("scanStart");
          scan.progress = Math.min(1, scan.progress + dt / SCAN_TIME);
          if (scan.progress >= 1) {
            scanLatch.held = true;
            scan.progress = 0;
            game.decode(id);
            sfx("decode");
          }
        }
      } else if (!holding) {
        scanLatch.held = false;
        scan.progress = Math.max(0, scan.progress - dt * 1.5);
      }
    } else {
      scan.progress = 0;
      if (!holding) scanLatch.held = false;
    }

    // speed demon
    if (runtime.ship.boosting && runtime.ship.speed > SPEED_DEMON) {
      runtime.speedDemonTime += dt;
      if (runtime.speedDemonTime > 3) game.unlock("speed-demon");
    } else {
      runtime.speedDemonTime = 0;
    }

    // signal gate
    if (isGateOpen(game.decoded.length) && ship.distanceTo(positions.gate) < GATE_HORIZON * 3.2) {
      game.setTravelTarget(null);
      game.openPanel(null);
      game.setPhase("warp");
      sfx("warp");
    }
  });
  return null;
}

/** Requires releasing E between actions so one long press doesn't chain. */
const scanLatch = { held: false };
