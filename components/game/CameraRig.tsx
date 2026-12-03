"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import { runtime } from "@/lib/runtime";
import { useGame } from "@/store/game";

const UP = new Vector3(0, 1, 0);
const INTRO_FROM = new Vector3(700, 520, 2300);
const ORIGIN = new Vector3(0, 0, 0);
const desiredPos = new Vector3();
const desiredLook = new Vector3();
const side = new Vector3();
const introPos = new Vector3();
const introLook = new Vector3();

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Third-person chase camera, intro reveal, autopilot "cinematic" framing. */
export function CameraRig() {
  const pos = useRef(new Vector3().copy(INTRO_FROM));
  const look = useRef(new Vector3());
  const orbit = useRef(0);
  const offset = useRef(new Vector3());
  const lookOffset = useRef(new Vector3());

  useFrame(({ camera }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    runtime.time += dt;
    const s = runtime.ship;
    const game = useGame.getState();
    const cam = camera as PerspectiveCamera;

    // chase target
    const cinematic = game.travelTarget !== null;
    const back = (cinematic ? 15 : 10.5) + s.speed * 0.05;
    const up = cinematic ? 6.5 : 3.4;
    desiredPos.copy(s.position).addScaledVector(s.forward, -back).addScaledVector(UP, up);
    if (cinematic) {
      side.crossVectors(s.forward, UP).normalize();
      desiredPos.addScaledVector(side, 7 * Math.sin(runtime.time * 0.25));
    }
    desiredLook.copy(s.position).addScaledVector(s.forward, cinematic ? 6 : 14);

    if (game.phase === "loading" || game.phase === "boot") {
      // slow establishing orbit around the system while the terminal runs
      orbit.current += dt * 0.04;
      introPos.copy(INTRO_FROM).applyAxisAngle(UP, orbit.current);
      pos.current.copy(introPos);
      look.current.copy(ORIGIN);
    } else if (game.phase === "reveal") {
      runtime.intro = Math.min(1, runtime.intro + dt / (game.reducedMotion ? 1.2 : 6.5));
      const t = easeInOutCubic(runtime.intro);
      introPos.copy(INTRO_FROM).applyAxisAngle(UP, orbit.current);
      pos.current.lerpVectors(introPos, desiredPos, t);
      introLook.copy(ORIGIN);
      look.current.lerpVectors(introLook, desiredLook, t);
      if (runtime.intro >= 1) game.setPhase("playing");
    } else if (game.phase !== "ending") {
      // smooth the *offset* from the ship, not the absolute position, so the
      // camera never falls behind at high speed — it only lags on rotation
      desiredPos.sub(s.position);
      offset.current.lerp(desiredPos, 1 - Math.exp(-(game.phase === "warp" ? 2.5 : 5) * dt));
      pos.current.copy(s.position).add(offset.current);
      desiredLook.sub(s.position);
      lookOffset.current.lerp(desiredLook, 1 - Math.exp(-9 * dt));
      look.current.copy(s.position).add(lookOffset.current);
    }
    if (game.phase === "reveal" || game.phase === "boot" || game.phase === "loading") {
      offset.current.copy(pos.current).sub(s.position);
      lookOffset.current.copy(look.current).sub(s.position);
    }

    cam.position.copy(pos.current);
    if (!game.reducedMotion && (s.boosting || game.phase === "warp")) {
      const amp = s.boosting ? 0.04 + (s.speed / 210) * 0.05 : runtime.warp * 0.25;
      cam.position.x += (Math.random() - 0.5) * amp;
      cam.position.y += (Math.random() - 0.5) * amp;
    }
    cam.lookAt(look.current);

    const targetFov = 55 + Math.min(s.speed, 210) * 0.05 + (s.boosting ? 5 : 0) + runtime.warp * 30;
    if (Math.abs(cam.fov - targetFov) > 0.01) {
      cam.fov = MathUtils.lerp(cam.fov, targetFov, 1 - Math.exp(-4 * dt));
      cam.updateProjectionMatrix();
    }
  });

  return null;
}
