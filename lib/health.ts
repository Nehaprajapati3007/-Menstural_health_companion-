import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type {
  CycleLog,
  CyclePhase,
  DashboardStats,
  EnergyLevel,
  FlowLevel,
  FoodSuggestion,
  HealthAlert,
  Insight,
  Mood,
  PainLevel,
  WellnessLog,
} from "@/types/health";

function parseDate(dateString?: string | null): Date | null {
  if (!dateString) return null;

  const [year, month, day] = dateString.split("-").map(Number);
  if (!year || !month || !day) return null;

  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function addDays(dateString: string, days: number): string | null {
  const date = parseDate(dateString);
  if (!date) return null;

  date.setDate(date.getDate() + days);
  return formatDate(date);
}

function diffDays(start?: string | null, end?: string | null): number {
  const startDate = parseDate(start);
  const endDate = parseDate(end);

  if (!startDate || !endDate) return 0;

  const diff = endDate.getTime() - startDate.getTime();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

function average(values: number[]): number {
  if (!values.length) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizeFlow(value: unknown): FlowLevel {
  const flow = String(value || "");
  if (flow === "Light" || flow === "Medium" || flow === "Heavy" || flow === "Very Heavy") {
    return flow;
  }
  return "Medium";
}

function normalizePain(value: unknown): PainLevel {
  const pain = String(value || "");
  if (pain === "Mild" || pain === "Moderate" || pain === "High" || pain === "Severe") {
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

function getCycleLengths(cycleLogs: CycleLog[]): number[] {
  if (cycleLogs.length < 2) return [];

  const sortedLogs = [...cycleLogs]
    .filter((log) => Boolean(log.startDate))
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1));

  const lengths: number[] = [];

  for (let i = 0; i < sortedLogs.length - 1; i++) {
    const current = sortedLogs[i];
    const previous = sortedLogs[i + 1];

    const length = diffDays(previous.startDate, current.startDate);

    if (length >= 21 && length <= 40) {
      lengths.push(length);
    }
  }

  return lengths;
}

function getAveragePeriodLength(cycleLogs: CycleLog[]): number {
  const lengths = cycleLogs
    .map((log) => {
      if (!log.startDate) return 0;
      if (!log.endDate) return 1;
      return diffDays(log.startDate, log.endDate) + 1;
    })
    .filter((days) => days >= 1 && days <= 10);

  return average(lengths) || 5;
}

function getCurrentPhaseFromDate(
  lastPeriodStart?: string | null,
  averageCycleLength = 28,
  averagePeriodLength = 5
): CyclePhase {
  if (!lastPeriodStart) return "Unknown";

  const today = formatDate(new Date());
  const cycleDay = diffDays(lastPeriodStart, today) + 1;

  if (cycleDay <= 0) return "Unknown";

  const ovulationDay = averageCycleLength - 14;

  if (cycleDay <= averagePeriodLength) {
    return "Menstrual";
  }

  if (cycleDay < ovulationDay) {
    return "Follicular";
  }

  if (cycleDay === ovulationDay) {
    return "Ovulation";
  }

  if (cycleDay > ovulationDay && cycleDay <= averageCycleLength) {
    return "Luteal";
  }

  return "Unknown";
}

function calculateWellnessScore(input: {
  sleepHours: number;
  waterGlasses: number;
  stressLevel: number;
  exerciseMinutes: number;
  energyLevel: EnergyLevel;
}): number {
  let score = 50;

  if (input.sleepHours >= 8) score += 15;
  else if (input.sleepHours >= 7) score += 10;
  else if (input.sleepHours >= 6) score += 5;

  if (input.waterGlasses >= 8) score += 15;
  else if (input.waterGlasses >= 6) score += 10;
  else if (input.waterGlasses >= 4) score += 5;

  if (input.exerciseMinutes >= 30) score += 10;
  else if (input.exerciseMinutes >= 15) score += 6;

  if (input.stressLevel <= 3) score += 10;
  else if (input.stressLevel <= 5) score += 5;

  if (input.energyLevel === "High") score += 10;
  else if (input.energyLevel === "Medium") score += 5;

  return clamp(score, 0, 100);
}

function getDaysUntilText(dateString: string): string {
  const today = formatDate(new Date());
  const days = diffDays(today, dateString);

  if (days < 0) return "Passed";
  if (days === 0) return "Today";
  if (days === 1) return "In 1 day";

  return `In ${days} days`;
}

export async function getCycleLogs(uid: string, take = 12): Promise<CycleLog[]> {
  const logsQuery = query(
    collection(db, "users", uid, "cycleLogs"),
    orderBy("startDate", "desc"),
    limit(take)
  );

  const snapshot = await getDocs(logsQuery);

  return snapshot.docs.map((docSnapshot) => {
    const data = docSnapshot.data() as Record<string, unknown>;

    return {
      id: docSnapshot.id,
      startDate: String(data.startDate || ""),
      endDate: data.endDate ? String(data.endDate) : undefined,
      flow: normalizeFlow(data.flow),
      painLevel: normalizePain(data.painLevel),
      symptoms: Array.isArray(data.symptoms) ? data.symptoms.map((item) => String(item)) : [],
      notes: data.notes ? String(data.notes) : undefined,
      createdAt: data.createdAt ? String(data.createdAt) : undefined,
    };
  });
}

export async function getWellnessLogs(uid: string, take = 12): Promise<WellnessLog[]> {
  const logsQuery = query(
    collection(db, "users", uid, "wellnessLogs"),
    orderBy("date", "desc"),
    limit(take)
  );

  const snapshot = await getDocs(logsQuery);

  return snapshot.docs.map((docSnapshot) => {
    const data = docSnapshot.data() as Record<string, unknown>;

    const sleepHours = Number(data.sleepHours || 0);
    const waterGlasses = Number(data.waterGlasses || 0);
    const stressLevel = Number(data.stressLevel || 0);
    const exerciseMinutes = Number(data.exerciseMinutes || 0);
    const energyLevel = normalizeEnergy(data.energyLevel);

    const rawScore = data.wellnessScore;
    const wellnessScore =
      typeof rawScore === "number"
        ? rawScore
        : calculateWellnessScore({
            sleepHours,
            waterGlasses,
            stressLevel,
            exerciseMinutes,
            energyLevel,
          });

    return {
      id: docSnapshot.id,
      date: String(data.date || ""),
      mood: normalizeMood(data.mood),
      energyLevel,
      sleepHours,
      waterGlasses,
      stressLevel,
      exerciseMinutes,
      notes: data.notes ? String(data.notes) : undefined,
      wellnessScore,
      createdAt: data.createdAt ? String(data.createdAt) : undefined,
    };
  });
}

export function calculateDashboardStats(
  cycleLogs: CycleLog[],
  wellnessLogs: WellnessLog[]
): DashboardStats {
  const sortedCycleLogs = [...cycleLogs]
    .filter((log) => Boolean(log.startDate))
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1));

  const sortedWellnessLogs = [...wellnessLogs]
    .filter((log) => Boolean(log.date))
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  const latestCycle = sortedCycleLogs[0];
  const latestWellness = sortedWellnessLogs[0];

  const cycleLengths = getCycleLengths(sortedCycleLogs);
  const averageCycleLength = average(cycleLengths) || 28;
  const averagePeriodLength = getAveragePeriodLength(sortedCycleLogs);

  const lastPeriodStart = latestCycle?.startDate || null;

  const nextPeriodDate = lastPeriodStart
    ? addDays(lastPeriodStart, averageCycleLength)
    : null;

  const predictedOvulationDate = nextPeriodDate
    ? addDays(nextPeriodDate, -14)
    : null;

  const fertileWindowStart = predictedOvulationDate
    ? addDays(predictedOvulationDate, -5)
    : null;

  const fertileWindowEnd = predictedOvulationDate
    ? addDays(predictedOvulationDate, 1)
    : null;

  const cycleDay = lastPeriodStart
    ? diffDays(lastPeriodStart, formatDate(new Date())) + 1
    : null;

  let cycleRegularity: DashboardStats["cycleRegularity"] = "Insufficient data";

  if (cycleLengths.length >= 2) {
    const minLength = Math.min(...cycleLengths);
    const maxLength = Math.max(...cycleLengths);
    const variation = maxLength - minLength;

    cycleRegularity = variation <= 5 ? "Regular" : "Needs attention";
  }

  const latestWellnessScore = latestWellness
    ? typeof latestWellness.wellnessScore === "number"
      ? latestWellness.wellnessScore
      : calculateWellnessScore({
          sleepHours: Number(latestWellness.sleepHours || 0),
          waterGlasses: Number(latestWellness.waterGlasses || 0),
          stressLevel: Number(latestWellness.stressLevel || 0),
          exerciseMinutes: Number(latestWellness.exerciseMinutes || 0),
          energyLevel: normalizeEnergy(latestWellness.energyLevel),
        })
    : 0;

  const currentPhase = getCurrentPhaseFromDate(
    lastPeriodStart,
    averageCycleLength,
    averagePeriodLength
  );

  const nextPeriodText = nextPeriodDate ? getDaysUntilText(nextPeriodDate) : "Unknown";

  const averageSleepHours =
    sortedWellnessLogs.length > 0
      ? Number(
          (
            sortedWellnessLogs.reduce((sum, log) => sum + Number(log.sleepHours || 0), 0) /
            sortedWellnessLogs.length
          ).toFixed(1)
        )
      : 0;

  const consistencyScore = clamp(
    Math.round(
      (Math.min(sortedCycleLogs.length, 6) / 6) * 50 +
        (Math.min(sortedWellnessLogs.length, 10) / 10) * 50
    ),
    0,
    100
  );

  return {
    nextPeriodText,
    nextPeriodDate,
    averageCycleLength,
    averageSleepHours,
    latestWellnessScore,
    cycleLogsCount: sortedCycleLogs.length,
    wellnessLogsCount: sortedWellnessLogs.length,
    consistencyScore,
    currentPhase,
    cycleDay,
    predictedOvulationDate,
    fertileWindowStart,
    fertileWindowEnd,
    cycleRegularity,
    symptomScore: latestCycle?.symptoms?.length || 0,
  };
}

export function getUpcomingPeriods(
  cycleLogs: CycleLog[],
  count = 3
): Array<{
  startDate: string;
  endDate: string;
  label: string;
}> {
  const stats = calculateDashboardStats(cycleLogs, []);

  if (!stats.nextPeriodDate || !stats.averageCycleLength) {
    return [];
  }

  const periodLength = getAveragePeriodLength(cycleLogs);
  const periods: Array<{ startDate: string; endDate: string; label: string }> = [];

  for (let index = 0; index < count; index++) {
    const startDate = addDays(stats.nextPeriodDate, stats.averageCycleLength * index);
    if (!startDate) continue;

    const endDate = addDays(startDate, periodLength - 1);
    if (!endDate) continue;

    periods.push({
      startDate,
      endDate,
      label: index === 0 ? "Next cycle" : `Cycle +${index}`,
    });
  }

  return periods;
}

export function generateInsights(
  cycleLogs: CycleLog[],
  wellnessLogs: WellnessLog[]
): Insight[] {
  const stats = calculateDashboardStats(cycleLogs, wellnessLogs);
  const insights: Insight[] = [];

  if (stats.currentPhase && stats.currentPhase !== "Unknown") {
    insights.push({
      id: "phase-insight",
      title: `${stats.currentPhase} phase detected`,
      description: `Your current cycle phase appears to be ${stats.currentPhase.toLowerCase()} based on your latest cycle dates.`,
      severity: "low",
      category: "cycle",
    });
  }

  if (stats.averageSleepHours > 0 && stats.averageSleepHours < 7) {
    insights.push({
      id: "sleep-insight",
      title: "Sleep looks lower than ideal",
      description: "Your recent sleep average is on the lower side, which can affect mood, stress, and recovery.",
      severity: "medium",
      category: "wellness",
    });
  }

  const latestCycle = cycleLogs[0];

  if (latestCycle?.symptoms?.length) {
    insights.push({
      id: "symptom-insight",
      title: "Symptoms logged consistently",
      description: `Recent symptoms include ${latestCycle.symptoms.slice(0, 3).join(", ")}.`,
      severity: "low",
      category: "alert",
    });
  }

  return insights;
}

export function generateHealthAlerts(
  cycleLogs: CycleLog[],
  wellnessLogs: WellnessLog[]
): HealthAlert[] {
  const alerts: HealthAlert[] = [];

  const latestCycle = cycleLogs[0];
  const latestWellness = wellnessLogs[0];
  const cycleLengths = getCycleLengths(cycleLogs);

  if (cycleLengths.length >= 2) {
    const minLength = Math.min(...cycleLengths);
    const maxLength = Math.max(...cycleLengths);

    if (maxLength - minLength >= 9) {
      alerts.push({
        id: "irregular-cycle",
        title: "Cycle pattern looks irregular",
        description: "Your recorded cycle lengths vary more than usual, so predictions may be less accurate.",
        severity: "medium",
      });
    }
  }

  if (latestCycle?.flow === "Very Heavy") {
    alerts.push({
      id: "heavy-flow",
      title: "Very heavy flow logged",
      description: "You logged a very heavy period flow. Track this pattern and consider medical advice if it repeats.",
      severity: "high",
    });
  }

  if (latestWellness && latestWellness.stressLevel >= 8) {
    alerts.push({
      id: "high-stress",
      title: "Stress level is high",
      description: "Your latest wellness log shows high stress, which can affect energy, sleep, and cycle comfort.",
      severity: "medium",
    });
  }

  return alerts;
}

export function generateFoodSuggestions(
  phase: CyclePhase,
  latestCycle?: CycleLog,
  latestWellness?: WellnessLog
): FoodSuggestion[] {
  const suggestions: FoodSuggestion[] = [];

  if (phase === "Menstrual") {
    suggestions.push({
      id: "menstrual-food",
      phase: "Menstrual",
      title: "Iron and hydration support",
      reason: "During period days, iron-rich foods and fluids may help support energy and comfort.",
      eat: ["Spinach", "Dates", "Lentils", "Soups", "Warm water", "Citrus fruits"],
      avoid: ["Too much caffeine", "Very salty snacks", "Ultra-processed foods"],
    });
  }

  if (phase === "Follicular") {
    suggestions.push({
      id: "follicular-food",
      phase: "Follicular",
      title: "Fresh, balanced meals",
      reason: "This phase can pair well with lighter, nutrient-dense meals and good hydration.",
      eat: ["Eggs", "Yogurt", "Seasonal fruits", "Seeds", "Leafy greens", "Whole grains"],
      avoid: ["Sugary drinks", "Skipping meals", "Deep fried foods"],
    });
  }

  if (phase === "Ovulation") {
    suggestions.push({
      id: "ovulation-food",
      phase: "Ovulation",
      title: "Protein and fiber balance",
      reason: "Balanced meals may support steady energy around ovulation.",
      eat: ["Beans", "Paneer", "Chicken", "Salads", "Berries", "Nuts"],
      avoid: ["Heavy greasy meals", "Excess sweets"],
    });
  }

  if (phase === "Luteal") {
    suggestions.push({
      id: "luteal-food",
      phase: "Luteal",
      title: "Mood and craving support",
      reason: "In the luteal phase, balanced carbs, magnesium-rich foods, and hydration can feel supportive.",
      eat: ["Bananas", "Dark chocolate", "Oats", "Pumpkin seeds", "Curd", "Sweet potatoes"],
      avoid: ["Excess sugar", "Too much packaged junk food", "Energy drinks"],
    });
  }

  if (!suggestions.length) {
    suggestions.push({
      id: "general-food",
      phase: "Unknown",
      title: "Balanced daily support",
      reason: "More cycle history will improve personalized food guidance.",
      eat: ["Whole foods", "Protein", "Fruits", "Vegetables", "Water"],
      avoid: ["Highly processed food", "Too much caffeine"],
    });
  }

  if (latestWellness && latestWellness.waterGlasses < 5) {
    suggestions.push({
      id: "hydration-support",
      phase: phase,
      title: "Increase fluids",
      reason: "Your recent water intake looks low, so hydration support may help energy and recovery.",
      eat: ["Water", "Coconut water", "Fruit-infused water", "Soups"],
      avoid: ["Too many sugary sodas", "Excess caffeine"],
    });
  }

  if (latestCycle?.flow === "Very Heavy" || latestCycle?.flow === "Heavy") {
    suggestions.push({
      id: "heavy-flow-support",
      phase: phase,
      title: "Focus on iron-rich foods",
      reason: "Heavier flow days can make iron-rich foods more relevant.",
      eat: ["Spinach", "Beans", "Jaggery in moderation", "Raisins", "Lentils"],
      avoid: ["Skipping meals", "Only snack-based eating"],
    });
  }

  return suggestions;
}

export async function deleteCycleLog(uid: string, logId: string): Promise<void> {
  if (!uid || !logId) {
    throw new Error("uid and logId are required to delete a cycle log.");
  }

  await deleteDoc(doc(db, "users", uid, "cycleLogs", logId));
}

export async function deleteWellnessLog(uid: string, logId: string): Promise<void> {
  if (!uid || !logId) {
    throw new Error("uid and logId are required to delete a wellness log.");
  }

  await deleteDoc(doc(db, "users", uid, "wellnessLogs", logId));
}