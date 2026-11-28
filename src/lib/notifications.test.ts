import { describe, expect, it } from "vitest";
import { notificationLink } from "./notifications";

const actor = { username: "rana" };

describe("notificationLink", () => {
  it("sends each notification type somewhere useful", () => {
    expect(notificationLink({ type: "new_follower", tmdbId: null, mediaType: null, actor })).toBe("/u/rana");
    expect(notificationLink({ type: "suggestion_received", tmdbId: 42, mediaType: "movie", actor })).toBe("/inbox?tab=for-you");
    expect(notificationLink({ type: "suggestion_watched", tmdbId: 42, mediaType: "tv", actor })).toBe("/title/tv/42");
    expect(notificationLink({ type: "friend_watched_from_list", tmdbId: 7, mediaType: "movie", actor })).toBe("/title/movie/7");
  });

  it("falls back to the inbox when there is nothing more specific", () => {
    expect(notificationLink({ type: "new_follower", tmdbId: null, mediaType: null, actor: { username: null } })).toBe("/inbox");
    expect(notificationLink({ type: "suggestion_watched", tmdbId: null, mediaType: null, actor })).toBe("/inbox");
  });
});
