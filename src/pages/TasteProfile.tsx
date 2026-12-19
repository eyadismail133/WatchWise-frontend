import { trpc } from "../providers/trpcClient";
import { usePageMeta } from "../hooks/usePageMeta";
import { useAuth } from "../hooks/useAuth";
import { Sparkles, Film, Heart, Star, TrendingUp, RefreshCw } from "lucide-react";
import { Button } from "../components/ui/button";
import { motion } from "motion/react";
import { SignedOutState } from "../components/SignedOutState";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const RADAR_DIMENSIONS = [
  { key: "narrative", label: "Narrative" },
  { key: "visual", label: "Visual" },
  { key: "emotional", label: "Emotional" },
  { key: "pacing", label: "Pacing" },
  { key: "era", label: "Era" },
  { key: "breadth", label: "Breadth" },
] as const;

function RadarChart({ data }: { data: Record<string, number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;

    ctx.scale(dpr, dpr);

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const maxRadius = Math.min(centerX, centerY) - 40;

    const angleStep = (Math.PI * 2) / RADAR_DIMENSIONS.length;

    let progress = 0;
    let animationFrameId: number | undefined;

    const animate = () => {
      progress = Math.min(progress + 0.02, 1);

      ctx.clearRect(0, 0, rect.width, rect.height);

      for (let i = 1; i <= 5; i++) {
        ctx.beginPath();

        const radius = (maxRadius / 5) * i;

        for (let j = 0; j <= RADAR_DIMENSIONS.length; j++) {
          const angle = j * angleStep - Math.PI / 2;

          const x = centerX + radius * Math.cos(angle);
          const y = centerY + radius * Math.sin(angle);

          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        ctx.strokeStyle = "rgba(255,255,255,0.05)";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      for (let i = 0; i < RADAR_DIMENSIONS.length; i++) {
        const angle = i * angleStep - Math.PI / 2;

        ctx.beginPath();

        ctx.moveTo(centerX, centerY);

        ctx.lineTo(
          centerX + maxRadius * Math.cos(angle),
          centerY + maxRadius * Math.sin(angle),
        );

        ctx.strokeStyle = "rgba(255,255,255,0.08)";
        ctx.stroke();

        const labelRadius = maxRadius + 22;

        const labelX = centerX + labelRadius * Math.cos(angle);
        const labelY = centerY + labelRadius * Math.sin(angle);

        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.font = "12px Inter";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        ctx.fillText(RADAR_DIMENSIONS[i].label, labelX, labelY);
      }

      ctx.beginPath();

      const values = RADAR_DIMENSIONS.map((d) => {
        const val = data[d.key] || 50;
        return val * progress;
      });

      for (let i = 0; i < RADAR_DIMENSIONS.length; i++) {
        const angle = i * angleStep - Math.PI / 2;

        const radius = (maxRadius * values[i]) / 100;

        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.closePath();

      ctx.fillStyle = "rgba(212,168,67,0.15)";
      ctx.fill();

      ctx.shadowColor = "#d4a843";
      ctx.shadowBlur = 18 * progress;

      ctx.strokeStyle = "#d4a843";
      ctx.lineWidth = 2.5;

      ctx.stroke();

      ctx.shadowBlur = 0;

      for (let i = 0; i < RADAR_DIMENSIONS.length; i++) {
        const angle = i * angleStep - Math.PI / 2;

        const radius = (maxRadius * values[i]) / 100;

        const x = centerX + radius * Math.cos(angle);
        const y = centerY + radius * Math.sin(angle);

        ctx.beginPath();

        ctx.arc(x, y, 4, 0, Math.PI * 2);

        ctx.fillStyle = "#d4a843";
        ctx.fill();
      }

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          animate();
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );

    observer.observe(canvas);

    return () => {
      observer.disconnect();
      if (animationFrameId !== undefined) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [data]);


  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
      style={{ minHeight: "300px" }}
    />
  );
}

export default function TasteProfile() {
  usePageMeta("Taste profile", "Your AI-generated WatchWise taste profile: favorite genres, moods and viewing personality.");
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const utils = trpc.useUtils();

  const [stars] = useState(() =>
    [...Array(20)].map(() => ({
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
      opacity: Math.random() * 0.5,
    })),
  );

  const profileQuery = trpc.movie.getAiTasteProfile.useQuery(undefined, {
    enabled: isAuthenticated,
    // A failed build is not retried from here: the server waits a few minutes
    // before it asks the AI again, so an instant retry would only be refused.
    retry: false,
  });
  const buildError = profileQuery.error
    ? profileQuery.error.data?.code === "TOO_MANY_REQUESTS"
      ? profileQuery.error.message
      : "Your taste profile couldn't be built just now. It will try again in about 10 minutes."
    : null;

  const regenerate = trpc.movie.regenerateTasteProfile.useMutation({
    onSuccess: () => {
      utils.movie.getAiTasteProfile.invalidate();
      toast.success("Taste profile regenerated!");
    },
    onError: (error) =>
      toast.error(
        error.data?.code === "TOO_MANY_REQUESTS"
          ? error.message
          : "Couldn't regenerate just now. Your current profile is kept.",
      ),
  });

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-[#d4a843] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <SignedOutState
        icon={Sparkles}
        title="Discover Your Taste"
        description="Sign in to unlock your cinematic identity — an AI portrait of what you love, from pacing to visual style."
        perks={["AI taste radar", "Your top genres & moods", "Sharper recommendations"]}
      />
    );
  }

  if (profileQuery.isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <div className="w-10 h-10 border-4 border-[#d4a843] border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground text-sm">
          AI is analyzing your taste…
        </p>
      </div>
    );
  }

  const profile = profileQuery.data ?? {
    narrative: 50,
    visual: 50,
    emotional: 50,
    pacing: 50,
    era: 50,
    breadth: 50,
    topGenres: [] as string[],
    topMoods: [] as string[],
    personality: "Cinema Wanderer",
    summary: "Start building your library to unlock your cinematic identity.",
  };

  const radarData = {
    narrative: profile.narrative,
    visual: profile.visual,
    emotional: profile.emotional,
    pacing: profile.pacing,
    era: profile.era,
    breadth: profile.breadth,
  };

  const stats = [
    {
      label: "Narrative Complexity",
      value: profile.narrative,
      icon: Film,
      color: "#d4a843",
    },

    {
      label: "Visual Style",
      value: profile.visual,
      icon: Sparkles,
      color: "#8a6fbf",
    },

    {
      label: "Emotional Depth",
      value: profile.emotional,
      icon: Heart,
      color: "#e86a5c",
    },

    {
      label: "Pacing Preference",
      value: profile.pacing,
      icon: TrendingUp,
      color: "#4ade80",
    },

    {
      label: "Era Preference",
      value: profile.era,
      icon: Star,
      color: "#60a5fa",
    },

    {
      label: "Genre Breadth",
      value: profile.breadth,
      icon: Film,
      color: "#f472b6",
    },
  ];

  return (
    <div className="min-h-screen px-6 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Sparkles className="w-6 h-6 text-[#d4a843]" />

            <h1 className="font-display text-3xl font-bold">
              Your Taste Profile
            </h1>
          </div>

          <p className="text-muted-foreground mb-5">
            A cinematic reflection of your personal viewing identity
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#d4a843]/10 border border-[#d4a843]/20 text-[#d4a843] text-sm font-medium">
              <Sparkles className="w-4 h-4" />
              {profile.personality}
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => regenerate.mutate()}
              disabled={regenerate.isPending}
              className="border-[#8a6fbf]/30 text-[#8a6fbf] hover:bg-[#8a6fbf]/10 text-xs"
            >
              {regenerate.isPending ? (
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="w-3 h-3 mr-1" />
              )}
              Regenerate
            </Button>
          </div>

          {buildError && (
            <p
              role="status"
              className="mt-4 mx-auto max-w-md rounded-xl border border-border/50 bg-card px-4 py-3 text-sm text-muted-foreground"
            >
              {buildError}
            </p>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-card border border-border/50 p-6 mb-8"
        >
          <div className="max-w-md mx-auto">
            <RadarChart data={radarData} />
          </div>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {stats.map((stat) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 rounded-xl bg-card border border-border/50"
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: `${stat.color}20`,
                  }}
                >
                  <stat.icon
                    className="w-4 h-4"
                    style={{ color: stat.color }}
                  />
                </div>

                <span className="text-sm text-muted-foreground">
                  {stat.label}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${stat.value}%` }}
                    transition={{
                      duration: 1,
                      ease: "easeOut",
                    }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: stat.color,
                    }}
                  />
                </div>

                <span className="text-sm font-bold">
                  {Math.round(stat.value)}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="p-5 rounded-xl bg-card border border-border/50">
            <h3 className="font-display text-lg font-bold mb-4">Top Genres</h3>

            <div className="space-y-3">
              {profile.topGenres.length > 0 ? (
                profile.topGenres.map((genre, i) => (
                  <div key={genre} className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground w-6">
                      {i + 1}.
                    </span>

                    <div className="flex-1 h-8 bg-muted rounded-lg flex items-center px-3">
                      <span className="text-sm font-medium">{genre}</span>
                    </div>

                    <div
                      className="h-8 rounded-lg flex items-center px-3"
                      style={{
                        width: `${100 - i * 15}%`,
                        backgroundColor: `rgba(212,168,67,${0.3 - i * 0.05})`,
                      }}
                    >
                      <span className="text-xs text-[#d4a843]">
                        {100 - i * 15}%
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Watch more titles to see your top genres.
                </p>
              )}
            </div>
          </div>

          <div className="p-5 rounded-xl bg-card border border-border/50">
            <h3 className="font-display text-lg font-bold mb-4">Top Moods</h3>

            {profile.topMoods.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {profile.topMoods.map((mood) => (
                  <span
                    key={mood}
                    className="px-3 py-2 rounded-lg bg-[#8a6fbf]/10 text-[#8a6fbf] text-sm capitalize border border-[#8a6fbf]/20"
                  >
                    {mood.replace(/-/g, " ")}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Rate and favorite titles to see your mood patterns.
              </p>
            )}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative p-8 rounded-2xl bg-gradient-to-br from-[#1a1a2e] to-[#12121a] border border-[#8a6fbf]/20 overflow-hidden"
        >
          <div className="absolute inset-0 opacity-30">
            {stars.map((star, i) => (
              <div
                key={i}
                className="absolute w-0.5 h-0.5 bg-white rounded-full"
                style={star}
              />
            ))}
          </div>
          <div className="relative z-10 text-center">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-[#8a6fbf]" />

              <span className="text-sm font-semibold text-[#8a6fbf] uppercase tracking-wider">
                AI Taste Analysis
              </span>

              <Sparkles className="w-5 h-5 text-[#8a6fbf]" />
            </div>

            <p className="font-display text-lg italic text-foreground/90 leading-relaxed max-w-2xl mx-auto">
              &ldquo;{profile.summary}&rdquo;
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
