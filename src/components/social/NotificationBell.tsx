import { useState } from "react";
import { Link } from "react-router";
import { Bell, Loader2 } from "lucide-react";
import { trpc } from "../../providers/trpcClient";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import { NotificationItem } from "./NotificationItem";

/** Bell with an unread badge; opening it shows the latest notifications and marks them read. */
export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const utils = trpc.useUtils();
  const unread = trpc.notification.unreadCount.useQuery(undefined, {
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  const list = trpc.notification.list.useQuery({ limit: 8 }, { enabled: open });
  const markRead = trpc.notification.markRead.useMutation({
    onSuccess: () => {
      void utils.notification.unreadCount.invalidate();
    },
  });

  const count = unread.data?.count ?? 0;
  const label = count > 0 ? `Notifications, ${count} unread` : "Notifications";

  // Closing after viewing marks everything read; unread rows keep their highlight while open.
  const close = () => {
    setOpen(false);
    if (count > 0 && !markRead.isPending) {
      markRead.mutate(undefined, { onSuccess: () => void utils.notification.list.invalidate() });
    }
  };

  return (
    <Popover open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843]"
        >
          <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#d4a843] px-1 text-[10px] font-bold text-black">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border/50 px-3 py-2.5">
          <h2 className="text-sm font-semibold">Notifications</h2>
          <Link to="/inbox" onClick={close} className="text-xs text-[#d4a843] hover:underline">
            See all
          </Link>
        </div>
        <div className="max-h-96 overflow-y-auto p-1">
          {list.isLoading && (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading notifications" />
            </div>
          )}
          {list.isError && (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Couldn't load notifications.{" "}
              <button type="button" className="text-[#d4a843] hover:underline" onClick={() => list.refetch()}>
                Retry
              </button>
            </p>
          )}
          {list.data && list.data.items.length === 0 && (
            <p className="py-6 text-center text-xs text-muted-foreground">No notifications yet. Follow people and send them titles!</p>
          )}
          {list.data?.items.map((n) => <NotificationItem key={n.id} n={n} onOpen={close} />)}
        </div>
      </PopoverContent>
    </Popover>
  );
}
