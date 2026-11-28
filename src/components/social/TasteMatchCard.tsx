import { Link } from "react-router";
import { Lock, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { trpc } from "../../providers/trpcClient";
import { useAuth } from "../../hooks/useAuth";
import { ease } from "../../lib/motion";

interface TasteMatchCardProps {
  userId: number;
  name: string;
}

const TMDB_IMG = "https://image.tmdb.org/t/p/w185";

/** Ring that fills to the match percentage. */
export function MatchRing({ percent, size = 72 }: { percent: number | null; size?: number }) {
  const stroke = size >= 64 ? 6 : 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = percent ?? 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-white/10" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#d4a843"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - (c * value) / 100 }}
          transition={{ duration: 1.1, ease: ease.out }}
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center font-display font-bold text-[#e8c866] ${size >= 64 ? "text-lg" : "text-xs"}`}
      >
        {percent == null ? "—" : `${percent}%`}
      </span>
    </div>
  );
}

function TitleThumb({ tmdbId, mediaType }: { tmdbId: number; mediaType: "movie" | "tv" }) {
  const { data } = trpc.movie.details.useQuery({ id: tmdbId, mediaType }, { staleTime: 30 * 60_000 });
  const poster = data?.poster_path?.replace("/w500/", "/w185/") ?? null;
  return (
    <Link
      to={`/title/${mediaType}/${tmdbId}`}
      className="group block w-16 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] rounded-md"
      title={data?.title}
    >
      <div className="aspect-[2/3] overflow-hidden rounded-md bg-muted">
        {poster ? (
          <img src={poster.startsWith("http") ? poster : `${TMDB_IMG}${poster}`} alt={data?.title ?? ""} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
        ) : null}
      </div>
    </Link>
  );
}

/** Anghami-style "87% match" between me and the profile I'm looking at, with the titles behind it. */
export function TasteMatchCard({ userId, name }: TasteMatchCardProps) {
  const { isAuthenticated } = useAuth();
  const { data, isLoading, isError, refetch } = trpc.social.tasteMatch.useQuery(
    { userId },
    { enabled: isAuthenticated, staleTime: 5 * 60_000 },
  );
  const firstName = name.split(" ")[0] || name;

  if (!isAuthenticated) {
    return (
      <div className="mb-8 rounded-2xl border border-border/50 bg-card p-4 text-sm text-muted-foreground">
        <Link to="/login" className="text-[#d4a843] hover:underline">Sign in</Link> to see how your taste matches {firstName}'s.
      </div>
    );
  }

  if (isLoading) {
    return <div className="mb-8 h-28 animate-pulse rounded-2xl border border-border/50 bg-card" aria-label="Loading taste match" />;
  }

  if (isError || !data) {
    return (
      <div className="mb-8 rounded-2xl border border-border/50 bg-card p-4 text-sm text-muted-foreground">
        Couldn't load your taste match.{" "}
        <button type="button" onClick={() => refetch()} className="text-[#d4a843] hover:underline">Try again</button>
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      aria-labelledby="match-heading"
      className="mb-8 rounded-2xl border border-[#d4a843]/25 bg-gradient-to-br from-[#d4a843]/10 via-card to-card p-5"
    >
      <div className="flex items-center gap-4">
        <MatchRing percent={data.percent} />
        <div className="min-w-0">
          <h2 id="match-heading" className="flex items-center gap-1.5 font-display text-lg font-bold">
            <Sparkles className="h-4 w-4 text-[#d4a843]" aria-hidden="true" />
            {data.label}
          </h2>
          <p className="text-sm text-muted-foreground">
            {data.percent == null
              ? `Rate and save more titles to compare your taste with ${firstName}.`
              : `Your taste matches ${firstName}'s by ${data.percent}%` +
                (data.sharedTitleCount > 0 ? ` across ${data.sharedTitleCount} shared title${data.sharedTitleCount === 1 ? "" : "s"}.` : ".")}
            {data.confidence === "low" && data.percent != null && " Early estimate."}
          </p>
          {data.sharedGenres.length > 0 && (
            <p className="mt-1 text-xs text-muted-foreground">You both lean toward {data.sharedGenres.join(", ")}.</p>
          )}
        </div>
      </div>

      {data.titlesHidden && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          {firstName}'s watchlist is private, so only taste profiles are compared.
        </p>
      )}

      {data.sharedLoves.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">You both loved</h3>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {data.sharedLoves.map((t) => (
              <TitleThumb key={`${t.mediaType}-${t.tmdbId}`} tmdbId={t.tmdbId} mediaType={t.mediaType} />
            ))}
          </div>
        </div>
      )}

      {data.disagreements.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Where you disagree</h3>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {data.disagreements.map((t) => (
              <div key={`${t.mediaType}-${t.tmdbId}`} className="flex shrink-0 flex-col items-center gap-1">
                <TitleThumb tmdbId={t.tmdbId} mediaType={t.mediaType} />
                <span className="text-[10px] text-muted-foreground">
                  You {t.mine ?? "♥"} · {firstName} {t.theirs ?? "♥"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {data.bothWantToWatch.length > 0 && (
        <div className="mt-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">You could watch together</h3>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {data.bothWantToWatch.map((t) => (
              <TitleThumb key={`${t.mediaType}-${t.tmdbId}`} tmdbId={t.tmdbId} mediaType={t.mediaType} />
            ))}
          </div>
        </div>
      )}
    </motion.section>
  );
}
