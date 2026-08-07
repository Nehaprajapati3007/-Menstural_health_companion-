"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import {
  Activity,
  Brain,
  ChevronRight,
  Droplets,
  HeartPulse,
  Moon,
  Sparkles,
  TrendingUp,
  Waves,
} from "lucide-react";

import { auth, db } from "@/lib/firebase";
import { calculateDashboardStats, generateInsights } from "@/lib/health";

import type {
  CycleLog,
  DashboardStats,
  EnergyLevel,
  FlowLevel,
  Insight,
  Mood,
  PainLevel,
  WellnessLog,
} from "@/types/health";

function normalizeFlow(value: unknown): FlowLevel {
  const flow = String(value || "");
  if (
    flow === "Light" ||
    flow === "Medium" ||
    flow === "Heavy" ||
    flow === "Very Heavy"
  ) {
    return flow;
  }
  return "Medium";
}

function normalizePain(value: unknown): PainLevel {
  const pain = String(value || "");
  if (
    pain === "Mild" ||
    pain === "Moderate" ||
    pain === "High" ||
    pain === "Severe"
  ) {
    return pain;
  }
  return "Moderate";
}

function normalizeMood(value: unknown): Mood {
  const mood = String(value || "");
  if (
    mood === "Happy" ||
    mood === "Calm" ||
    mood === "Low" ||
    mood === "Anxious" ||
    mood === "Irritated" ||
    mood === "Tired"
  ) {
    return mood;
  }
  return "Calm";
}

function normalizeEnergy(value: unknown): EnergyLevel {
  const energy = String(value || "");
  if (energy === "Low" || energy === "Medium" || energy === "High") {
    return energy;
  }
  return "Medium";
}

function getInsightIcon(category: Insight["category"]) {
  if (category === "cycle") return Waves;
  if (category === "wellness") return Moon;
  return Sparkles;
}

function getSeverityColor(severity: Insight["severity"]) {
  if (severity === "high") {
    return {
      dot: "bg-rose-500",
      soft: "bg-rose-50 text-rose-700 border-rose-200",
      accent: "#f43f5e",
    };
  }
  if (severity === "medium") {
    return {
      dot: "bg-amber-500",
      soft: "bg-amber-50 text-amber-700 border-amber-200",
      accent: "#f59e0b",
    };
  }
  return {
    dot: "bg-emerald-500",
    soft: "bg-emerald-50 text-emerald-700 border-emerald-200",
    accent: "#10b981",
  };
}

function moodEmoji(mood: Mood) {
  if (mood === "Happy") return "😊";
  if (mood === "Calm") return "😌";
  if (mood === "Low") return "🙂";
  if (mood === "Anxious") return "😟";
  if (mood === "Irritated") return "😣";
  return "😴";
}

export default function InsightsPage() {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLog[]>([]);
  const [cycleLogs, setCycleLogs] = useState<CycleLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeInsightId, setActiveInsightId] = useState<string | null>(null);
  const [selectedMood, setSelectedMood] = useState<Mood | "All">("All");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user) {
          setError("User not authenticated.");
          setLoading(false);
          return;
        }

        const cycleQueryRef = query(
          collection(db, "users", user.uid, "cycleLogs"),
          orderBy("createdAt", "desc"),
          limit(20)
        );

        const wellnessQueryRef = query(
          collection(db, "users", user.uid, "wellnessLogs"),
          orderBy("createdAt", "desc"),
          limit(20)
        );

        const [cycleSnap, wellnessSnap] = await Promise.all([
          getDocs(cycleQueryRef),
          getDocs(wellnessQueryRef),
        ]);

        const parsedCycleLogs: CycleLog[] = cycleSnap.docs.map((docSnapshot) => {
          const data = docSnapshot.data() as Record<string, unknown>;

          return {
            id: docSnapshot.id,
            startDate: String(data.startDate || ""),
            endDate: data.endDate ? String(data.endDate) : undefined,
            flow: normalizeFlow(data.flow),
            painLevel: normalizePain(data.painLevel),
            symptoms: Array.isArray(data.symptoms)
              ? data.symptoms.map(String)
              : [],
            notes: data.notes ? String(data.notes) : undefined,
            createdAt: data.createdAt ? String(data.createdAt) : undefined,
          };
        });

        const parsedWellnessLogs: WellnessLog[] = wellnessSnap.docs.map(
          (docSnapshot) => {
            const data = docSnapshot.data() as Record<string, unknown>;

            return {
              id: docSnapshot.id,
              date: String(data.date || ""),
              mood: normalizeMood(data.mood),
              energyLevel: normalizeEnergy(data.energyLevel),
              sleepHours: Number(data.sleepHours || 0),
              waterGlasses: Number(data.waterGlasses || 0),
              stressLevel: Number(data.stressLevel || 0),
              exerciseMinutes: Number(data.exerciseMinutes || 0),
              notes: data.notes ? String(data.notes) : undefined,
              wellnessScore:
                typeof data.wellnessScore === "number"
                  ? data.wellnessScore
                  : undefined,
              createdAt: data.createdAt ? String(data.createdAt) : undefined,
            };
          }
        );

        const generatedInsights = generateInsights(
          parsedCycleLogs,
          parsedWellnessLogs
        );
        const dashboardStats = calculateDashboardStats(
          parsedCycleLogs,
          parsedWellnessLogs
        );

        const sortedInsights = [...generatedInsights].sort((a, b) => {
          const rank = { high: 3, medium: 2, low: 1 };
          return rank[b.severity] - rank[a.severity];
        });

        setCycleLogs(parsedCycleLogs);
        setWellnessLogs(parsedWellnessLogs);
        setInsights(sortedInsights);
        setStats(dashboardStats);
        setActiveInsightId(sortedInsights[0]?.id ?? null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load insights."
        );
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const activeInsight = useMemo(
    () => insights.find((item) => item.id === activeInsightId) ?? insights[0],
    [activeInsightId, insights]
  );

  const trendData = useMemo(() => {
    const logs = [...wellnessLogs].reverse().slice(-7);

    return logs.map((log, index) => ({
      label: log.date?.slice(5) || `Day ${index + 1}`,
      score:
        typeof log.wellnessScore === "number"
          ? log.wellnessScore
          : Math.max(
              10,
              Math.min(
                100,
                50 +
                  (log.sleepHours ?? 0) * 4 +
                  (log.waterGlasses ?? 0) * 1.5 +
                  (log.exerciseMinutes ?? 0) * 0.15 -
                  (log.stressLevel ?? 0) * 4
              )
            ),
      mood: log.mood,
    }));
  }, [wellnessLogs]);

  const trendPath = useMemo(() => {
    if (trendData.length === 0) return "";

    const width = 360;
    const height = 140;
    const max = 100;
    const min = 0;

    return trendData
      .map((point, index) => {
        const x =
          trendData.length === 1
            ? width / 2
            : (index / (trendData.length - 1)) * width;
        const y = height - ((point.score - min) / (max - min)) * height;
        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");
  }, [trendData]);

  const severityStats = useMemo(() => {
    const high = insights.filter((item) => item.severity === "high").length;
    const medium = insights.filter((item) => item.severity === "medium").length;
    const low = insights.filter((item) => item.severity === "low").length;
    const total = Math.max(high + medium + low, 1);

    const highPct = (high / total) * 100;
    const mediumPct = (medium / total) * 100;
    const lowPct = (low / total) * 100;

    return { high, medium, low, total, highPct, mediumPct, lowPct };
  }, [insights]);

  const moodStats = useMemo(() => {
    const logs =
      selectedMood === "All"
        ? wellnessLogs
        : wellnessLogs.filter((log) => log.mood === selectedMood);

    const total = logs.length;

    const avgSleep =
      total > 0
        ? (
            logs.reduce((sum, log) => sum + (Number(log.sleepHours) || 0), 0) /
            total
          ).toFixed(1)
        : "0.0";

    const avgStress =
      total > 0
        ? (
            logs.reduce((sum, log) => sum + (Number(log.stressLevel) || 0), 0) /
            total
          ).toFixed(1)
        : "0.0";

    const avgWater =
      total > 0
        ? (
            logs.reduce((sum, log) => sum + (Number(log.waterGlasses) || 0), 0) /
            total
          ).toFixed(1)
        : "0.0";

    const avgExercise =
      total > 0
        ? (
            logs.reduce(
              (sum, log) => sum + (Number(log.exerciseMinutes) || 0),
              0
            ) / total
          ).toFixed(0)
        : "0";

    return {
      total,
      avgSleep,
      avgStress,
      avgWater,
      avgExercise,
    };
  }, [selectedMood, wellnessLogs]);

  const moodOptions: Array<Mood | "All"> = [
    "All",
    "Happy",
    "Calm",
    "Low",
    "Anxious",
    "Irritated",
    "Tired",
  ];

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 md:px-6">
        <div className="mx-auto max-w-7xl animate-pulse space-y-4">
          <div className="h-32 rounded-[30px] bg-white" />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="h-28 rounded-[24px] bg-white" />
            <div className="h-28 rounded-[24px] bg-white" />
            <div className="h-28 rounded-[24px] bg-white" />
            <div className="h-28 rounded-[24px] bg-white" />
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="h-[560px] rounded-[28px] bg-white" />
            <div className="h-[560px] rounded-[28px] bg-white" />
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 md:px-6">
        <div className="mx-auto max-w-7xl rounded-[28px] border border-rose-100 bg-white p-6">
          <h1 className="text-2xl font-bold text-slate-900">Insights</h1>
          <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] px-4 py-6 md:px-6">
      <div className="mx-auto max-w-7xl space-y-4">
        <section className="relative overflow-hidden rounded-[34px] border border-slate-200/70 bg-[radial-gradient(circle_at_top_left,#ffffff_0%,#f7fbff_45%,#eef4ff_100%)] p-6 shadow-[0_18px_60px_rgba(15,23,42,0.06)] md:p-8">
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-cyan-100/60 blur-3xl" />
          <div className="absolute bottom-0 left-10 h-32 w-32 rounded-full bg-fuchsia-100/60 blur-3xl" />

          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/80 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-600 backdrop-blur">
                <Sparkles size={14} />
                Insights studio
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 md:text-5xl">
                Interactive insights that actually feel alive.
              </h1>

              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 md:text-base">
                Explore trend lines, mood signals, and pattern clusters from your recent wellness and cycle data.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricCard
                icon={<HeartPulse size={18} />}
                label="Wellness"
                value={`${stats?.latestWellnessScore ?? 0}`}
                hint="latest score"
              />
              <MetricCard
                icon={<Droplets size={18} />}
                label="Sleep"
                value={`${stats?.averageSleepHours ?? 0}h`}
                hint="avg hours"
              />
              <MetricCard
                icon={<Waves size={18} />}
                label="Cycle"
                value={`${stats?.averageCycleLength ?? 0}d`}
                hint="avg length"
              />
              <MetricCard
                icon={<Brain size={18} />}
                label="Insights"
                value={`${insights.length}`}
                hint="generated"
              />
            </div>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="rounded-[30px] border border-slate-200/70 bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.04)]">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                      Wellness trend
                    </p>
                    <h2 className="mt-2 text-xl font-bold text-slate-900">
                      Last 7 entries
                    </h2>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <TrendingUp size={14} />
                    Live pattern
                  </div>
                </div>

                <div className="mt-5 rounded-[24px] bg-[linear-gradient(180deg,#f8fbff_0%,#ffffff_100%)] p-4">
                  {trendData.length > 0 ? (
                    <>
                      <div className="w-full">
                        <svg
                          viewBox="0 0 360 180"
                          className="h-44 w-full"
                          role="img"
                          aria-label="Wellness score line chart for the last seven entries"
                        >
                          <defs>
                            <linearGradient
                              id="trendStroke"
                              x1="0%"
                              y1="0%"
                              x2="100%"
                              y2="0%"
                            >
                              <stop offset="0%" stopColor="#06b6d4" />
                              <stop offset="100%" stopColor="#8b5cf6" />
                            </linearGradient>
                          </defs>

                          {[0, 25, 50, 75, 100].map((tick) => {
                            const y = 140 - (tick / 100) * 140;
                            return (
                              <g key={tick}>
                                <line
                                  x1="0"
                                  y1={y}
                                  x2="360"
                                  y2={y}
                                  stroke="#e2e8f0"
                                  strokeDasharray="4 4"
                                />
                                <text
                                  x="0"
                                  y={y - 4}
                                  fontSize="10"
                                  fill="#64748b"
                                >
                                  {tick}
                                </text>
                              </g>
                            );
                          })}

                          <path
                            d={trendPath}
                            fill="none"
                            stroke="url(#trendStroke)"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />

                          {trendData.map((point, index) => {
                            const x =
                              trendData.length === 1
                                ? 180
                                : (index / (trendData.length - 1)) * 360;
                            const y = 140 - (point.score / 100) * 140;

                            return (
                              <g key={`${point.label}-${index}`}>
                                <circle
                                  cx={x}
                                  cy={y}
                                  r="5"
                                  fill="#ffffff"
                                  stroke="#0f172a"
                                  strokeWidth="2"
                                />
                                <text
                                  x={x}
                                  y="168"
                                  textAnchor="middle"
                                  fontSize="10"
                                  fill="#64748b"
                                >
                                  {point.label}
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>

                      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {trendData.slice(-4).map((point) => (
                          <div
                            key={point.label}
                            className="rounded-2xl border border-slate-200 bg-white px-3 py-2"
                          >
                            <p className="text-xs text-slate-500">{point.label}</p>
                            <p className="mt-1 text-sm font-bold text-slate-900">
                              {Math.round(point.score)}
                            </p>
                            <p className="text-xs text-slate-500">{point.mood}</p>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <EmptyMiniState text="No trend data available yet." />
                  )}
                </div>
              </div>

              <div className="rounded-[30px] border border-slate-200/70 bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.04)]">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  Severity mix
                </p>
                <h2 className="mt-2 text-xl font-bold text-slate-900">
                  Insight balance
                </h2>

                <div className="mt-5 flex flex-col items-center">
                  <div className="relative h-44 w-44">
                    <div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background: `conic-gradient(
                          #f43f5e 0% ${severityStats.highPct}%,
                          #f59e0b ${severityStats.highPct}% ${
                            severityStats.highPct + severityStats.mediumPct
                          }%,
                          #10b981 ${
                            severityStats.highPct + severityStats.mediumPct
                          }% 100%
                        )`,
                      }}
                    />
                    <div className="absolute inset-[18px] flex items-center justify-center rounded-full bg-white">
                      <div className="text-center">
                        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
                          Total
                        </p>
                        <p className="text-3xl font-bold text-slate-900">
                          {severityStats.total}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 w-full space-y-2">
                    <LegendRow
                      color="bg-rose-500"
                      label="High"
                      value={severityStats.high}
                    />
                    <LegendRow
                      color="bg-amber-500"
                      label="Medium"
                      value={severityStats.medium}
                    />
                    <LegendRow
                      color="bg-emerald-500"
                      label="Low"
                      value={severityStats.low}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[30px] border border-slate-200/70 bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.04)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Mood pulse
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    Explore wellness by mood
                  </h2>
                </div>

                <p className="text-sm text-slate-500">
                  Tap a mood chip to update the summary
                </p>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {moodOptions.map((mood) => {
                  const active = selectedMood === mood;

                  return (
                    <button
                      key={mood}
                      type="button"
                      onClick={() => setSelectedMood(mood)}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                        active
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                      aria-pressed={active}
                    >
                      <span className="mr-2">
                        {mood === "All" ? "✨" : moodEmoji(mood)}
                      </span>
                      {mood}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-5">
                <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Selected mood
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {selectedMood === "All" ? "All moods" : selectedMood}
                  </p>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Entries
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {moodStats.total}
                  </p>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Avg sleep
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {moodStats.avgSleep}h
                  </p>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Avg stress
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {moodStats.avgStress}
                  </p>
                </div>

                <div className="rounded-[22px] border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                    Avg exercise
                  </p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {moodStats.avgExercise}m
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {insights.slice(0, 4).length > 0 ? (
                  insights.slice(0, 4).map((insight) => {
                    const Icon = getInsightIcon(insight.category);
                    const tone = getSeverityColor(insight.severity);

                    return (
                      <button
                        key={insight.id}
                        type="button"
                        onClick={() => setActiveInsightId(insight.id)}
                        className="rounded-[24px] border border-slate-200 bg-slate-50 p-4 text-left transition hover:bg-white hover:shadow-sm"
                      >
                        <div className="flex items-start gap-3">
                          <div className="rounded-2xl bg-white p-3 text-slate-700 shadow-sm">
                            <Icon size={18} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className={`h-2.5 w-2.5 rounded-full ${tone.dot}`} />
                              <p className="truncate text-sm font-bold text-slate-900">
                                {insight.title}
                              </p>
                            </div>
                            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                              {insight.description}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="md:col-span-2">
                    <EmptyMiniState text="No insights available yet." />
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-[30px] border border-slate-200/70 bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Timeline rail
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    Recent activity snapshot
                  </h2>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                {wellnessLogs.slice(0, 5).length > 0 ? (
                  wellnessLogs.slice(0, 5).map((log, index) => (
                    <div key={log.id} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className="h-3 w-3 rounded-full bg-slate-900" />
                        {index !== 4 && <div className="mt-2 h-full w-px bg-slate-200" />}
                      </div>

                      <div className="flex-1 rounded-[20px] border border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-900">
                            {log.date || "Recent entry"}
                          </p>
                          <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600">
                            {log.mood}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                          <span>Sleep: {log.sleepHours}h</span>
                          <span>Water: {log.waterGlasses}</span>
                          <span>Stress: {log.stressLevel}</span>
                          <span>Exercise: {log.exerciseMinutes}m</span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyMiniState text="No recent wellness entries available." />
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-[30px] border border-slate-200/70 bg-[linear-gradient(180deg,#101827_0%,#172033_100%)] p-5 text-white shadow-[0_18px_50px_rgba(15,23,42,0.18)]">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/60">
                Spotlight insight
              </p>

              <h2 className="mt-3 text-2xl font-bold leading-tight">
                {activeInsight?.title ?? "No insight selected"}
              </h2>

              <p className="mt-3 text-sm leading-8 text-white/75">
                {activeInsight?.description ??
                  "Select an insight or interact with the charts to explore patterns."}
              </p>

              {activeInsight && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <Badge text={activeInsight.category} />
                  <Badge text={`${activeInsight.severity} priority`} />
                </div>
              )}
            </div>

            <div className="rounded-[30px] border border-slate-200/70 bg-white p-5 shadow-[0_12px_40px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Insight stack
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    Browse all insights
                  </h2>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {insights.length}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {insights.length > 0 ? (
                  insights.map((insight) => {
                    const Icon = getInsightIcon(insight.category);
                    const tone = getSeverityColor(insight.severity);
                    const active = activeInsight?.id === insight.id;

                    return (
                      <button
                        key={insight.id}
                        type="button"
                        onClick={() => setActiveInsightId(insight.id)}
                        className={`w-full rounded-[22px] border p-4 text-left transition ${
                          active
                            ? "border-slate-900 bg-slate-900 text-white"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`rounded-2xl p-3 ${
                              active ? "bg-white/10 text-white" : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            <Icon size={18} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-sm font-bold">
                                {insight.title}
                              </p>
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${tone.dot}`}
                              />
                            </div>

                            <p
                              className={`mt-2 line-clamp-2 text-sm leading-6 ${
                                active ? "text-white/75" : "text-slate-600"
                              }`}
                            >
                              {insight.description}
                            </p>

                            <div className="mt-3 flex items-center justify-between">
                              <span
                                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${
                                  active
                                    ? "border-white/20 bg-white/10 text-white"
                                    : tone.soft
                                }`}
                              >
                                {insight.severity}
                              </span>
                              <ChevronRight
                                size={16}
                                className={active ? "text-white/70" : "text-slate-400"}
                              />
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <EmptyMiniState text="No insights available yet." />
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <MiniMetric
                title="Next period"
                value={stats?.nextPeriodText ?? "—"}
                note="cycle estimate"
              />
              <MiniMetric
                title="Cycle entries"
                value={`${cycleLogs.length}`}
                note="tracked logs"
              />
              <MiniMetric
                title="Wellness entries"
                value={`${wellnessLogs.length}`}
                note="tracked logs"
              />
              <MiniMetric
                title="Mood filter"
                value={selectedMood}
                note="active view"
              />
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function MetricCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-[24px] border border-white/70 bg-white/75 px-4 py-3 backdrop-blur">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
        <span className="rounded-xl bg-slate-100 p-2 text-slate-700">{icon}</span>
        {label}
      </div>
      <div className="mt-3 text-2xl font-bold text-slate-900">{value}</div>
      <p className="text-xs text-slate-500">{hint}</p>
    </div>
  );
}

function Badge({ text }: { text: string }) {
  return (
    <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold capitalize text-white">
      {text}
    </span>
  );
}

function LegendRow({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2">
      <div className="flex items-center gap-2">
        <span className={`h-3 w-3 rounded-full ${color}`} />
        <span className="text-sm font-medium text-slate-700">{label}</span>
      </div>
      <span className="text-sm font-bold text-slate-900">{value}</span>
    </div>
  );
}

function MiniMetric({
  title,
  value,
  note,
}: {
  title: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-[24px] border border-slate-200/70 bg-white p-4 shadow-[0_10px_30px_rgba(15,23,42,0.04)]">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        {title}
      </p>
      <p className="mt-3 text-xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{note}</p>
    </div>
  );
}

function EmptyMiniState({ text }: { text: string }) {
  return (
    <div className="rounded-[24px] border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-500">
      {text}
    </div>
  );
}