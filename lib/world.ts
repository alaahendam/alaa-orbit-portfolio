import type { FragmentId } from "@/data/profile";

/** Everything the scanner / radar / markers know about. */
export type TargetId = FragmentId | "gate";

export type Vec3 = readonly [number, number, number];

export interface WorldBody {
  id: TargetId;
  position: Vec3;
  /** Physical radius used for ship collision (0 = pass-through, e.g. nebula). */
  radius: number;
  /** Distance from the body's centre at which scanning is possible. */
  scanRange: number;
  /** Distance at which the radar blip resolves into a named target. */
  discoverRange: number;
}

/**
 * The layout of the Hendam System. Career stops orbit the core star roughly
 * in chronological order (clockwise seen from above), so a natural loop reads
 * like the CV.
 */
export const WORLD: Record<TargetId, WorldBody> = {
  education: { id: "education", position: [0, 0, 0], radius: 10, scanRange: 26, discoverRange: 90 },
  "air-defense": { id: "air-defense", position: [44, 6, 32], radius: 5.5, scanRange: 16, discoverRange: 60 },
  goplace: { id: "goplace", position: [70, -4, -22], radius: 7, scanRange: 18, discoverRange: 60 },
  manaseer: { id: "manaseer", position: [32, 10, -68], radius: 7, scanRange: 18, discoverRange: 60 },
  portpro: { id: "portpro", position: [-32, -6, -72], radius: 9, scanRange: 20, discoverRange: 65 },
  asset: { id: "asset", position: [-74, 4, -14], radius: 10, scanRange: 20, discoverRange: 65 },
  adfinis: { id: "adfinis", position: [-52, 8, 44], radius: 7.5, scanRange: 19, discoverRange: 60 },
  skills: { id: "skills", position: [112, 22, 88], radius: 0, scanRange: 40, discoverRange: 100 },
  certifications: { id: "certifications", position: [-104, -18, 86], radius: 3.5, scanRange: 13, discoverRange: 50 },
  gate: { id: "gate", position: [0, 26, -150], radius: 0, scanRange: 11, discoverRange: 120 },
};

export const TARGET_IDS = Object.keys(WORLD) as TargetId[];

/** Hidden easter egg — not on radar, not in markers. */
export const EASTER_EGG = { position: [158, 74, -118] as Vec3, range: 14 };

export const SHIP_START: Vec3 = [8, 6, 118];
export const WORLD_BOUNDARY = 240;
export const GATE_HORIZON = 6;
export const STAR_RADIUS = 9;
