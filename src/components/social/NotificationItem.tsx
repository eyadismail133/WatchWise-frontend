import { Link } from "react-router";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../contracts/app-router";
import { trpc } from "../../providers/trpcClient";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { timeAgo } from "../../lib/time";
import { notificationLink } from "../../lib/notifications";

export type NotificationRow = inferRouterOutputs<AppRouter>["notification"]["list"]["items"][number];

function TitleName({ tmdbId, mediaType }: { tmdbId: number; mediaType: "movie" | "tv" }) {
  const { data } = trpc.movie.details.useQuery({ id: tmdbId, mediaType }, { staleTime: 30 * 60_000 });
  return <span className="font-semibold text-foreground">{data?.title ?? "a title"}</span>;
}

export function NotificationText({ n }: { n: NotificationRow }) {
  const who = <span className="font-semibold text-foreground">{n.actor.name}</span>;
  const title = n.tmdbId && n.mediaType ? <TitleName tmdbId={n.tmdbId} mediaType={n.mediaType} /> : <span>a title</span>;
  switch (n.type) {
    case "new_follower":
      return <>{who} started following you</>;
    case "suggestion_received":
      return (
        <>
          {who} thinks you'll like {title}
          {n.suggestion?.note && <span className="mt-0.5 block italic text-muted-foreground">“{n.suggestion.note}”</span>}
        </>
      );
    case "suggestion_watched":
      return <>{who} watched {title}, which you sent them</>;
    case "friend_watched_from_list":
      return <>{who} watched {title} from your watchlist</>;
    case "activity_reaction":
      return n.tmdbId ? <>{who} reacted to your activity on {title}</> : <>{who} reacted to your activity</>;
    default:
      return <>{who} did something</>;
  }
}

export function NotificationItem({ n, onOpen }: { n: NotificationRow; onOpen?: () => void }) {
  return (
    <Link
      to={notificationLink(n)}
      onClick={onOpen}
      className={`flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] ${n.readAt ? "" : "bg-[#d4a843]/[0.06]"}`}
    >
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={n.actor.image ?? n.actor.avatar ?? undefined} alt="" className="object-cover" />
        <AvatarFallback className="bg-[#d4a843]/20 text-xs text-[#d4a843]">{n.actor.name.charAt(0).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1 text-muted-foreground">
        <NotificationText n={n} />
        <span className="mt-0.5 block text-xs">{timeAgo(n.createdAt)}</span>
      </span>
      {!n.readAt && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#d4a843]" aria-label="Unread" />}
    </Link>
  );
}
