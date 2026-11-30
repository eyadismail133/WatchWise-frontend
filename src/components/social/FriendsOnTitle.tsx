import { Link } from "react-router";
import { profilePath } from "../../lib/profile";
import { Heart, Star, Users } from "lucide-react";
import { trpc } from "../../providers/trpcClient";
import { useAuth } from "../../hooks/useAuth";
import { describeSignal, displayName, namesSummary } from "../../hooks/useFriends";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { FriendAvatars } from "./FriendAvatars";

interface FriendsOnTitleProps {
  tmdbId: number;
  mediaType: "movie" | "tv";
}

/** "Rana watched this · 5/5" — the people you follow who have this title. Renders nothing when there are none. */
export function FriendsOnTitle({ tmdbId, mediaType }: FriendsOnTitleProps) {
  const { isAuthenticated } = useAuth();
  const { data } = trpc.social.friendsOnTitle.useQuery(
    { tmdbId, mediaType },
    { enabled: isAuthenticated && tmdbId > 0, staleTime: 60_000 },
  );
  const items = data?.items ?? [];
  if (items.length === 0) return null;

  const watched = items.filter((i) => i.status === "watched" || i.favorite).length;
  const wants = items.filter((i) => i.status === "want_to_watch" && !i.favorite).length;
  const rated = items.filter((i) => i.rating != null);
  const average = rated.length ? rated.reduce((s, i) => s + (i.rating ?? 0), 0) / rated.length : null;

  return (
    <section aria-labelledby="friends-heading" className="rounded-2xl border border-[#d4a843]/20 bg-[#d4a843]/[0.04] p-5">
      <div className="flex flex-wrap items-center gap-3">
        <FriendAvatars users={items.map((i) => i.user)} size="sm" max={4} />
        <div className="min-w-0 flex-1">
          <h2 id="friends-heading" className="flex items-center gap-1.5 font-display text-lg font-bold">
            <Users className="h-4 w-4 text-[#d4a843]" aria-hidden="true" />
            {namesSummary(items.map((i) => i.user))} {items.length === 1 ? "has" : "have"} this
          </h2>
          <p className="text-sm text-muted-foreground">
            {[watched > 0 && `${watched} watched`, wants > 0 && `${wants} want to watch`, average != null && `friends rate it ${average.toFixed(1)}/5`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.slice(0, 6).map((i) => (
          <li key={i.user.id}>
            <Link
              to={profilePath(i.user)}
              className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843]"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={i.user.image ?? i.user.avatar ?? undefined} alt="" className="object-cover" />
                <AvatarFallback className="bg-[#d4a843]/20 text-xs text-[#d4a843]">
                  {(i.user.name || "?").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 text-sm">
                <span className="font-semibold">{displayName(i.user)}</span>{" "}
                <span className="text-muted-foreground">{describeSignal(i)}</span>
              </span>
              {i.favorite ? (
                <Heart className="ml-auto h-3.5 w-3.5 shrink-0 fill-rose-400 text-rose-400" aria-label="Favorite" />
              ) : i.rating != null && i.rating >= 4 ? (
                <Star className="ml-auto h-3.5 w-3.5 shrink-0 fill-[#d4a843] text-[#d4a843]" aria-hidden="true" />
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      {items.length > 6 && <p className="mt-2 text-xs text-muted-foreground">+{items.length - 6} more people you follow</p>}
    </section>
  );
}
