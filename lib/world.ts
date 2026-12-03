import type { FragmentId } from "@/data/profile";

/** Everything the scanner / radar / markers know about. */
export type TargetId = FragmentId | "gate";

export type Vec3 = readonly [number, number, number];

export interface WorldBody {
  id: TargetId;
  position: Vec3;
  /** Visual radius of the body (framing, scan ring, markers). */
  size: number;
  /** Physical radius used for ship collision (0 = pass-through: nebula, ring hole, gate). */
  radius: number;
  /** Distance from the body's centre at which scanning is possible. */
  scanRange: number;
  /** Distance at which the radar blip resolves into a named target. */
  discoverRange: number;
}

function body(
  id: TargetId,
  position: Vec3,
  size: number,
  opts: { solid?: boolean; scan?: number; discover?: number } = {},
): WorldBody {
  return {
    id,
    position,
    size,
    radius: opts.solid === false ? 0 : size,
    scanRange: opts.scan ?? size * 2.2 + 40,
    discoverRange: opts.discover ?? Math.max(700, size * 10),
  };
}

/**
 * The layout of the Hendam System, at a scale where each stop is a
 * destination: bodies are huge relative to the ~4-unit ship and spread over
 * ~2000 units. Career stops loop around the core star roughly in
 * chronological order (clockwise seen from above). Long hops use the `F`
 * autopilot warp.
 */
export const WORLD: Record<TargetId, WorldBody> = {
  education: body("education", [0, 0, 0], 60, { scan: 190, discover: 4000 }),
  "air-defense": body("air-defense", [320, 24, 300], 24),
  goplace: body("goplace", [600, -30, -180], 34, { scan: 120 }),
  manaseer: body("manaseer", [340, 70, -600], 70, { solid: false, scan: 150 }),
  portpro: body("portpro", [-300, -24, -760], 48, { scan: 190 }),
  asset: body("asset", [-960, 40, -120], 260, { solid: false, scan: 330, discover: 1600 }),
  adfinis: body("adfinis", [-560, 34, 640], 36, { scan: 140 }),
  skills: body("skills", [960, 200, 740], 200, { solid: false, scan: 230, discover: 1400 }),
  certifications: body("certifications", [140, -150, 980], 9, { scan: 60, discover: 500 }),
  // the crossing starts at ~8 r_s, outside the accretion disk, so the hole and
  // its lensed disk fill the frame while the ship creeps in
  gate: body("gate", [0, 140, -1750], 40, { solid: false, scan: 320, discover: 4000 }),
};

export const TARGET_IDS = Object.keys(WORLD) as TargetId[];

/** Hidden easter egg — not on radar, not in markers. */
export const EASTER_EGG = { position: [1650, 520, -1350] as Vec3, range: 45, size: 14 };

export const SHIP_START: Vec3 = [60, 45, 760];
export const WORLD_BOUNDARY = 2700;
export const GATE_HORIZON = 40;
export const STAR_RADIUS = 60;
