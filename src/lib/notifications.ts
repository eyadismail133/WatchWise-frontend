/** Where a notification leads when clicked. */
import { profilePath } from "./profile";
export function notificationLink(n: {
  type: string;
  tmdbId: number | null;
  mediaType: "movie" | "tv" | null;
  actor: { id: number; username: string | null };
}) {
  if (n.type === "new_follower") return profilePath(n.actor);
  if (n.type === "suggestion_received") return "/inbox?tab=for-you";
  if (n.tmdbId && n.mediaType) return `/title/${n.mediaType}/${n.tmdbId}`;
  return "/inbox";
}
