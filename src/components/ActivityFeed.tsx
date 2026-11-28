import { trpc } from "../providers/trpcClient";
import { ActivityItem, type ActivityItemProps } from "./ActivityItem";
import { Button } from "./ui/button";
import { Loader2 } from "lucide-react";

interface ActivityFeedProps {
  /** If provided, loads a specific user's activity. Otherwise loads the following feed. */
  username?: string;
}

export function ActivityFeed({ username }: ActivityFeedProps) {
  const userActivityQuery = trpc.activity.userActivity.useInfiniteQuery(
    { username: username ?? "", limit: 20 },
    { enabled: !!username, getNextPageParam: (last) => last.nextCursor }
  );
  const feedQuery = trpc.activity.feed.useInfiniteQuery(
    { limit: 20 },
    { enabled: !username, getNextPageParam: (last) => last.nextCursor }
  );

  const query = username ? userActivityQuery : feedQuery;
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

  if (query.isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No activity yet.</p>
        {!username && <p className="text-sm mt-1">Follow some users to see their activity here.</p>}
      </div>
    );
  }

  return (
    <div>
      <div className="divide-y divide-border/50">
        {items.map((item: ActivityItemProps["activity"]) => (
          <ActivityItem key={item.id} activity={item} />
        ))}
      </div>

      {query.hasNextPage && (
        <div className="pt-4 flex justify-center">
          <Button variant="outline" size="sm" onClick={() => void query.fetchNextPage()} disabled={query.isFetchingNextPage}>
            {query.isFetchingNextPage ? "Loading…" : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}
