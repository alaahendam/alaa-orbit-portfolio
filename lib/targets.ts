import { fragments, type FragmentId } from "@/data/profile";
import type { TargetId } from "@/lib/world";

export function codenameOf(id: TargetId): string {
  if (id === "gate") return "Signal Gate";
  return fragments.find((f) => f.id === id)?.codename ?? id;
}

/** What the HUD may reveal about a target, given progress. */
export function targetLabel(id: TargetId, discovered: TargetId[], decoded: FragmentId[]): string {
  if (id === "gate") return "Signal Gate";
  if (decoded.includes(id)) return codenameOf(id);
  return discovered.includes(id) ? `${codenameOf(id)} · corrupted` : "Unknown signal";
}

/** Nearest undecoded fragment — the subtle "where next" hint. */
export function nextHint(distances: Map<TargetId, number>, decoded: FragmentId[], gateOpen: boolean): TargetId | null {
  let best: TargetId | null = null;
  let bestD = Infinity;
  for (const [id, d] of distances) {
    const pending = id === "gate" ? gateOpen : !decoded.includes(id);
    if (pending && d < bestD) {
      best = id;
      bestD = d;
    }
  }
  return best;
}
