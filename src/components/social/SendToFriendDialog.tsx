import { useState } from "react";
import { Link } from "react-router";
import { Check, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "../../providers/trpcClient";
import { useAuth } from "../../hooks/useAuth";
import { useDebounce } from "../../hooks/useDebounce";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";

const MAX_RECIPIENTS = 10;

interface SendToFriendDialogProps {
  tmdbId: number;
  mediaType: "movie" | "tv";
  titleName: string;
  /** Classes for the trigger button, so it matches the surrounding action row. */
  className?: string;
}

/** "Send to a friend": pick people who follow you and add an optional note. */
export function SendToFriendDialog({ tmdbId, mediaType, titleName, className = "" }: SendToFriendDialogProps) {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const debouncedQ = useDebounce(q, 250);
  const utils = trpc.useUtils();

  const recipients = trpc.suggestion.recipients.useQuery(
    { q: debouncedQ || undefined, tmdbId, mediaType },
    { enabled: open && isAuthenticated },
  );
  const send = trpc.suggestion.send.useMutation({
    onSuccess: (res) => {
      const parts = [res.sent > 0 && `Sent to ${res.sent} ${res.sent === 1 ? "person" : "people"}`];
      if (res.alreadyWatched.length) parts.push(`${res.alreadyWatched.length} already watched it`);
      toast.success(parts.filter(Boolean).join(" · ") || "Nothing to send");
      void utils.suggestion.recipients.invalidate();
      void utils.suggestion.sent.invalidate();
      setOpen(false);
      setSelected([]);
      setNote("");
      setQ("");
    },
    onError: (err) => toast.error(err.message),
  });

  const toggle = (id: number) =>
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_RECIPIENTS) {
        toast.error(`You can send to up to ${MAX_RECIPIENTS} people at once.`);
        return prev;
      }
      return [...prev, id];
    });

  const items = recipients.data?.items ?? [];

  return (
    <>
      <Button
        variant="outline"
        className={className}
        onClick={() => {
          if (!isAuthenticated) {
            toast.error("Sign in to send titles to friends");
            return;
          }
          setOpen(true);
        }}
      >
        <Send className="h-4 w-4 sm:mr-2" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Send to a friend</span>
      </Button>

      <Dialog open={open} onOpenChange={(v) => !send.isPending && setOpen(v)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send “{titleName}”</DialogTitle>
            <DialogDescription>Pick people who follow you. They'll see it in their inbox.</DialogDescription>
          </DialogHeader>

          <Input placeholder="Search your followers" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search your followers" />

          <div className="max-h-64 space-y-1 overflow-y-auto" role="group" aria-label="Followers">
            {recipients.isLoading && (
              <div className="flex justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading followers" />
              </div>
            )}
            {recipients.isError && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Couldn't load your followers.{" "}
                <button type="button" className="text-[#d4a843] hover:underline" onClick={() => recipients.refetch()}>
                  Retry
                </button>
              </p>
            )}
            {!recipients.isLoading && !recipients.isError && items.length === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                {debouncedQ ? "No followers match that search." : (
                  <>
                    Nobody follows you yet. <Link to="/users" className="text-[#d4a843] hover:underline">Find people</Link> to connect with.
                  </>
                )}
              </p>
            )}
            {items.map(({ user, alreadySent }) => {
              const checked = selected.includes(user.id);
              return (
                <button
                  key={user.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggle(user.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] ${checked ? "bg-[#d4a843]/10" : ""}`}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.image ?? user.avatar ?? undefined} alt="" className="object-cover" />
                    <AvatarFallback className="bg-[#d4a843]/20 text-xs text-[#d4a843]">{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{user.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {user.username ? `@${user.username}` : "No username yet"}
                      {alreadySent && " · already sent"}
                    </span>
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded border ${checked ? "border-[#d4a843] bg-[#d4a843] text-black" : "border-white/30"}`}
                    aria-hidden="true"
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1">
            <Textarea
              placeholder="Add a note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 280))}
              aria-label="Note"
              rows={2}
            />
            <p className="text-right text-xs text-muted-foreground">{note.length}/280</p>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={send.isPending}>
              Cancel
            </Button>
            <Button
              onClick={() => send.mutate({ tmdbId, mediaType, recipientIds: selected, note: note.trim() || undefined })}
              disabled={selected.length === 0 || send.isPending}
              className="bg-[#d4a843] text-black hover:bg-[#e8c866]"
            >
              {send.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="mr-2 h-4 w-4" aria-hidden="true" />}
              Send{selected.length > 0 ? ` to ${selected.length}` : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
