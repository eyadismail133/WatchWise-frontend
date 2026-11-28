import { trpc } from "../../providers/trpcClient";
import { MovieCard } from "../MovieCard";

interface TitleRefCardProps {
  tmdbId: number;
  mediaType: "movie" | "tv";
  index?: number;
  subtitle?: string | null;
}

/** A MovieCard for a bare TMDB reference; details come from the shared, cached `movie.details` query. */
export function TitleRefCard({ tmdbId, mediaType, index = 0, subtitle }: TitleRefCardProps) {
  const { data, isError } = trpc.movie.details.useQuery({ id: tmdbId, mediaType }, { staleTime: 30 * 60_000 });
  if (isError) return null;
  if (!data) return <div className="aspect-[2/3] animate-pulse rounded-xl bg-muted" aria-hidden="true" />;
  return <MovieCard title={data} index={index} subtitle={subtitle} />;
}
