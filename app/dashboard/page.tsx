"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import {
  calculateDashboardStats,
  generateFoodSuggestions,
  generateHealthAlerts,
  generateInsights,
  getCycleLogs,
  getUpcomingPeriods,
  getWellnessLogs,
} from "@/lib/health";
import type {
  CycleLog,
  DashboardStats,
  FoodSuggestion,
  HealthAlert,
  Insight,
  InsightSummary,
  ReminderItem,
  WellnessLog,
} from "@/types/health";

type CalendarDay = {
  key: string;
  date: Date | null;
  dateString: string | null;
  dayNumber: number | null;
  isCurrentMonth: boolean;
  isToday: boolean;
  isPeriod: boolean;
  isPredicted: boolean;
  isFertile: boolean;
  isOvulation: boolean;
  label?: string;
};

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateString(dateString?: string | null) {
  if (!dateString) return null;
  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function formatPrettyDate(dateString?: string | null) {
  if (!dateString) return "Unknown";
  const date = parseDateString(dateString);
  if (!date || Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatShortDate(dateString?: string | null) {
  if (!dateString) return "Unknown";
  const date = parseDateString(dateString);
  if (!date || Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function formatPhaseName(phase?: string | null) {
  return phase || "Unknown";
}

function addDaysLocal(dateString: string, days: number) {
  const date = parseDateString(dateString);
  if (!date) return null;
  date.setDate(date.getDate() + days);
  return getLocalDateString(date);
}

function eachDateBetween(start?: string | null, end?: string | null) {
  if (!start || !end) return [];
  const startDate = parseDateString(start);
  const endDate = parseDateString(end);
  if (!startDate || !endDate || startDate > endDate) return [];

  const result: string[] = [];
  const current = new Date(startDate);

  while (current <= endDate) {
    result.push(getLocalDateString(current));
    current.setDate(current.getDate() + 1);
  }

  return result;
}

function getSeverityClasses(severity?: "low" | "medium" | "high") {
  if (severity === "high") {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (severity === "medium") {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  return "border-emerald-200 bg-emerald-50 text-emerald-700";
}

function getFlowTone(flow?: string) {
  if (flow === "Very Heavy") return "bg-rose-600";
  if (flow === "Heavy") return "bg-pink-500";
  if (flow === "Medium") return "bg-pink-400";
  if (flow === "Light") return "bg-pink-300";
  return "bg-slate-300";
}

const EMPTY_STATS: DashboardStats = {
  currentPhase: "Unknown",
  cycleDay: 0,
  nextPeriodText: "Unknown",
  nextPeriodDate: null,
  averageCycleLength: 0,
  cycleRegularity: "Insufficient data",
  latestWellnessScore: 0,
  predictedOvulationDate: null,
  fertileWindowStart: null,
  fertileWindowEnd: null,
  cycleLogsCount: 0,
  wellnessLogsCount: 0,
  consistencyScore: 0,
  averageSleepHours: 0,
};

export default function DashboardPage() {
  const router = useRouter();

  const [authResolved, setAuthResolved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uid, setUid] = useState<string | null>(null);
  const [pageError, setPageError] = useState("");

  const [cycleLogs, setCycleLogs] = useState<CycleLog[]>([]);
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLog[]>([]);
  const [summary, setSummary] = useState<InsightSummary | null>(null);
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [alerts, setAlerts] = useState<HealthAlert[]>([]);
  const [foodSuggestions, setFoodSuggestions] = useState<FoodSuggestion[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [upcomingPeriods, setUpcomingPeriods] = useState<
    { startDate: string; endDate: string; label: string }[]
  >([]);

  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthResolved(true);

      if (!user) {
        setUid(null);
        router.replace("/login");
        return;
      }

      setUid(user.uid);
    });

    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (!authResolved || !uid) return;

    const run = async () => {
      try {
        setLoading(true);
        setPageError("");

        const [cycleData, wellnessData, summarySnap, remindersSnap] = await Promise.all([
          getCycleLogs(uid, 12),
          getWellnessLogs(uid, 12),
          getDoc(doc(db, "users", uid, "insights", "summary")),
          getDocs(
            query(
              collection(db, "users", uid, "reminders"),
              orderBy("createdAt", "desc"),
              limit(5)
            )
          ),
        ]);

        const safeCycleData = Array.isArray(cycleData) ? cycleData : [];
        const safeWellnessData = Array.isArray(wellnessData) ? wellnessData : [];

        const summaryData = summarySnap.exists()
          ? (summarySnap.data() as InsightSummary)
          : null;

        const calculatedStats = calculateDashboardStats(
          safeCycleData,
          safeWellnessData
        ) || EMPTY_STATS;

        const generatedInsights = generateInsights(
          safeCycleData,
          safeWellnessData
        ) || [];

        const generatedAlerts = generateHealthAlerts(
          safeCycleData,
          safeWellnessData
        ) || [];

        const upcoming = getUpcomingPeriods(safeCycleData, 3) || [];

        const latestCycle = safeCycleData[0];
        const latestWellness = safeWellnessData[0];

        const foods =
          generateFoodSuggestions(
            calculatedStats.currentPhase || "Unknown",
            latestCycle,
            latestWellness
          ) || [];

        const reminderData: ReminderItem[] = remindersSnap.docs.map((docSnap) => {
          const data = docSnap.data() as Record<string, unknown>;
          return {
            id: docSnap.id,
            message: String(data.message || ""),
            type: data.type ? String(data.type) : "general",
            createdAt: data.createdAt ? String(data.createdAt) : "",
          };
        });

        setCycleLogs(safeCycleData);
        setWellnessLogs(safeWellnessData);
        setSummary(summaryData);
        setStats({ ...EMPTY_STATS, ...calculatedStats });
        setInsights(generatedInsights);
        setAlerts(generatedAlerts);
        setFoodSuggestions(foods);
        setUpcomingPeriods(upcoming);
        setReminders(reminderData);

        const anchorDate =
          calculatedStats.nextPeriodDate ||
          safeCycleData[0]?.startDate ||
          getLocalDateString();

        const anchor = parseDateString(anchorDate);
        if (anchor) {
          setCalendarMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
        }
      } catch (error) {
        console.error("Failed to load dashboard:", error);
        setPageError(
          "Dashboard data load nahi ho pa raha. Firestore query, createdAt field, ya health utility functions check karo."
        );
        setCycleLogs([]);
        setWellnessLogs([]);
        setSummary(null);
        setStats(EMPTY_STATS);
        setInsights([]);
        setAlerts([]);
        setFoodSuggestions([]);
        setUpcomingPeriods([]);
        setReminders([]);
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [authResolved, uid]);

  const periodDates = useMemo(() => {
    const set = new Set<string>();
    cycleLogs.forEach((log) => {
      if (!log.startDate) return;
      const dates = eachDateBetween(log.startDate, log.endDate || log.startDate);
      dates.forEach((date) => set.add(date));
    });
    return set;
  }, [cycleLogs]);

  const predictedPeriodDates = useMemo(() => {
    const set = new Set<string>();

    const firstPrediction =
      stats?.nextPeriodDate ||
      summary?.predictedPeriodStart ||
      summary?.nextPeriodDate ||
      null;

    if (firstPrediction) {
      set.add(firstPrediction);

      const predictedEnd =
        summary?.predictedPeriodEnd || addDaysLocal(firstPrediction, 4);

      eachDateBetween(firstPrediction, predictedEnd).forEach((date) => set.add(date));
    }

    upcomingPeriods.forEach((period) => {
      eachDateBetween(period.startDate, period.endDate).forEach((date) => set.add(date));
    });

    return set;
  }, [stats, summary, upcomingPeriods]);

  const fertileDates = useMemo(() => {
    const set = new Set<string>();
    if (stats?.fertileWindowStart && stats?.fertileWindowEnd) {
      eachDateBetween(stats.fertileWindowStart, stats.fertileWindowEnd).forEach((date) =>
        set.add(date)
      );
    }
    return set;
  }, [stats]);

  const ovulationDate = stats?.predictedOvulationDate || null;
  const todayString = getLocalDateString();

  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const firstWeekday = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - firstWeekday);

    const days: CalendarDay[] = [];

    for (let i = 0; i < 42; i++) {
      const current = new Date(gridStart);
      current.setDate(gridStart.getDate() + i);

      const dateString = getLocalDateString(current);
      const isCurrentMonth = current.getMonth() === month;
      const isToday = dateString === todayString;
      const isPeriod = periodDates.has(dateString);
      const isPredicted = predictedPeriodDates.has(dateString);
      const isFertile = fertileDates.has(dateString);
      const isOvulation = ovulationDate === dateString;

      let label = "";
      if (isOvulation) label = "Ovulation";
      else if (isPredicted) label = "Predicted period";
      else if (isPeriod) label = "Logged period";
      else if (isFertile) label = "Fertile window";
      else if (isToday) label = "Today";

      days.push({
        key: `${dateString}-${i}`,
        date: current,
        dateString,
        dayNumber: current.getDate(),
        isCurrentMonth,
        isToday,
        isPeriod,
        isPredicted,
        isFertile,
        isOvulation,
        label,
      });
    }

    return days;
  }, [calendarMonth, fertileDates, ovulationDate, periodDates, predictedPeriodDates, todayString]);

  const latestCycle = cycleLogs[0] || null;
  const latestWellness = wellnessLogs[0] || null;

  if (!authResolved || loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-white px-4 py-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 h-10 w-56 animate-pulse rounded-xl bg-white/70" />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-3xl border border-white/60 bg-white/70 shadow-sm"
              />
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-rose-50 via-pink-50 to-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {pageError ? (
          <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {pageError}
          </div>
        ) : null}

        <section className="mb-8 rounded-[28px] border border-white/70 bg-white/80 p-6 shadow-xl shadow-rose-100/40 backdrop-blur md:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <span className="inline-flex rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold tracking-wide text-rose-700">
                Menstrual Health Companion
              </span>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Your wellness dashboard
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
                Track cycles, symptoms, recovery, wellness habits, and predicted health patterns in one place.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                href="/log-cycle"
                className="inline-flex items-center justify-center rounded-2xl bg-rose-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-rose-200 transition hover:bg-rose-600"
              >
                Log cycle
              </Link>
              <Link
                href="/log-wellness"
                className="inline-flex items-center justify-center rounded-2xl border border-rose-200 bg-white px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                Log wellness
              </Link>
            </div>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Current phase"
              value={formatPhaseName(stats.currentPhase)}
              caption={stats.cycleDay ? `Cycle day ${stats.cycleDay}` : "Need more cycle data"}
              accent="rose"
            />
            <StatCard
              title="Next period"
              value={stats.nextPeriodText || "Unknown"}
              caption={formatPrettyDate(stats.nextPeriodDate)}
              accent="pink"
            />
            <StatCard
              title="Average cycle"
              value={`${stats.averageCycleLength || 0} days`}
              caption={stats.cycleRegularity || "Insufficient data"}
              accent="violet"
            />
            <StatCard
              title="Wellness score"
              value={`${stats.latestWellnessScore || 0}/100`}
              caption={
                latestWellness
                  ? `Latest log: ${formatPrettyDate(latestWellness.date)}`
                  : "No wellness logs yet"
              }
              accent="emerald"
            />
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <div className="space-y-6">
            <div className="rounded-[28px] border border-white/70 bg-white/85 p-5 shadow-lg shadow-rose-100/40 backdrop-blur sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Cycle calendar</h2>
                  <p className="text-sm text-slate-500">
                    Logged periods, predicted dates, fertile window, and ovulation estimate.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setCalendarMonth(
                        new Date(
                          calendarMonth.getFullYear(),
                          calendarMonth.getMonth() - 1,
                          1
                        )
                      )
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Prev
                  </button>
                  <div className="min-w-[120px] text-center text-sm font-semibold text-slate-700">
                    {calendarMonth.toLocaleDateString(undefined, {
                      month: "long",
                      year: "numeric",
                    })}
                  </div>
                  <button
                    onClick={() =>
                      setCalendarMonth(
                        new Date(
                          calendarMonth.getFullYear(),
                          calendarMonth.getMonth() + 1,
                          1
                        )
                      )
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    Next
                  </button>
                </div>
              </div>

              <div className="mb-4 grid grid-cols-7 gap-2">
                {WEEK_DAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-xs font-semibold uppercase tracking-wide text-slate-400"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {calendarDays.map((day) => {
                  const baseClasses =
                    "relative min-h-[72px] rounded-2xl border p-2 transition sm:min-h-[84px]";
                  const mutedClasses = day.isCurrentMonth
                    ? "border-slate-100 bg-slate-50/70"
                    : "border-transparent bg-slate-50/30 text-slate-300";

                  let highlightClasses = "";
                  if (day.isToday) {
                    highlightClasses =
                      "border-slate-900 bg-slate-900 text-white shadow-md shadow-slate-300/50";
                  } else if (day.isOvulation) {
                    highlightClasses =
                      "border-violet-200 bg-violet-100 text-violet-800 shadow-sm";
                  } else if (day.isPredicted) {
                    highlightClasses =
                      "border-rose-200 bg-rose-100 text-rose-700 shadow-sm";
                  } else if (day.isPeriod) {
                    highlightClasses =
                      "border-pink-200 bg-pink-100 text-pink-700 shadow-sm";
                  } else if (day.isFertile) {
                    highlightClasses =
                      "border-emerald-200 bg-emerald-100 text-emerald-700 shadow-sm";
                  }

                  return (
                    <div
                      key={day.key}
                      className={`${baseClasses} ${mutedClasses} ${highlightClasses}`}
                    >
                      <div className="flex items-start justify-between">
                        <span className="text-sm font-semibold">{day.dayNumber}</span>
                        <div className="flex gap-1">
                          {day.isPeriod && <span className="h-2 w-2 rounded-full bg-pink-500" />}
                          {day.isPredicted && <span className="h-2 w-2 rounded-full bg-rose-500" />}
                          {day.isFertile && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
                          {day.isOvulation && <span className="h-2 w-2 rounded-full bg-violet-500" />}
                        </div>
                      </div>

                      {day.label ? (
                        <p className="mt-2 text-[10px] font-medium leading-4 sm:text-[11px]">
                          {day.label}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap gap-2 text-xs">
                <LegendChip color="bg-slate-900" label="Today" />
                <LegendChip color="bg-pink-500" label="Logged period" />
                <LegendChip color="bg-rose-500" label="Predicted period" />
                <LegendChip color="bg-emerald-500" label="Fertile window" />
                <LegendChip color="bg-violet-500" label="Ovulation" />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
                <h2 className="text-xl font-bold text-slate-900">Predictions</h2>
                <div className="mt-4 space-y-4">
                  <InfoRow
                    label="Next predicted period"
                    value={formatPrettyDate(stats.nextPeriodDate)}
                  />
                  <InfoRow
                    label="Predicted ovulation"
                    value={formatPrettyDate(stats.predictedOvulationDate)}
                  />
                  <InfoRow
                    label="Fertile window"
                    value={
                      stats.fertileWindowStart && stats.fertileWindowEnd
                        ? `${formatShortDate(stats.fertileWindowStart)} - ${formatShortDate(
                            stats.fertileWindowEnd
                          )}`
                        : "Insufficient data"
                    }
                  />
                  <InfoRow
                    label="Cycle regularity"
                    value={stats.cycleRegularity || "Insufficient data"}
                  />
                </div>
              </section>

              <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
                <h2 className="text-xl font-bold text-slate-900">Latest wellness</h2>
                {latestWellness ? (
                  <div className="mt-4 space-y-4">
                    <InfoRow label="Mood" value={latestWellness.mood || "Unknown"} />
                    <InfoRow label="Energy" value={latestWellness.energyLevel || "Unknown"} />
                    <InfoRow label="Sleep" value={`${latestWellness.sleepHours || 0} hrs`} />
                    <InfoRow label="Water intake" value={`${latestWellness.waterGlasses || 0} glasses`} />
                    <InfoRow label="Stress level" value={`${latestWellness.stressLevel || 0}/10`} />
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">
                    No wellness logs yet. Add your first wellness entry to unlock personalized patterns.
                  </p>
                )}
              </section>
            </div>

            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">Upcoming periods</h2>
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {upcomingPeriods.length ? (
                  upcomingPeriods.map((period) => (
                    <div
                      key={period.label + period.startDate}
                      className="rounded-2xl border border-rose-100 bg-gradient-to-br from-rose-50 to-pink-50 p-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-rose-500">
                        {period.label}
                      </p>
                      <p className="mt-2 text-lg font-bold text-slate-900">
                        {formatPrettyDate(period.startDate)}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">
                        Through {formatShortDate(period.endDate)}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">
                    Add more cycle logs to improve future predictions.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">Personalized insights</h2>
              <div className="mt-5 grid gap-4">
                {insights.length ? (
                  insights.map((item) => (
                    <article
                      key={item.id}
                      className={`rounded-2xl border p-4 ${getSeverityClasses(item.severity)}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold">{item.title}</h3>
                          <p className="mt-1 text-sm leading-6">{item.description}</p>
                        </div>
                        <span className="rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                          {item.category}
                        </span>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No insights available yet.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">Health alerts</h2>
              <p className="mt-1 text-sm text-slate-500">
                These are supportive observations, not medical diagnosis.
              </p>

              <div className="mt-5 space-y-3">
                {alerts.length ? (
                  alerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`rounded-2xl border p-4 ${getSeverityClasses(alert.severity)}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-semibold">{alert.title}</h3>
                        <span className="rounded-full bg-white/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                          {alert.severity}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6">{alert.description}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                    No strong warning patterns found right now. Keep logging regularly for better monitoring.
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">What to eat</h2>
              <p className="mt-1 text-sm text-slate-500">
                Supportive food ideas based on current phase and recent logs.
              </p>

              <div className="mt-5 space-y-4">
                {foodSuggestions.length ? (
                  foodSuggestions.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-rose-100 bg-gradient-to-br from-white to-rose-50 p-4"
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide text-rose-500">
                        {item.phase}
                      </p>
                      <h3 className="mt-2 text-sm font-semibold text-slate-900">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{item.reason}</p>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-emerald-600">
                            Prefer
                          </p>
                          <ul className="mt-2 space-y-1 text-sm text-slate-700">
                            {item.eat.map((food) => (
                              <li key={food}>• {food}</li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-amber-600">
                            Reduce
                          </p>
                          <ul className="mt-2 space-y-1 text-sm text-slate-700">
                            {item.avoid.map((food) => (
                              <li key={food}>• {food}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </article>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">
                    Add more logs to unlock personalized food suggestions.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">Comfort tips</h2>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                <div className="rounded-2xl bg-rose-50 p-4">
                  Gentle stretching, walking, and heat support can feel helpful during painful period days.
                </div>
                <div className="rounded-2xl bg-pink-50 p-4">
                  Lower sleep and high stress can affect fatigue, mood, and recovery, so rest and hydration matter.
                </div>
                <div className="rounded-2xl bg-violet-50 p-4">
                  Keep symptom notes short but consistent so the app can detect real patterns over time.
                </div>
              </div>
            </section>

            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">Latest cycle log</h2>
              {latestCycle ? (
                <div className="mt-4 space-y-4">
                  <InfoRow label="Start date" value={formatPrettyDate(latestCycle.startDate)} />
                  <InfoRow label="End date" value={formatPrettyDate(latestCycle.endDate)} />
                  <InfoRow label="Flow" value={latestCycle.flow || "Unknown"} dotClass={getFlowTone(latestCycle.flow)} />
                  <InfoRow label="Pain level" value={latestCycle.painLevel || "Unknown"} />
                  <InfoRow
                    label="Symptoms"
                    value={
                      latestCycle.symptoms?.length
                        ? latestCycle.symptoms.join(", ")
                        : "No symptoms added"
                    }
                  />
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">
                  No cycle logs yet. Add a cycle entry to activate period predictions.
                </p>
              )}
            </section>

            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">Quick stats</h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <MiniStat label="Cycle logs" value={String(stats.cycleLogsCount || 0)} />
                <MiniStat label="Wellness logs" value={String(stats.wellnessLogsCount || 0)} />
                <MiniStat label="Consistency" value={`${stats.consistencyScore || 0}%`} />
                <MiniStat label="Avg sleep" value={`${stats.averageSleepHours || 0} hrs`} />
              </div>
            </section>

            <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
              <h2 className="text-xl font-bold text-slate-900">Reminders</h2>
              <div className="mt-4 space-y-3">
                {reminders.length ? (
                  reminders.map((reminder) => (
                    <div
                      key={reminder.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <p className="text-sm font-medium text-slate-800">{reminder.message}</p>
                      <p className="mt-1 text-xs uppercase tracking-wide text-slate-400">
                        {reminder.type || "general"}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">No reminders saved yet.</p>
                )}
              </div>
            </section>

            {summary ? (
              <section className="rounded-[28px] border border-white/70 bg-white/85 p-6 shadow-lg shadow-rose-100/40">
                <h2 className="text-xl font-bold text-slate-900">Summary snapshot</h2>
                <div className="mt-4 space-y-4">
                  <InfoRow
                    label="Backend next period"
                    value={formatPrettyDate(summary.nextPeriodDate)}
                  />
                  <InfoRow
                    label="Predicted period start"
                    value={formatPrettyDate(summary.predictedPeriodStart)}
                  />
                  <InfoRow
                    label="Days until next"
                    value={
                      summary.daysUntilNextPeriod !== null &&
                      summary.daysUntilNextPeriod !== undefined
                        ? `${summary.daysUntilNextPeriod} day(s)`
                        : "Unknown"
                    }
                  />
                </div>
              </section>
            ) : null}
          </aside>
        </section>
      </div>
    </main>
  );
}

function StatCard({
  title,
  value,
  caption,
  accent,
}: {
  title: string;
  value: string;
  caption: string;
  accent: "rose" | "pink" | "violet" | "emerald";
}) {
  const accentMap: Record<string, string> = {
    rose: "from-rose-100 to-rose-50 text-rose-700",
    pink: "from-pink-100 to-pink-50 text-pink-700",
    violet: "from-violet-100 to-violet-50 text-violet-700",
    emerald: "from-emerald-100 to-emerald-50 text-emerald-700",
  };

  return (
    <div className="rounded-3xl border border-white/70 bg-white p-5 shadow-sm">
      <div
        className={`inline-flex rounded-2xl bg-gradient-to-br px-3 py-1 text-xs font-semibold ${accentMap[accent]}`}
      >
        {title}
      </div>
      <h3 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </h3>
      <p className="mt-2 text-sm text-slate-500">{caption}</p>
    </div>
  );
}

function LegendChip({ color, label }: { color: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      {label}
    </div>
  );
}

function InfoRow({
  label,
  value,
  dotClass,
}: {
  label: string;
  value: string;
  dotClass?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3">
      <span className="text-sm font-medium text-slate-500">{label}</span>
      <span className="flex items-center gap-2 text-right text-sm font-semibold text-slate-800">
        {dotClass ? <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} /> : null}
        {value}
      </span>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-lg font-bold text-slate-900">{value}</p>
    </div>
  );
}