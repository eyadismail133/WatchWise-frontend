export const REACTIONS = [
  { type: "fire", emoji: "🔥", label: "Fire" },
  { type: "love", emoji: "❤️", label: "Love" },
  { type: "laugh", emoji: "😂", label: "Funny" },
  { type: "wow", emoji: "😮", label: "Wow" },
  { type: "sad", emoji: "😢", label: "Sad" },
] as const;

export type ReactionType = (typeof REACTIONS)[number]["type"];
export interface ReactionSummary {
  counts: Partial<Record<ReactionType, number>>;
  mine: ReactionType | null;
}

/** Apply a local change before the server answers, so taps feel instant. */
export function applyReaction(s: ReactionSummary, next: ReactionType | null): ReactionSummary {
  const counts = { ...s.counts };
  if (s.mine) counts[s.mine] = Math.max(0, (counts[s.mine] ?? 1) - 1);
  if (next) counts[next] = (counts[next] ?? 0) + 1;
  for (const k of Object.keys(counts) as ReactionType[]) if (!counts[k]) delete counts[k];
  return { counts, mine: next };
}
