import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../contracts/app-router";
import { trpc } from "../providers/trpcClient";
import { useAuth } from "./useAuth";

type Outputs = inferRouterOutputs<AppRouter>;
export type FriendSignals = Outputs["social"]["friendSignals"];
export type SocialUser = FriendSignals["friends"][number];
export type FriendSignal = FriendSignals["items"][number] & { user: SocialUser };

// One index per response object, shared by every card on the page.
const indexCache = new WeakMap<FriendSignals, Map<string, FriendSignal[]>>();

function indexSignals(data: FriendSignals) {
  let index = indexCache.get(data);
  if (index) return index;
  index = new Map();
  const users = new Map(data.friends.map((f) => [f.id, f]));
  for (const item of data.items) {
    const user = users.get(item.userId);
    if (!user) continue;
    const key = `${item.mediaType}:${item.tmdbId}`;
    const list = index.get(key) ?? [];
    list.push({ ...item, user });
    index.set(key, list);
  }
  indexCache.set(data, index);
  return index;
}

/**
 * People I follow (with public watchlists) who saved this title, read from one
 * shared, cached `social.friendSignals` query: no request per poster.
 */
export function useFriendsForTitle(tmdbId: number, mediaType: "movie" | "tv"): FriendSignal[] {
  const { isAuthenticated } = useAuth();
  const { data } = trpc.social.friendSignals.useQuery(undefined, {
    enabled: isAuthenticated,
    staleTime: 5 * 60_000,
  });
  if (!data) return [];
  return indexSignals(data).get(`${mediaType}:${tmdbId}`) ?? [];
}

export function displayName(user: Pick<SocialUser, "name" | "username">) {
  return user.name?.split(" ")[0] || user.username || "Someone";
}

/** "Rana", "Rana and Omar", "Rana and 2 others". */
export function namesSummary(users: Pick<SocialUser, "name" | "username">[]) {
  if (users.length === 0) return "";
  if (users.length === 1) return displayName(users[0]);
  if (users.length === 2) return `${displayName(users[0])} and ${displayName(users[1])}`;
  return `${displayName(users[0])} and ${users.length - 1} others`;
}

/** What one friend's signal says about the title, in plain words. */
export function describeSignal(s: { status: string | null; rating: number | null; favorite: boolean }) {
  if (s.favorite && s.rating) return `loved it · ${s.rating}/5`;
  if (s.favorite) return "has it in their favorites";
  if (s.status === "watched" && s.rating) return `watched it · ${s.rating}/5`;
  if (s.status === "watched") return "watched it";
  if (s.status === "want_to_watch") return "wants to watch it";
  return "saved it";
}
