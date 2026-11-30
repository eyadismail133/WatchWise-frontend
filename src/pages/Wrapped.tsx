import { Link, useParams, useSearchParams } from "react-router";
import { profilePath } from "../lib/profile";
import { motion } from "motion/react";
import { CalendarDays, Clock, Flame, Loader2, Lock, Share2, Sparkles, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { usePageMeta } from "../hooks/usePageMeta";
import { trpc } from "../providers/trpcClient";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { TitleRefCard } from "../components/social/TitleRefCard";
import { MatchRing } from "../components/social/TasteMatchCard";
import { ease } from "../lib/motion";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const FIRST_YEAR = 2024;

function Card({ children, index, className = "" }: { children: React.ReactNode; index: number; className?: string }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, delay: Math.min(index, 3) * 0.05, ease: ease.out }}
      className={`rounded-3xl border border-border/50 bg-card p-6 ${className}`}
    >
      {children}
    </motion.section>
  );
}

function Kicker({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return (
    <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#d4a843]">
      <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {children}
    </p>
  );
}

export default function Wrapped() {
  const { username = "" } = useParams<{ username: string }>();
  const [params, setParams] = useSearchParams();
  const thisYear = new Date().getFullYear();
  const requested = Number(params.get("year"));
  const year = Number.isInteger(requested) && requested >= FIRST_YEAR && requested <= thisYear ? requested : thisYear;
  usePageMeta(`@${username}'s ${year} Wrapped`, `A year of movies and shows on WatchWise.`);

  const { data, isLoading, error, refetch } = trpc.user.wrapped.useQuery({ username, year }, { enabled: !!username, retry: false, staleTime: 5 * 60_000 });

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${data?.user.name ?? username}'s ${year} on WatchWise`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success("Link copied");
      }
    } catch {
      // Cancelled share sheet: nothing to do.
    }
  };

  const years = Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, i) => thisYear - i);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1" role="tablist" aria-label="Year">
          {years.map((y) => (
            <button
              key={y}
              type="button"
              role="tab"
              aria-selected={y === year}
              onClick={() => setParams({ year: String(y) }, { replace: true })}
              className={`rounded-full px-3 py-1 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] ${y === year ? "bg-[#d4a843] font-semibold text-black" : "text-muted-foreground hover:bg-white/5"}`}
            >
              {y}
            </button>
          ))}
        </div>
        {data && (
          <Button variant="outline" size="sm" onClick={share}>
            <Share2 className="mr-1.5 h-4 w-4" aria-hidden="true" /> Share
          </Button>
        )}
      </div>

      {isLoading && (
        <div className="flex flex-col items-center gap-3 py-24 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
          <p className="text-sm">Rewinding the year…</p>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center gap-3 py-24 text-center text-muted-foreground">
          {error.data?.code === "FORBIDDEN" && <Lock className="h-8 w-8" aria-hidden="true" />}
          <p>{error.data?.code === "NOT_FOUND" ? "User not found." : error.message}</p>
          {error.data?.code !== "FORBIDDEN" && error.data?.code !== "NOT_FOUND" && (
            <Button variant="outline" size="sm" onClick={() => refetch()}>Try again</Button>
          )}
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <Card index={0} className="border-[#d4a843]/30 bg-gradient-to-br from-[#d4a843]/20 via-card to-card text-center">
            <Avatar className="mx-auto mb-3 h-16 w-16">
              <AvatarImage src={data.user.image ?? data.user.avatar ?? undefined} alt={data.user.name} className="object-cover" />
              <AvatarFallback className="bg-[#d4a843]/20 text-xl font-bold text-[#d4a843]">{data.user.name.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#d4a843]">WatchWise Wrapped</p>
            <h1 className="mt-1 font-display text-4xl font-bold sm:text-5xl">{data.year}</h1>
            <p className="mt-2 text-muted-foreground">
              <Link to={profilePath(data.user)} className="font-semibold text-foreground hover:underline">{data.user.name}</Link>
              {data.watchedCount > 0 ? <> watched <strong className="text-foreground">{data.watchedCount}</strong> title{data.watchedCount === 1 ? "" : "s"} this year.</> : " hasn't marked anything watched this year yet."}
            </p>
          </Card>

          {data.watchedCount > 0 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Card index={1}>
                  <Kicker icon={Clock}>Screen time</Kicker>
                  <p className="font-display text-4xl font-bold tabular-nums">{data.movieHours}h</p>
                  <p className="text-sm text-muted-foreground">of movies</p>
                </Card>
                <Card index={2}>
                  <Kicker icon={Sparkles}>Personality</Kicker>
                  <p className="font-display text-2xl font-bold">{data.personality}</p>
                  {data.topGenres.length > 0 && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {data.topGenres.map((g) => `${g.name} ${g.share}%`).join(" · ")}
                    </p>
                  )}
                </Card>
              </div>

              {data.favoriteOfYear && (
                <Card index={3} className="flex items-center gap-5">
                  <div className="w-28 shrink-0">
                    <TitleRefCard tmdbId={data.favoriteOfYear.tmdbId} mediaType={data.favoriteOfYear.mediaType} />
                  </div>
                  <div>
                    <Kicker icon={Trophy}>Favorite of the year</Kicker>
                    <p className="text-sm text-muted-foreground">
                      {data.favoriteOfYear.rating ? `Rated ${data.favoriteOfYear.rating}/5.` : "A favorite."}
                    </p>
                  </div>
                </Card>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {data.mostActiveMonth && (
                  <Card index={4}>
                    <Kicker icon={CalendarDays}>Busiest month</Kicker>
                    <p className="font-display text-2xl font-bold">{MONTHS[data.mostActiveMonth.month - 1]}</p>
                    <p className="text-sm text-muted-foreground">{data.mostActiveMonth.count} watched</p>
                  </Card>
                )}
                {data.tasteTwin && (
                  <Card index={5} className="flex items-center gap-4">
                    <MatchRing percent={data.tasteTwin.percent} size={56} />
                    <div className="min-w-0">
                      <Kicker icon={Users}>Taste twin</Kicker>
                      <Link to={profilePath(data.tasteTwin.user)} className="block truncate font-semibold hover:underline">{data.tasteTwin.user.name}</Link>
                      <p className="text-xs text-muted-foreground">{data.tasteTwin.label}</p>
                    </div>
                  </Card>
                )}
              </div>

              {data.hotTake && (
                <Card index={6} className="flex items-center gap-5">
                  <div className="w-28 shrink-0">
                    <TitleRefCard tmdbId={data.hotTake.tmdbId} mediaType={data.hotTake.mediaType} />
                  </div>
                  <div>
                    <Kicker icon={Flame}>Hottest take</Kicker>
                    <p className="text-sm">
                      Rated it <strong>{data.hotTake.mine}/5</strong> while the crowd says <strong>{data.hotTake.crowd}/5</strong>.
                    </p>
                  </div>
                </Card>
              )}

              {data.firstWatch && data.lastWatch && (data.firstWatch.tmdbId !== data.lastWatch.tmdbId || data.firstWatch.mediaType !== data.lastWatch.mediaType) && (
                <Card index={7}>
                  <Kicker icon={CalendarDays}>First and latest</Kicker>
                  <div className="grid grid-cols-2 gap-4 sm:w-2/3">
                    <TitleRefCard tmdbId={data.firstWatch.tmdbId} mediaType={data.firstWatch.mediaType} subtitle="First of the year" />
                    <TitleRefCard tmdbId={data.lastWatch.tmdbId} mediaType={data.lastWatch.mediaType} subtitle="Most recent" />
                  </div>
                </Card>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
