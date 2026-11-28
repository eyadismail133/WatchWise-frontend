import { usePageMeta } from "../hooks/usePageMeta";
import { Link, useNavigate } from "react-router";
import { trpc } from "../providers/trpcClient";
import { ActivityItem } from "../components/ActivityItem";
import { PeopleLikeYou } from "../components/social/PeopleLikeYou";
import { Button } from "../components/ui/button";
import { useAuth } from "../hooks/useAuth";
import {
  Rss,
  Users,
  Compass,
  TrendingUp,
  ChevronDown,
} from "lucide-react";
import { motion } from "motion/react";
import { SignedOutState } from "../components/SignedOutState";

export default function Feed() {
  usePageMeta("Activity feed", "What the people you follow on WatchWise are watching, rating and loving.");
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
    trpc.activity.feed.useInfiniteQuery(
      { limit: 20 },
      { enabled: isAuthenticated, getNextPageParam: (last) => last.nextCursor }
    );

  if (!isAuthenticated) {
    return (
      <SignedOutState
        icon={Rss}
        title="Activity Feed"
        description="Sign in to see what movies and shows the people you follow are watching, rating, and loving."
        perks={["Follow friends", "See ratings as they happen", "Comment on titles"]}
      />
    );
  }

  const items = data?.pages.flatMap((page) => page.items) ?? [];
  const isEmpty = !isLoading && items.length === 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#d4a843]/10 flex items-center justify-center">
              <Rss className="w-5 h-5 text-[#d4a843]" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold leading-tight">Following Feed</h1>
              <p className="text-xs text-muted-foreground">Activity from people you follow</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/discover")}
            className="hidden sm:flex"
          >
            <Compass className="w-4 h-4 mr-1.5" />
            Discover
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
          {/* Main feed */}
          <div>
            <PeopleLikeYou layout="row" className="mb-4 lg:hidden" />
            {isLoading && (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="bg-card border border-border/50 rounded-xl p-4 animate-pulse">
                    <div className="flex gap-3">
                      <div className="w-9 h-9 rounded-full bg-muted shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-muted rounded w-2/3" />
                        <div className="h-3 bg-muted rounded w-1/3" />
                        <div className="h-10 bg-muted rounded w-20 mt-1" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {isEmpty && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-card border border-border/50 rounded-2xl p-10 text-center"
              >
                <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-muted-foreground" />
                </div>
                <h2 className="font-semibold text-lg mb-2">Nothing here yet</h2>
                <p className="text-muted-foreground text-sm mb-6 max-w-xs mx-auto">
                  Follow people to see their activity. When they watch, rate, or add titles — it shows up here.
                </p>
                <Button onClick={() => navigate("/discover")} variant="outline">
                  <Compass className="w-4 h-4 mr-1.5" />
                  Discover titles
                </Button>
              </motion.div>
            )}

            {items.length > 0 && (
              <div className="space-y-2">
                {items.map((item, i: number) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i % 20, 10) * 0.03 }}
                    className="bg-card border border-border/50 rounded-xl px-4 hover:border-border transition-colors"
                  >
                    <ActivityItem activity={item} />
                  </motion.div>
                ))}

                {hasNextPage && (
                  <div className="flex justify-center pt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void fetchNextPage()}
                      disabled={isFetchingNextPage}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <ChevronDown className="w-4 h-4 mr-1.5" />
                      {isFetchingNextPage ? "Loading…" : "Load more"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="hidden lg:block space-y-4">
            <PeopleLikeYou />

            {/* Quick links */}
            <div className="bg-card border border-border/50 rounded-xl p-4 space-y-2">
              <h2 className="font-semibold text-sm mb-3">Explore</h2>
              {[
                { label: "Discover titles", href: "/discover", icon: Compass },
                { label: "My Watchlist", href: "/watchlist", icon: Rss },
                { label: "Taste Profile", href: "/taste", icon: TrendingUp },
              ].map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className="flex items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground transition-colors py-1"
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
