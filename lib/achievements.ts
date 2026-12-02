export type AchievementId = "first-contact" | "full-decode" | "speed-demon" | "explorer" | "pharaoh" | "event-horizon";

export interface Achievement {
  id: AchievementId;
  title: string;
  description: string;
}

export const ACHIEVEMENTS: Record<AchievementId, Achievement> = {
  "first-contact": { id: "first-contact", title: "First Contact", description: "Decoded your first signal fragment." },
  "full-decode": { id: "full-decode", title: "Full Decode", description: "Restored every fragment of the signal." },
  "speed-demon": { id: "speed-demon", title: "Speed Demon", description: "Held full boost for three seconds." },
  explorer: { id: "explorer", title: "Explorer", description: "Charted every object in the Hendam System." },
  pharaoh: { id: "pharaoh", title: "Pharaoh's Echo", description: "Found the pyramid drifting far beyond the charts." },
  "event-horizon": { id: "event-horizon", title: "Event Horizon", description: "Crossed the Signal Gate." },
};
