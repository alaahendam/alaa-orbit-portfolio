import { Vector3 } from "three";
import { SHIP_START, type TargetId } from "@/lib/world";

/**
 * Per-frame mutable game state. Lives outside React on purpose: the ship,
 * camera, radar and HUD readouts update 60×/s and must not trigger renders.
 * Only low-frequency, meaningful changes go through the Zustand store.
 */
export interface MarkerScreen {
  x: number;
  y: number;
  /** true when the point is in front of the camera and inside the viewport */
  onScreen: boolean;
  distance: number;
}

export const runtime = {
  ship: {
    position: new Vector3(...SHIP_START),
    velocity: new Vector3(),
    forward: new Vector3(0, 0, -1),
    yaw: 0,
    pitch: 0,
    roll: 0,
    speed: 0,
    boosting: false,
    braking: false,
    /** 0..1 main engine output (for plume + audio) */
    thrust: 0,
    /** signed RCS commands (-1..1) this frame: yaw, pitch, and translation brake */
    rcsYaw: 0,
    rcsPitch: 0,
  },
  input: {
    thrust: 0,
    yaw: 0,
    pitch: 0,
    boost: false,
    brake: false,
    scan: false,
    /** normalised pointer offset from screen centre while dragging, -1..1 */
    steerX: 0,
    steerY: 0,
    steering: false,
  },
  scan: {
    target: null as TargetId | null,
    progress: 0,
  },
  /** 0..1 camera reveal after the boot sequence */
  intro: 0,
  /** 0..1 warp sequence through the signal gate */
  warp: 0,
  /** 0..1 autopilot warp-travel intensity (streaks, FOV, chroma) */
  travelWarp: 0,
  /** seconds spent above the "speed demon" threshold */
  speedDemonTime: 0,
  markers: new Map<TargetId, MarkerScreen>(),
  time: 0,
};

/** On-screen touch buttons (hold to thrust / brake). */
export function setTouchControl(key: "thrust" | "brake", on: boolean): void {
  if (key === "thrust") runtime.input.thrust = on ? 1 : 0;
  else runtime.input.brake = on;
}

export function resetShip(): void {
  runtime.ship.position.set(...SHIP_START);
  runtime.ship.velocity.set(0, 0, 0);
  runtime.ship.yaw = 0;
  runtime.ship.pitch = 0;
  runtime.ship.roll = 0;
  runtime.ship.speed = 0;
  runtime.warp = 0;
  runtime.scan.progress = 0;
  runtime.scan.target = null;
}
