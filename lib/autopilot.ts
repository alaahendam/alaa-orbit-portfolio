import { Vector3 } from "three";
import { WORLD, type TargetId } from "@/lib/world";

/**
 * Autopilot / warp travel state (per-frame, outside React).
 * align → (warp | approach) → cinematic → done
 */
export type TravelPhase = "align" | "warp" | "approach" | "cinematic";

export const travel = {
  target: null as TargetId | null,
  phase: null as TravelPhase | null,
  /** seconds in the current phase */
  t: 0,
  /** warp leg: quadratic Bézier from → ctrl → to over `duration` seconds */
  from: new Vector3(),
  ctrl: new Vector3(),
  to: new Vector3(),
  duration: 0,
};

/** Hops longer than this use the warp leg; shorter ones fly normally. */
export const WARP_MIN_DISTANCE = 300;
export const CINEMATIC_SECONDS = 3.4;

const bodyPos = new Vector3();
const dir = new Vector3();
const closest = new Vector3();
const seg = new Vector3();
const solid = Object.values(WORLD).filter((b) => b.radius > 0);

/** How close to the gate counts as "parked at it" (just outside its crossing radius). */
export const GATE_PARKED_DISTANCE = WORLD.gate.scanRange + 250;

/** True when the ship is waiting just outside the gate. */
export function isParkedAtGate(from: Vector3): boolean {
  return from.distanceTo(bodyPos.set(...WORLD.gate.position)) < GATE_PARKED_DISTANCE;
}

/**
 * Where to park for a target: on the side facing the ship, inside scan range
 * (so the scan prompt is live on arrival), outside the body.
 *
 * The gate is a two-step choice: the first trip parks just OUTSIDE its
 * crossing radius; travelling to it again from there aims INSIDE that radius,
 * so the ship flies in and the crossing starts. (Phones have no thrust, so
 * this second trip is the only way in on touch.)
 */
export function standoffFor(id: TargetId, from: Vector3, out: Vector3): Vector3 {
  const b = WORLD[id];
  const enterGate = id === "gate" && isParkedAtGate(from);
  bodyPos.set(...b.position);
  dir.copy(from).sub(bodyPos);
  if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
  dir.normalize();
  // a little above the plane looks better on arrival
  dir.y += 0.18;
  dir.normalize();
  const dist =
    id === "gate"
      ? enterGate
        ? b.scanRange * 0.5
        : b.scanRange + 90
      : Math.min(b.size * 2 + 24, b.scanRange * 0.78);
  return out.copy(bodyPos).addScaledVector(dir, Math.max(dist, b.radius + 12));
}

/** Plan the warp leg, bending the path around any solid body in the way. */
export function planWarp(from: Vector3, to: Vector3, seconds: number): void {
  travel.from.copy(from);
  travel.to.copy(to);
  travel.duration = seconds;
  travel.ctrl.copy(from).add(to).multiplyScalar(0.5);
  seg.copy(to).sub(from);
  const len = seg.length();
  seg.divideScalar(len || 1);
  for (const b of solid) {
    bodyPos.set(...b.position);
    const k = Math.min(Math.max(bodyPos.clone().sub(from).dot(seg), 0), len);
    closest.copy(from).addScaledVector(seg, k);
    const miss = closest.distanceTo(bodyPos);
    const clearance = b.radius * 1.8 + 30;
    if (miss < clearance && k > 1 && k < len - 1) {
      // push the control point away from the body
      dir.copy(closest).sub(bodyPos);
      if (dir.lengthSq() < 1e-6) dir.set(0, 1, 0);
      dir.normalize();
      travel.ctrl.copy(closest).addScaledVector(dir, (clearance - miss) * 2.2 + clearance);
    }
  }
}

/** Point on the warp leg at eased progress e (0..1). */
export function warpPoint(e: number, out: Vector3): Vector3 {
  const u = 1 - e;
  return out
    .copy(travel.from)
    .multiplyScalar(u * u)
    .addScaledVector(travel.ctrl, 2 * u * e)
    .addScaledVector(travel.to, e * e);
}

export function resetTravel(): void {
  travel.target = null;
  travel.phase = null;
  travel.t = 0;
}
