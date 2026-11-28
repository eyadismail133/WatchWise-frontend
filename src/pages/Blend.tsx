import { useState } from "react";
import { Link, useParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { Dices, Loader2, Lock, Popcorn } from "lucide-react";
import { usePageMeta } from "../hooks/usePageMeta";
import { useAuth } from "../hooks/useAuth";
import { trpc } from "../providers/trpcClient";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { SignedOutState } from "../components/SignedOutState";
import { MatchRing } from "../components/social/TasteMatchCard";
import { TitleRefCard } from "../components/social/TitleRefCard";
import { ease } from "../lib/motion";

type Ref = { tmdbId: number; mediaType: "movie" | "tv" };

function Section({ title, hint, items, subtitle }: { title: string; hint: string; items: Ref[]; subtitle?: (r: Ref) => string | null }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-10" aria-label={title}>
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <p className="mb-4 text-sm text-muted-foreground">{hint}</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {items.map((r, i) => (
          <TitleRefCard key={`${r.mediaType}-${r.tmdbId}`} tmdbId={r.tmdbId} mediaType={r.mediaType} index={i} subtitle={subtitle?.(r)} />
        ))}
      </div>
    </section>
  );
}

function Person({ user }: { user: { name: string; image: string | null; avatar: string | null } }) {
  return (
    <Avatar className="h-16 w-16 ring-4 ring-background sm:h-20 sm:w-20">
      <AvatarImage src={user.image ?? user.avatar ?? undefined} alt={user.name} className="object-cover" />
      <AvatarFallback className="bg-[#d4a843]/20 text-2xl font-bold text-[#d4a843]">{user.name.charAt(0).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

/** Spotify-Blend-style watch-together page for me and another user. */
export default function Blend() {
  const { username = "" } = useParams<{ username: string }>();
  usePageMeta(`Blend with @${username}`, "What you and a friend could watch together on WatchWise.");
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [pick, setPick] = useState<Ref | null>(null);

  const profile = trpc.user.getProfile.useQuery({ username }, { enabled: !!username });
  const me = trpc.user.getMyProfile.useQuery(undefined, { enabled: isAuthenticated });
  const targetId = profile.data?.id;
  const isSelf = targetId != null && me.data?.id === targetId;
  const blend = trpc.social.blend.useQuery(
    { userId: targetId ?? 0 },
    { enabled: isAuthenticated && targetId != null && !isSelf, retry: false },
  );

  if (!authLoading && !isAuthenticated) {
    return (
      <SignedOutState
        icon={Popcorn}
        title="Blend"
        description="Sign in to see what you and a friend could watch together."
        perks={["Titles you both want to watch", "Their favorites you haven't seen", "A random pick for tonight"]}
      />
    );
  }

  if (profile.isLoading || blend.isLoading || authLoading) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-label="Loading blend" />
      </div>
    );
  }

  if (profile.error || !profile.data) {
    return <p className="py-24 text-center text-muted-foreground">User not found.</p>;
  }

  if (isSelf) {
    return (
      <p className="py-24 text-center text-muted-foreground">
        Pick someone else to blend with. <Link to="/users" className="text-[#d4a843] hover:underline">Find people →</Link>
      </p>
    );
  }

  if (blend.error || !blend.data) {
    const forbidden = blend.error?.data?.code === "FORBIDDEN";
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 px-4 py-24 text-center text-muted-foreground">
        {forbidden && <Lock className="h-8 w-8" aria-hidden="true" />}
        <p>{blend.error?.message ?? "Couldn't load this blend."}</p>
        {!forbidden && (
          <Button variant="outline" size="sm" onClick={() => blend.refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const b = blend.data;
  const first = b.user.name.split(" ")[0] || b.user.name;
  const pool: Ref[] = b.bothWant.length ? b.bothWant : [...b.forMe, ...b.forThem, ...b.onTheirList, ...b.onMyList];
  const empty = pool.length === 0;
  const rating = (who: string, list: { tmdbId: number; mediaType: string; rating: number | null; favorite: boolean }[]) => (r: Ref) => {
    const hit = list.find((x) => x.tmdbId === r.tmdbId && x.mediaType === r.mediaType);
    if (!hit) return null;
    return hit.favorite ? `${who}: favorite` : hit.rating ? `${who}: ${hit.rating}/5` : null;
  };

  const rollPick = () => {
    if (pool.length === 0) return;
    const candidates = pool.length > 1 && pick ? pool.filter((p) => p.tmdbId !== pick.tmdbId || p.mediaType !== pick.mediaType) : pool;
    setPick(candidates[Math.floor(Math.random() * candidates.length)]);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: ease.out }}
        className="flex flex-col items-center gap-4 rounded-3xl border border-[#d4a843]/20 bg-gradient-to-br from-[#d4a843]/10 via-card to-card p-6 text-center sm:flex-row sm:text-left"
      >
        <div className="flex items-center">
          {me.data && <Person user={me.data} />}
          <div className="-ml-4">
            <Person user={b.user} />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#d4a843]">Blend</p>
          <h1 className="font-display text-2xl font-bold sm:text-3xl">You + {first}</h1>
          <p className="text-sm text-muted-foreground">
            {b.label}
            {b.bothWant.length > 0 && ` · ${b.bothWant.length} title${b.bothWant.length === 1 ? "" : "s"} you both want to watch`}
          </p>
        </div>
        <MatchRing percent={b.percent} size={80} />
      </motion.header>

      {!empty && (
        <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <Button onClick={rollPick} className="rounded-full bg-[#d4a843] text-black hover:bg-[#e8c866]">
            <Dices className="mr-2 h-4 w-4" aria-hidden="true" />
            {pick ? "Pick another" : "Pick something for tonight"}
          </Button>
          <AnimatePresence mode="wait">
            {pick && (
              <motion.div
                key={`${pick.mediaType}-${pick.tmdbId}`}
                initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="w-40"
                aria-live="polite"
              >
                <TitleRefCard tmdbId={pick.tmdbId} mediaType={pick.mediaType} subtitle="Tonight's pick" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {empty ? (
        <p className="py-16 text-center text-muted-foreground">
          Nothing to blend yet. Add titles to your watchlist and rate what you've seen, then check back.
        </p>
      ) : (
        <>
          <Section title="You both want to watch" hint="The easiest movie-night decision." items={b.bothWant} />
          <Section title={`${first} loved, you haven't seen`} hint={`Borrow from ${first}'s favorites.`} items={b.forMe} subtitle={rating(first, b.forMe)} />
          <Section title={`You loved, ${first} hasn't seen`} hint="Titles you could show them." items={b.forThem} subtitle={rating("You", b.forThem)} />
          <Section title={`On ${first}'s list`} hint="They want to watch these; you haven't saved them." items={b.onTheirList} />
          <Section title="On your list" hint={`You want to watch these; ${first} hasn't saved them.`} items={b.onMyList} />
        </>
      )}
    </div>
  );
}
