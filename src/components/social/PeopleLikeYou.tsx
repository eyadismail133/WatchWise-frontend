import { Link } from "react-router";
import { profilePath } from "../../lib/profile";
import { Sparkles } from "lucide-react";
import { trpc } from "../../providers/trpcClient";
import { useAuth } from "../../hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { FollowButton } from "../FollowButton";
import { MatchRing } from "./TasteMatchCard";

interface PeopleLikeYouProps {
  /** "list" for a sidebar, "row" for a horizontally scrolling strip on narrow screens. */
  layout?: "list" | "row";
  /** Show a "Find people" link to the full people search. */
  showFindLink?: boolean;
  limit?: number;
  className?: string;
}

/** Users ranked by taste match whom I don't follow yet. */
export function PeopleLikeYou({ layout = "list", limit = 5, className = "", showFindLink = true }: PeopleLikeYouProps) {
  const { isAuthenticated } = useAuth();
  const { data, isLoading, isError, refetch } = trpc.social.suggestedUsers.useQuery(
    { limit },
    { enabled: isAuthenticated, staleTime: 5 * 60_000 },
  );
  if (!isAuthenticated) return null;
  const items = data?.items ?? [];
  const anyScored = items.some((i) => i.percent != null);

  const header = (
    <div className="flex items-center gap-2 border-b border-border/50 px-4 py-3">
      <Sparkles className="h-4 w-4 text-[#d4a843]" aria-hidden="true" />
      <h2 className="text-sm font-semibold">{anyScored || isLoading ? "People like you" : "People to follow"}</h2>
      {showFindLink && (
        <Link to="/users" className="ml-auto text-xs text-[#d4a843] hover:underline">
          Find people →
        </Link>
      )}
    </div>
  );

  let body;
  if (isLoading) {
    body = <div className="h-24 animate-pulse bg-muted/20" aria-label="Loading suggestions" />;
  } else if (isError) {
    body = (
      <p className="px-4 py-4 text-center text-xs text-muted-foreground">
        Couldn't load suggestions.{" "}
        <button type="button" onClick={() => refetch()} className="text-[#d4a843] hover:underline">Retry</button>
      </p>
    );
  } else if (items.length === 0) {
    body = <p className="px-4 py-4 text-center text-xs text-muted-foreground">Save and rate a few titles and we'll find people with your taste.</p>;
  } else if (layout === "row") {
    body = (
      <div className="flex gap-3 overflow-x-auto px-4 py-3">
        {items.map(({ user, percent, label }) => (
          <div key={user.id} className="flex w-32 shrink-0 flex-col items-center gap-1.5 rounded-xl border border-border/40 p-3 text-center">
            <Link to={profilePath(user)} className="flex flex-col items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] rounded-md">
              <Avatar className="h-12 w-12">
                <AvatarImage src={user.image ?? user.avatar ?? undefined} alt="" className="object-cover" />
                <AvatarFallback className="bg-[#d4a843]/20 font-bold text-[#d4a843]">{user.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="w-full truncate text-xs font-medium">{user.name}</span>
            </Link>
            <span className="text-[11px] font-semibold text-[#e8c866]">{percent != null ? `${percent}% match` : label}</span>
            <FollowButton userId={user.id} />
          </div>
        ))}
      </div>
    );
  } else {
    body = (
      <ul className="divide-y divide-border/30">
        {items.map(({ user, percent, label }) => (
          <li key={user.id} className="flex items-center gap-2.5 px-4 py-2.5 transition-colors hover:bg-muted/30">
            <Link to={profilePath(user)} className="flex min-w-0 flex-1 items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] rounded-md">
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarImage src={user.image ?? user.avatar ?? undefined} alt="" className="object-cover" />
                <AvatarFallback className="bg-[#d4a843]/20 text-xs font-bold text-[#d4a843]">{user.name.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{user.name}</span>
                <span className="block truncate text-xs text-muted-foreground">{percent != null ? label : user.username ? `@${user.username}` : "No username yet"}</span>
              </span>
            </Link>
            {percent != null && <MatchRing percent={percent} size={36} />}
            <FollowButton userId={user.id} className="shrink-0" />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className={`overflow-hidden rounded-xl border border-border/50 bg-card ${className}`}>
      {header}
      {body}
    </section>
  );
}
