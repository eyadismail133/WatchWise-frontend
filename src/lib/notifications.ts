/** Where a notification leads when clicked. */
export function notificationLink(n: {
  type: string;
  tmdbId: number | null;
  mediaType: "movie" | "tv" | null;
  actor: { username: string | null };
}) {
  if (n.type === "new_follower") return n.actor.username ? `/u/${n.actor.username}` : "/inbox";
  if (n.type === "suggestion_received") return "/inbox?tab=for-you";
  if (n.tmdbId && n.mediaType) return `/title/${n.mediaType}/${n.tmdbId}`;
  return "/inbox";
}
