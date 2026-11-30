import { useEffect } from "react";
import { profilePath } from "../lib/profile";
import { Link, useSearchParams } from "react-router";
import { Bell, BookmarkPlus, Check, Eye, Inbox as InboxIcon, Loader2, Send, X } from "lucide-react";
import { toast } from "sonner";
import { usePageMeta } from "../hooks/usePageMeta";
import { useAuth } from "../hooks/useAuth";
import { useInvalidateLibrary } from "../hooks/useLibrary";
import { trpc } from "../providers/trpcClient";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { SignedOutState } from "../components/SignedOutState";
import { NotificationItem } from "../components/social/NotificationItem";
import { timeAgo } from "../lib/time";

const TMDB_IMG = "https://image.tmdb.org/t/p/w185";
const TABS = ["activity", "for-you", "sent"] as const;
type Tab = (typeof TABS)[number];

function Poster({ tmdbId, mediaType }: { tmdbId: number; mediaType: "movie" | "tv" }) {
  const { data } = trpc.movie.details.useQuery({ id: tmdbId, mediaType }, { staleTime: 30 * 60_000 });
  const poster = data?.poster_path?.replace("/w500/", "/w185/") ?? null;
  return (
    <Link to={`/title/${mediaType}/${tmdbId}`} className="block w-16 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] rounded-md">
      <div className="aspect-[2/3] overflow-hidden rounded-md bg-muted">
        {poster && <img src={poster.startsWith("http") ? poster : `${TMDB_IMG}${poster}`} alt={data?.title ?? ""} loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <span className="sr-only">{data?.title}</span>
    </Link>
  );
}

function TitleLabel({ tmdbId, mediaType }: { tmdbId: number; mediaType: "movie" | "tv" }) {
  const { data } = trpc.movie.details.useQuery({ id: tmdbId, mediaType }, { staleTime: 30 * 60_000 });
  return (
    <Link to={`/title/${mediaType}/${tmdbId}`} className="font-semibold hover:text-[#e8c866]">
      {data?.title ?? "…"}
    </Link>
  );
}

function MiniAvatar({ user }: { user: { name: string; image: string | null; avatar: string | null } }) {
  return (
    <Avatar className="h-6 w-6">
      <AvatarImage src={user.image ?? user.avatar ?? undefined} alt="" className="object-cover" />
      <AvatarFallback className="bg-[#d4a843]/20 text-[10px] text-[#d4a843]">{user.name.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

const statusText = { pending: "Not opened yet", added: "On their watchlist", watched: "Watched it", dismissed: "Passed" } as const;

function Empty({ icon: Icon, children }: { icon: typeof Bell; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-16 text-center text-sm text-muted-foreground">
      <Icon className="h-8 w-8" aria-hidden="true" />
      <p className="max-w-xs">{children}</p>
    </div>
  );
}

function LoadMore({ hasNextPage, isFetchingNextPage, fetchNextPage }: { hasNextPage?: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown }) {
  if (!hasNextPage) return null;
  return (
    <div className="flex justify-center pt-3">
      <Button variant="ghost" size="sm" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage}>
        {isFetchingNextPage ? "Loading…" : "Load more"}
      </Button>
    </div>
  );
}

function ActivityTab() {
  const utils = trpc.useUtils();
  const q = trpc.notification.list.useInfiniteQuery({ limit: 20 }, { getNextPageParam: (l) => l.nextCursor });
  const markRead = trpc.notification.markRead.useMutation({
    onSuccess: () => {
      void utils.notification.unreadCount.invalidate();
      void utils.notification.list.invalidate();
    },
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  const anyUnread = items.some((n) => !n.readAt);

  if (q.isLoading) return <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />;
  if (q.isError)
    return (
      <Empty icon={Bell}>
        Couldn't load notifications. <button type="button" className="text-[#d4a843] hover:underline" onClick={() => q.refetch()}>Retry</button>
      </Empty>
    );
  if (items.length === 0) return <Empty icon={Bell}>No notifications yet. New followers, titles friends send you and what they watch will show up here.</Empty>;

  return (
    <div>
      {anyUnread && (
        <div className="mb-2 flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => markRead.mutate(undefined)} disabled={markRead.isPending}>
            <Check className="mr-1.5 h-4 w-4" aria-hidden="true" /> Mark all read
          </Button>
        </div>
      )}
      <div className="space-y-1">
        {items.map((n) => (
          <NotificationItem key={n.id} n={n} onOpen={() => !n.readAt && markRead.mutate({ ids: [n.id] })} />
        ))}
      </div>
      <LoadMore {...q} />
    </div>
  );
}

function ForYouTab() {
  const utils = trpc.useUtils();
  const invalidateLibrary = useInvalidateLibrary();
  const q = trpc.suggestion.inbox.useInfiniteQuery({ limit: 20, status: "open" }, { getNextPageParam: (l) => l.nextCursor });
  const respond = trpc.suggestion.respond.useMutation({
    onSuccess: (res, vars) => {
      void utils.suggestion.inbox.invalidate();
      if (vars.action === "add") {
        invalidateLibrary();
        toast.success(res.status === "watched" ? "You've already watched this one" : "Added to your watchlist");
      }
    },
    onError: (err) => toast.error(err.message),
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  if (q.isLoading) return <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />;
  if (q.isError)
    return (
      <Empty icon={InboxIcon}>
        Couldn't load suggestions. <button type="button" className="text-[#d4a843] hover:underline" onClick={() => q.refetch()}>Retry</button>
      </Empty>
    );
  if (items.length === 0) return <Empty icon={InboxIcon}>Nothing here yet. When people you follow send you a title, it lands here.</Empty>;

  return (
    <div>
      <ul className="space-y-3">
        {items.map((s) => {
          const busy = respond.isPending && respond.variables?.id === s.id;
          return (
            <li key={s.id} className="flex gap-3 rounded-xl border border-border/50 bg-card p-3">
              <Poster tmdbId={s.tmdbId} mediaType={s.mediaType} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                  <MiniAvatar user={s.sender} />
                  <Link to={profilePath(s.sender)} className="font-semibold text-foreground hover:underline">{s.sender.name}</Link>
                  sent you <TitleLabel tmdbId={s.tmdbId} mediaType={s.mediaType} />
                </p>
                {s.note && <p className="mt-1 text-sm italic">“{s.note}”</p>}
                <p className="mt-1 text-xs text-muted-foreground">{timeAgo(s.createdAt)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {s.status === "added" ? (
                    <span className="inline-flex items-center gap-1 text-xs text-[#e8c866]"><Check className="h-3.5 w-3.5" aria-hidden="true" /> On your watchlist</span>
                  ) : (
                    <Button size="sm" onClick={() => respond.mutate({ id: s.id, action: "add" })} disabled={busy} className="bg-[#d4a843] text-black hover:bg-[#e8c866]">
                      <BookmarkPlus className="mr-1.5 h-4 w-4" aria-hidden="true" /> Add to watchlist
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => respond.mutate({ id: s.id, action: "dismiss" })} disabled={busy}>
                    <X className="mr-1.5 h-4 w-4" aria-hidden="true" /> {s.status === "added" ? "Hide" : "Not for me"}
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      <LoadMore {...q} />
    </div>
  );
}

function SentTab() {
  const q = trpc.suggestion.sent.useInfiniteQuery({ limit: 20 }, { getNextPageParam: (l) => l.nextCursor });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  if (q.isLoading) return <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />;
  if (q.isError)
    return (
      <Empty icon={Send}>
        Couldn't load what you sent. <button type="button" className="text-[#d4a843] hover:underline" onClick={() => q.refetch()}>Retry</button>
      </Empty>
    );
  if (items.length === 0) return <Empty icon={Send}>You haven't sent anything yet. Use “Send to a friend” on any title page.</Empty>;

  return (
    <div>
      <ul className="space-y-2">
        {items.map((s) => (
          <li key={s.id} className="flex items-center gap-3 rounded-xl border border-border/50 bg-card p-3">
            <Poster tmdbId={s.tmdbId} mediaType={s.mediaType} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <TitleLabel tmdbId={s.tmdbId} mediaType={s.mediaType} /> to
                <MiniAvatar user={s.recipient} />
                <Link to={profilePath(s.recipient)} className="font-semibold text-foreground hover:underline">{s.recipient.name}</Link>
              </p>
              {s.note && <p className="mt-0.5 truncate italic text-muted-foreground">“{s.note}”</p>}
              <p className={`mt-1 inline-flex items-center gap-1 text-xs ${s.status === "watched" ? "text-emerald-300" : "text-muted-foreground"}`}>
                {s.status === "watched" && <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
                {statusText[s.status]} · {timeAgo(s.createdAt)}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <LoadMore {...q} />
    </div>
  );
}

export default function Inbox() {
  usePageMeta("Inbox", "Notifications and titles your friends sent you on WatchWise.");
  const { isAuthenticated, isLoading } = useAuth();
  const [params, setParams] = useSearchParams();
  const requested = params.get("tab") as Tab | null;
  const tab: Tab = requested && TABS.includes(requested) ? requested : "activity";
  const utils = trpc.useUtils();

  // Opening the inbox refreshes the bell badge.
  useEffect(() => {
    if (isAuthenticated) void utils.notification.unreadCount.invalidate();
  }, [isAuthenticated, utils]);

  if (isLoading) return <Loader2 className="mx-auto my-24 h-8 w-8 animate-spin text-muted-foreground" aria-label="Loading" />;
  if (!isAuthenticated) {
    return (
      <SignedOutState
        icon={InboxIcon}
        title="Inbox"
        description="Sign in to see your notifications and the titles friends send you."
        perks={["New followers", "Titles friends think you'll love", "Know when they watch your picks"]}
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#d4a843]/10">
          <InboxIcon className="h-5 w-5 text-[#d4a843]" aria-hidden="true" />
        </div>
        <h1 className="font-display text-xl font-bold">Inbox</h1>
      </div>
      <Tabs value={tab} onValueChange={(v) => setParams(v === "activity" ? {} : { tab: v }, { replace: true })}>
        <TabsList className="mb-4">
          <TabsTrigger value="activity"><Bell className="mr-1.5 h-4 w-4" aria-hidden="true" />Notifications</TabsTrigger>
          <TabsTrigger value="for-you"><InboxIcon className="mr-1.5 h-4 w-4" aria-hidden="true" />For you</TabsTrigger>
          <TabsTrigger value="sent"><Send className="mr-1.5 h-4 w-4" aria-hidden="true" />Sent</TabsTrigger>
        </TabsList>
        <TabsContent value="activity"><ActivityTab /></TabsContent>
        <TabsContent value="for-you"><ForYouTab /></TabsContent>
        <TabsContent value="sent"><SentTab /></TabsContent>
      </Tabs>
    </div>
  );
}
