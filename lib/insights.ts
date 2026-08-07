import type {
  CycleLog,
  DashboardStats,
  Insight,
  WellnessLog,
} from "@/types/health";

function diffInDays(a: string, b: string) {
  const start = new Date(a).getTime();
  const end = new Date(b).getTime();
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

function average(values: number[]) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function calculateDashboardStats(
  cycleLogs: CycleLog[],
  wellnessLogs: WellnessLog[]
): DashboardStats {
  const sortedCycles = [...cycleLogs].sort(
    (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
  );

  const cycleLengths: number[] = [];
  for (let i = 0; i < sortedCycles.length - 1; i++) {
    const current = sortedCycles[i];
    const next = sortedCycles[i + 1];
    const length = Math.abs(diffInDays(next.startDate, current.startDate));
    if (length > 0 && length < 90) cycleLengths.push(length);
  }

  const averageCycleLength = Math.round(average(cycleLengths)) || 28;

  let nextPeriodText = "Not enough data";
  if (sortedCycles.length > 0) {
    const latestStart = new Date(sortedCycles[0].startDate);
    const predicted = new Date(latestStart);
    predicted.setDate(predicted.getDate() + averageCycleLength);

    const today = new Date();
    const diff = Math.ceil(
      (predicted.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diff > 0) nextPeriodText = `In ${diff} Days`;
    else if (diff === 0) nextPeriodText = "Expected Today";
    else nextPeriodText = `${Math.abs(diff)} Days Late`;
  }

  const averageSleepHours = Number(
    average(wellnessLogs.map((log) => log.sleepHours)).toFixed(1)
  );

  const latestWellnessScore = wellnessLogs[0]?.wellnessScore ?? 0;

  const totalLogs = cycleLogs.length + wellnessLogs.length;
  const consistencyScore = Math.min(100, totalLogs * 8);

  return {
    nextPeriodText,
    averageCycleLength,
    averageSleepHours,
    latestWellnessScore,
    cycleLogsCount: cycleLogs.length,
    wellnessLogsCount: wellnessLogs.length,
    consistencyScore,
  };
}

export function generateInsights(
  cycleLogs: CycleLog[],
  wellnessLogs: WellnessLog[]
): Insight[] {
  const insights: Insight[] = [];

  if (cycleLogs.length >= 2) {
    insights.push({
      id: "cycle-regularity",
      title: "Cycle pattern",
      description:
        "Recent cycle entries suggest a usable rhythm for future period estimates.",
      severity: "low",
      category: "cycle",
    });
  }

  const crampsCount = cycleLogs.filter((log) =>
    (log.symptoms ?? []).some((symptom) =>
      symptom.toLowerCase().includes("cramp")
    )
  ).length;

  if (crampsCount >= 2) {
    insights.push({
      id: "cramps-pattern",
      title: "Repeated cramp pattern",
      description:
        "Cramps appear in multiple cycle logs, which may help predict discomfort windows.",
      severity: "medium",
      category: "cycle",
    });
  }

  const lowSleepLogs = wellnessLogs.filter((log) => log.sleepHours < 7);
  const lowEnergyLogs = wellnessLogs.filter((log) => log.energyLevel === "Low");

  if (lowSleepLogs.length >= 2 && lowEnergyLogs.length >= 2) {
    insights.push({
      id: "sleep-energy",
      title: "Sleep affects energy",
      description:
        "Lower sleep entries often appear alongside lower energy, suggesting recovery may be a useful focus area.",
      severity: "medium",
      category: "wellness",
    });
  }

  const lowHydration = wellnessLogs.filter((log) => log.waterGlasses < 6).length;
  if (lowHydration >= 3) {
    insights.push({
      id: "hydration-consistency",
      title: "Hydration consistency reminder",
      description:
        "Hydration logs are often below the target range, which may reduce wellness stability over time.",
      severity: "low",
      category: "wellness",
    });
  }

  if (!insights.length) {
    insights.push({
      id: "start-logging",
      title: "More data builds better insights",
      description:
        "Continue logging cycle and wellness details regularly to unlock stronger personalized observations.",
      severity: "low",
      category: "prediction",
    });
  }

  return insights;
}