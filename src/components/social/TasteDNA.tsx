import { Link } from "react-router";
import { motion } from "motion/react";
import { Award, Clapperboard, Clock, Lock, Sparkles, Star } from "lucide-react";
import { trpc } from "../../providers/trpcClient";
import { ease } from "../../lib/motion";

const GENRE_COLORS = ["#d4a843", "#e86a5c", "#4fb3a9", "#8b7cf6", "#5aa9e6", "#9ccc65"];

function Stat({ icon: Icon, value, label }: { icon: typeof Star; value: string; label: string }) {
  return (
    <div className="rounded-xl border border-border/50 bg-card p-3">
      <Icon className="mb-1 h-4 w-4 text-[#d4a843]" aria-hidden="true" />
      <p className="font-display text-xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function Bars({ items, label }: { items: { key: string; value: number; caption: string }[]; label: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="flex h-28 items-end gap-1.5" role="img" aria-label={label}>
      {items.map((i, idx) => (
        <div key={i.key} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[10px] tabular-nums text-muted-foreground">{i.value || ""}</span>
          <motion.div
            className="w-full rounded-t bg-[#d4a843]/70"
            initial={{ height: 0 }}
            animate={{ height: `${(i.value / max) * 72}px` }}
            transition={{ duration: 0.6, delay: idx * 0.04, ease: ease.out }}
          />
          <span className="text-[10px] text-muted-foreground">{i.caption}</span>
        </div>
      ))}
    </div>
  );
}

/** Taste DNA, numbers and badges for a profile tab. */
export function TasteDNA({ username, isOwner, wrappedYear }: { username: string; isOwner: boolean; wrappedYear: number }) {
  const { data, isLoading, error, refetch } = trpc.user.profileStats.useQuery({ username }, { staleTime: 5 * 60_000, retry: false });

  if (isLoading) return <div className="h-64 animate-pulse rounded-2xl bg-muted/30" aria-label="Loading taste DNA" />;
  if (error?.data?.code === "FORBIDDEN") {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
        <Lock className="h-8 w-8" aria-hidden="true" />
        <p>This user's watchlist is private.</p>
      </div>
    );
  }
  if (error || !data) {
    return (
      <p className="py-10 text-center text-sm text-muted-foreground">
        Couldn't load stats. <button type="button" className="text-[#d4a843] hover:underline" onClick={() => refetch()}>Retry</button>
      </p>
    );
  }

  const earned = data.badges.filter((b) => b.earned);
  const locked = data.badges.filter((b) => !b.earned).sort((a, b) => b.progress - a.progress);

  if (data.counts.watched === 0 && data.counts.favorites === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        {isOwner ? "Mark titles as watched and rate them to build your Taste DNA." : "No watched titles yet."}
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#d4a843]">Taste personality</p>
          <h2 className="font-display text-2xl font-bold">{data.personality}</h2>
        </div>
        <Link
          to={`/u/${username}/wrapped?year=${wrappedYear}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a843]/40 px-4 py-2 text-sm font-medium text-[#e8c866] transition-colors hover:bg-[#d4a843]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843]"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" /> {wrappedYear} Wrapped
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={Clapperboard} value={String(data.counts.watched)} label={`watched · ${data.counts.movies} movies, ${data.counts.shows} shows`} />
        <Stat icon={Clock} value={`${data.movieHours}h`} label="of movies" />
        <Stat icon={Star} value={data.averageRating != null ? `${data.averageRating}/5` : "—"} label={`average of ${data.counts.rated} ratings`} />
        <Stat icon={Award} value={String(earned.length)} label="badges earned" />
      </div>

      {data.genres.length > 0 && (
        <section aria-labelledby="dna-heading">
          <h3 id="dna-heading" className="mb-2 text-sm font-semibold">Genre DNA</h3>
          <div className="flex h-4 overflow-hidden rounded-full bg-muted/40" role="img" aria-label={data.genres.map((g) => `${g.name} ${g.share}%`).join(", ")}>
            {data.genres.map((g, i) => (
              <motion.div
                key={g.name}
                style={{ backgroundColor: GENRE_COLORS[i % GENRE_COLORS.length] }}
                initial={{ width: 0 }}
                animate={{ width: `${g.share}%` }}
                transition={{ duration: 0.8, delay: i * 0.05, ease: ease.out }}
              />
            ))}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            {data.genres.map((g, i) => (
              <li key={g.name} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: GENRE_COLORS[i % GENRE_COLORS.length] }} aria-hidden="true" />
                {g.name} <span className="tabular-nums">{g.share}%</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 sm:grid-cols-2">
        {data.decades.length > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">Decades</h3>
            <Bars
              label={data.decades.map((d) => `${d.decade}s: ${d.count}`).join(", ")}
              items={data.decades.map((d) => ({ key: String(d.decade), value: d.count, caption: `${String(d.decade).slice(2)}s` }))}
            />
          </section>
        )}
        {data.counts.rated > 0 && (
          <section>
            <h3 className="mb-2 text-sm font-semibold">How they rate</h3>
            <Bars
              label={data.ratingDistribution.map((n, i) => `${i + 1} stars: ${n}`).join(", ")}
              items={data.ratingDistribution.map((n, i) => ({ key: String(i), value: n, caption: `${i + 1}★` }))}
            />
          </section>
        )}
      </div>

      {(data.topDirectors.length > 0 || data.languages > 1) && (
        <p className="text-sm text-muted-foreground">
          {data.topDirectors.length > 0 && (
            <>Most watched directors: {data.topDirectors.map((d) => `${d.name} (${d.count})`).join(", ")}. </>
          )}
          {data.languages > 1 && <>Titles in {data.languages} languages.</>}
        </p>
      )}

      <section aria-labelledby="badges-heading">
        <h3 id="badges-heading" className="mb-3 text-sm font-semibold">Badges</h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[...earned, ...locked].map((b) => (
            <li
              key={b.id}
              className={`rounded-xl border p-3 ${b.earned ? "border-[#d4a843]/40 bg-[#d4a843]/10" : "border-border/50 bg-card opacity-70"}`}
            >
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Award className={`h-4 w-4 ${b.earned ? "text-[#d4a843]" : "text-muted-foreground"}`} aria-hidden="true" />
                {b.label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">{b.description}</p>
              {!b.earned && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/50" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(b.progress * 100)} aria-label={`${b.label} progress`}>
                  <div className="h-full rounded-full bg-[#d4a843]/70" style={{ width: `${Math.round(b.progress * 100)}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      {data.sampleSize < data.counts.watched && (
        <p className="text-xs text-muted-foreground">Genres, decades and hours are based on the {data.sampleSize} most recent watched titles.</p>
      )}
    </div>
  );
}
