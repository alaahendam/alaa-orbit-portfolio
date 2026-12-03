"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import { runtime } from "@/lib/runtime";
import { TARGET_IDS, WORLD } from "@/lib/world";
import { BOOST_SPEED, MAX_SPEED } from "@/lib/flight";
import { useGame } from "@/store/game";

const UP = new Vector3(0, 1, 0);
const INTRO_FROM = new Vector3(700, 520, 2300);
const ORIGIN = new Vector3(0, 0, 0);
const desiredPos = new Vector3();
const desiredLook = new Vector3();
const side = new Vector3();
const introPos = new Vector3();
const bodyPos = new Vector3();
const bodies = TARGET_IDS.map((id) => ({ pos: new Vector3(...WORLD[id].position), size: WORLD[id].size }));

const BASE_FOV = 55;
const LONG_LENS_FOV = 40;

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** 0..1 — how much a massive body near the ship should pull the lens long. */
function longLensAmount(): number {
  const p = runtime.ship.position;
  let best = 0;
  for (const b of bodies) {
    const d = bodyPos.copy(b.pos).distanceTo(p);
    const k = MathUtils.smoothstep(d, b.size * 6, b.size * 2.4);
    if (k > best) best = k;
  }
  const slow = 1 - MathUtils.clamp(runtime.ship.speed / MAX_SPEED, 0, 1);
  return best * slow;
}

/**
 * Cinematic third-person camera: weighted follow with rotational inertia,
 * gentle FOV breathing on boost, a long lens near massive bodies, and a very
 * subtle handheld drift. Also flies the intro reveal and autopilot framing.
 */
export function CameraRig() {
  const pos = useRef(new Vector3().copy(INTRO_FROM));
  const look = useRef(new Vector3());
  const orbit = useRef(0);
  const offset = useRef(new Vector3());
  const lookOffset = useRef(new Vector3());
  const lens = useRef(0);

  useFrame(({ camera, clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    runtime.time += dt;
    const s = runtime.ship;
    const game = useGame.getState();
    const cam = camera as PerspectiveCamera;
    const reduced = game.reducedMotion;

    lens.current += (longLensAmount() - lens.current) * (1 - Math.exp(-0.8 * dt));
    const L = lens.current;

    // chase framing (long lens pulls the camera back so the ship stays the same size)
    const cinematic = game.travelTarget !== null;
    const back = (cinematic ? 17 : 12.5) + s.speed * 0.012 + L * 9;
    const up = (cinematic ? 5.5 : 3.2) + L * 1.4;
    desiredPos.copy(s.position).addScaledVector(s.forward, -back).addScaledVector(UP, up);
    if (cinematic) {
      side.crossVectors(s.forward, UP).normalize();
      desiredPos.addScaledVector(side, 6 * Math.sin(runtime.time * 0.2));
    }
    desiredLook.copy(s.position).addScaledVector(s.forward, cinematic ? 8 : 16 + L * 20);

    if (game.phase === "loading" || game.phase === "boot") {
      // slow establishing orbit around the system while the terminal runs
      orbit.current += dt * 0.02;
      introPos.copy(INTRO_FROM).applyAxisAngle(UP, orbit.current);
      pos.current.copy(introPos);
      look.current.copy(ORIGIN);
    } else if (game.phase === "reveal") {
      runtime.intro = Math.min(1, runtime.intro + dt / (reduced ? 1.2 : 6.5));
      const t = easeInOutCubic(runtime.intro);
      introPos.copy(INTRO_FROM).applyAxisAngle(UP, orbit.current);
      pos.current.lerpVectors(introPos, desiredPos, t);
      look.current.lerpVectors(ORIGIN, desiredLook, t);
      if (runtime.intro >= 1) game.setPhase("playing");
    } else if (game.phase !== "ending") {
      // smooth the *offset* from the ship (never falls behind at speed), with
      // a heavier response on rotation than on position = weighted feel
      desiredPos.sub(s.position);
      offset.current.lerp(desiredPos, 1 - Math.exp(-(game.phase === "warp" ? 1.6 : 2.8) * dt));
      pos.current.copy(s.position).add(offset.current);
      desiredLook.sub(s.position);
      lookOffset.current.lerp(desiredLook, 1 - Math.exp(-4.5 * dt));
      look.current.copy(s.position).add(lookOffset.current);
    }
    if (game.phase === "reveal" || game.phase === "boot" || game.phase === "loading") {
      offset.current.copy(pos.current).sub(s.position);
      lookOffset.current.copy(look.current).sub(s.position);
    }

    cam.position.copy(pos.current);
    if (!reduced) {
      // handheld: slow, layered, tiny
      const t = clock.elapsedTime;
      const amp = 0.05 + (s.boosting ? 0.04 : 0) + runtime.warp * 0.3 + runtime.travelWarp * 0.08;
      cam.position.x += (Math.sin(t * 0.71) * 0.6 + Math.sin(t * 1.93) * 0.4) * amp;
      cam.position.y += (Math.sin(t * 0.53 + 1.3) * 0.6 + Math.sin(t * 2.37) * 0.4) * amp;
    }
    cam.lookAt(look.current);

    const boostFov = s.boosting ? 7 * Math.min(s.speed / BOOST_SPEED, 1) : 0;
    const targetFov =
      MathUtils.lerp(BASE_FOV, LONG_LENS_FOV, L) +
      Math.min(s.speed, BOOST_SPEED) * 0.025 +
      boostFov +
      runtime.travelWarp * 22 +
      runtime.warp * 30;
    if (Math.abs(cam.fov - targetFov) > 0.01) {
      cam.fov = MathUtils.lerp(cam.fov, targetFov, 1 - Math.exp(-2.2 * dt));
      cam.updateProjectionMatrix();
    }
  });

  return null;
}
