"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MathUtils, Vector3, type Group } from "three";
import { runtime } from "@/lib/runtime";
import { EASTER_EGG, WORLD, WORLD_BOUNDARY } from "@/lib/world";
import {
  CINEMATIC_SECONDS,
  WARP_MIN_DISTANCE,
  planWarp,
  resetTravel,
  standoffFor,
  travel,
  warpPoint,
} from "@/lib/autopilot";
import { sfx } from "@/lib/audio";
import { ACCEL, BOOST_ACCEL, BOOST_SPEED, MAX_SPEED } from "@/lib/flight";
import { useGame } from "@/store/game";
import { ShipModel } from "@/components/game/ShipModel";

// ── tuning ──────────────────────────────────────────────────────────────────
const YAW_RATE = 1.35;
const PITCH_RATE = 1.0;
const PITCH_LIMIT = 1.2;
const ANGULAR_RESPONSE = 4; // lower = heavier, more inertial rotation
const COAST_DRAG = 0.3; // inertia: forward velocity bleeds off slowly
const GRIP = 2.4; // lateral velocity is killed quickly → turns feel planted
const BRAKE_DRAG = 3.2;
const SHIP_RADIUS = 2.5;

// preallocated scratch (no per-frame allocations)
const fwd = new Vector3();
const vF = new Vector3();
const vL = new Vector3();
const toBody = new Vector3();
const bodyPos = new Vector3();
const desired = new Vector3();
const eggPos = new Vector3(...EASTER_EGG.position);

const solidBodies = Object.values(WORLD).filter((b) => b.radius > 0);

function forwardFrom(yaw: number, pitch: number, out: Vector3): Vector3 {
  const cp = Math.cos(pitch);
  return out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
}

function wrapAngle(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** Steering toward a point: yaw/pitch commands, angular error and distance. */
const aim = { yaw: 0, pitch: 0, err: 0, dist: 0, targetYaw: 0, targetPitch: 0 };
function aimAt(point: Vector3) {
  desired.copy(point).sub(runtime.ship.position);
  const dist = Math.max(desired.length(), 0.001);
  aim.targetYaw = Math.atan2(-desired.x, -desired.z);
  aim.targetPitch = Math.asin(MathUtils.clamp(desired.y / dist, -1, 1));
  const dy = wrapAngle(aim.targetYaw - runtime.ship.yaw);
  const dp = aim.targetPitch - runtime.ship.pitch;
  aim.yaw = MathUtils.clamp(dy * 2.2, -1, 1);
  aim.pitch = MathUtils.clamp(dp * 2.2, -1, 1);
  aim.err = Math.abs(dy) + Math.abs(dp);
  aim.dist = dist;
}

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const warpPos = new Vector3();
const warpAhead = new Vector3();

/** Flight model + the scout craft. Physics write into runtime.ship. */
export function Ship() {
  const group = useRef<Group>(null);
  const angVel = useRef({ yaw: 0, pitch: 0 });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const s = runtime.ship;
    const input = runtime.input;
    const game = useGame.getState();
    const flying = game.phase === "playing" && !game.logOpen && !game.helpOpen;

    // ── resolve control intent ──
    let yawIn = 0;
    let pitchIn = 0;
    let thrust = 0;
    let boost = false;
    let brake = false;
    if (flying) {
      yawIn = input.yaw;
      pitchIn = input.pitch;
      thrust = input.thrust;
      boost = input.boost && thrust >= 0;
      brake = input.brake;
      if (input.steering) {
        const dz = (v: number) => (Math.abs(v) < 0.06 ? 0 : v);
        yawIn += -dz(input.steerX) * 1.4;
        pitchIn += dz(input.steerY) * 1.4;
      }
      const manual = yawIn !== 0 || pitchIn !== 0 || thrust !== 0 || brake;
      const target = game.travelTarget;
      if (target && travel.target !== target) {
        // engage: park point decided now, start by swinging the nose onto it
        travel.target = target;
        travel.phase = "align";
        travel.t = 0;
        standoffFor(target, s.position, travel.to);
      }
      if (!target && travel.target) {
        resetTravel();
        runtime.travelWarp = 0;
        if (game.cinematic) game.setCinematic(false);
      }
      if (target && travel.phase) {
        travel.t += dt;
        // manual input cancels — except mid-warp, which is committed
        if (manual && !game.touch && travel.phase !== "warp") {
          game.setTravelTarget(null);
        } else if (travel.phase === "align") {
          aimAt(travel.to);
          yawIn = aim.yaw;
          pitchIn = aim.pitch;
          thrust = 0;
          brake = true;
          if (aim.err < 0.06 || travel.t > 2.4) {
            if (aim.dist > WARP_MIN_DISTANCE) {
              planWarp(s.position, travel.to, MathUtils.clamp(aim.dist / 1100, 2.4, 5.2));
              travel.phase = "warp";
              sfx("jump");
            } else {
              travel.phase = "approach";
            }
            travel.t = 0;
          }
        } else if (travel.phase === "approach") {
          aimAt(travel.to);
          yawIn = aim.yaw;
          pitchIn = aim.pitch;
          const facing = Math.max(0, 1 - aim.err / 1.2);
          thrust = aim.dist > 25 ? facing : aim.dist > 4 ? facing * 0.4 : 0;
          brake = s.speed > Math.max(aim.dist * 0.9, 3);
          if (aim.dist < 8 && s.speed < 10) {
            travel.phase = "cinematic";
            travel.t = 0;
            game.setCinematic(true);
          }
        } else if (travel.phase === "cinematic") {
          // hold: drift to a stop, nose easing toward the body
          aimAt(bodyPos.set(...WORLD[target].position));
          yawIn = aim.yaw * 0.25;
          pitchIn = aim.pitch * 0.25;
          brake = true;
          if (travel.t > CINEMATIC_SECONDS) {
            game.setCinematic(false);
            game.setTravelTarget(null);
            game.setSelectedTarget(null);
          }
        }
      }
      if (boost && thrust === 0) thrust = 1;
    }
    if (game.phase === "warp") {
      // the crossing: engines off, the ship swings its nose onto the hole
      thrust = 0;
      desired.set(...WORLD.gate.position).sub(s.position);
      const dist = Math.max(desired.length(), 0.001);
      const targetYaw = Math.atan2(-desired.x, -desired.z);
      const targetPitch = Math.asin(MathUtils.clamp(desired.y / dist, -1, 1));
      yawIn = MathUtils.clamp(wrapAngle(targetYaw - s.yaw) * 1.6, -1, 1);
      pitchIn = MathUtils.clamp((targetPitch - s.pitch) * 1.6, -1, 1);
    }

    // ── rotation (weighted, smoothed angular velocity) ──
    const k = 1 - Math.exp(-ANGULAR_RESPONSE * dt);
    const yawCmd = MathUtils.clamp(yawIn, -1, 1);
    const pitchCmd = MathUtils.clamp(pitchIn, -1, 1);
    angVel.current.yaw += (yawCmd * YAW_RATE - angVel.current.yaw) * k;
    angVel.current.pitch += (pitchCmd * PITCH_RATE - angVel.current.pitch) * k;
    s.yaw += angVel.current.yaw * dt;
    s.pitch = MathUtils.clamp(s.pitch + angVel.current.pitch * dt, -PITCH_LIMIT, PITCH_LIMIT);
    // RCS fire to start AND stop a rotation: command minus current rate
    s.rcsYaw = MathUtils.clamp((yawCmd * YAW_RATE - angVel.current.yaw) * 2, -1, 1);
    s.rcsPitch = MathUtils.clamp((pitchCmd * PITCH_RATE - angVel.current.pitch) * 2, -1, 1);
    // visual bank into turns
    const targetRoll = angVel.current.yaw * 0.38;
    s.roll += (targetRoll - s.roll) * (1 - Math.exp(-3.5 * dt));
    forwardFrom(s.yaw, s.pitch, fwd);
    s.forward.copy(fwd);

    // ── translation ──
    const cap = boost ? BOOST_SPEED : MAX_SPEED;
    const along = s.velocity.dot(fwd);
    if (thrust < 0 || along < cap) s.velocity.addScaledVector(fwd, thrust * (boost ? BOOST_ACCEL : ACCEL) * dt);
    vF.copy(fwd).multiplyScalar(s.velocity.dot(fwd));
    vL.copy(s.velocity).sub(vF);
    vF.multiplyScalar(Math.exp(-(brake ? BRAKE_DRAG : thrust !== 0 ? 0.05 : COAST_DRAG) * dt));
    vL.multiplyScalar(Math.exp(-(brake ? BRAKE_DRAG : GRIP) * dt));
    s.velocity.copy(vF).add(vL);
    const speed = s.velocity.length();
    if (speed > cap) s.velocity.multiplyScalar(MathUtils.lerp(1, cap / speed, 1 - Math.exp(-3 * dt)));

    // warp: the ship is caught at the horizon — it slows to a crawl while
    // space bends around it (the lensing effect does the heavy lifting)
    if (game.phase === "warp") {
      bodyPos.set(...WORLD.gate.position);
      toBody.copy(bodyPos).sub(s.position).normalize();
      // bleed off speed, then creep inward ever more slowly (time dilation)
      s.velocity.multiplyScalar(Math.exp(-2 * dt)).addScaledVector(toBody, dt * 8 * (1 - runtime.warp));
    }

    const warping = game.travelTarget !== null && travel.phase === "warp";
    if (warping) {
      // warp leg: follow the planned curve kinematically, nose along the path
      const k = Math.min(travel.t / travel.duration, 1);
      const e = easeInOutCubic(k);
      warpPoint(e, warpPos);
      s.velocity.copy(warpPos).sub(s.position).divideScalar(Math.max(dt, 1e-3));
      s.position.copy(warpPos);
      warpPoint(Math.min(e + 0.04, 1), warpAhead);
      if (warpAhead.distanceToSquared(s.position) > 1) {
        aimAt(warpAhead);
        s.yaw += wrapAngle(aim.targetYaw - s.yaw) * (1 - Math.exp(-5 * dt));
        s.pitch += (aim.targetPitch - s.pitch) * (1 - Math.exp(-5 * dt));
      }
      runtime.travelWarp = Math.pow(Math.sin(Math.PI * k), 0.7);
      thrust = 1;
      if (k >= 1) {
        // drop out of warp with a little residual drift, then the arrival shot
        s.velocity.copy(s.forward).multiplyScalar(14);
        runtime.travelWarp = 0;
        travel.phase = "cinematic";
        travel.t = 0;
        game.setCinematic(true);
      }
    } else {
      runtime.travelWarp = 0;
      s.position.addScaledVector(s.velocity, dt);
    }

    // ── collisions with solid bodies ──
    for (const b of solidBodies) {
      bodyPos.set(...b.position);
      toBody.copy(s.position).sub(bodyPos);
      const min = b.radius + SHIP_RADIUS;
      const d = toBody.length();
      if (d < min && d > 0.0001) {
        toBody.divideScalar(d);
        s.position.copy(bodyPos).addScaledVector(toBody, min);
        const into = s.velocity.dot(toBody);
        if (into < 0) s.velocity.addScaledVector(toBody, -into * 1.35);
      }
    }
    // easter egg pyramid is solid too
    toBody.copy(s.position).sub(eggPos);
    const eggR = EASTER_EGG.size + SHIP_RADIUS;
    if (toBody.length() < eggR && toBody.length() > 0.0001) {
      s.position.copy(eggPos).addScaledVector(toBody.normalize(), eggR);
    }

    // ── soft world boundary ──
    const r = s.position.length();
    if (r > WORLD_BOUNDARY) {
      s.velocity.addScaledVector(s.position, (-(r - WORLD_BOUNDARY) * 0.6 * dt) / r);
    }

    s.speed = warping ? Math.min(s.velocity.length(), 9999) : s.velocity.length();
    s.boosting = (boost && thrust > 0) || warping;
    s.braking = brake;
    s.thrust = Math.max(0, thrust) * (s.speed < BOOST_SPEED * 1.05 ? 1 : 0.6);

    // ── apply to scene graph ──
    if (group.current) {
      group.current.position.copy(s.position);
      group.current.rotation.set(s.pitch, s.yaw, s.roll, "YXZ");
      group.current.visible = game.phase !== "ending";
    }
  });

  return (
    <group ref={group}>
      <ShipModel />
    </group>
  );
}
