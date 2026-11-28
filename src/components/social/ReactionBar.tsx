import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { toast } from "sonner";
import { trpc } from "../../providers/trpcClient";
import { useAuth } from "../../hooks/useAuth";
import { REACTIONS, applyReaction, type ReactionSummary, type ReactionType } from "../../lib/reactions";

export function ReactionBar({ activityId, initial }: { activityId: number; initial?: ReactionSummary }) {
  const { isAuthenticated } = useAuth();
  const [summary, setSummary] = useState<ReactionSummary>(initial ?? { counts: {}, mine: null });
  const react = trpc.activity.react.useMutation();

  const choose = (type: ReactionType) => {
    if (!isAuthenticated) {
      toast.error("Sign in to react");
      return;
    }
    if (react.isPending) return;
    const before = summary;
    const next = summary.mine === type ? null : type;
    setSummary(applyReaction(summary, next));
    react.mutate(
      { activityId, type: next },
      {
        onSuccess: (res) => setSummary({ counts: res.counts, mine: res.mine }),
        onError: (err) => {
          setSummary(before);
          toast.error(err.message);
        },
      },
    );
  };

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1" role="group" aria-label="Reactions">
      {REACTIONS.map(({ type, emoji, label }) => {
        const count = summary.counts[type] ?? 0;
        const mine = summary.mine === type;
        return (
          <motion.button
            key={type}
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={() => choose(type)}
            aria-pressed={mine}
            aria-label={`${label}${count ? `, ${count}` : ""}`}
            className={`inline-flex h-7 items-center gap-1 rounded-full border px-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a843] ${
              mine ? "border-[#d4a843]/60 bg-[#d4a843]/15 text-[#e8c866]" : count ? "border-white/10 bg-white/5 text-muted-foreground" : "border-transparent text-muted-foreground opacity-60 hover:opacity-100"
            }`}
          >
            <span aria-hidden="true">{emoji}</span>
            <AnimatePresence initial={false} mode="popLayout">
              {count > 0 && (
                <motion.span key={count} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 6, opacity: 0 }} className="tabular-nums">
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
