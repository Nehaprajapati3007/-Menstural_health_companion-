export type Mood =
  | "Happy"
  | "Calm"
  | "Low"
  | "Anxious"
  | "Irritated"
  | "Tired";

export type EnergyLevel = "Low" | "Medium" | "High";
export type FlowLevel = "Light" | "Medium" | "Heavy" | "Very Heavy";
export type PainLevel = "Mild" | "Moderate" | "High" | "Severe";

export type CyclePhase =
  | "Menstrual"
  | "Follicular"
  | "Ovulation"
  | "Luteal"
  | "Unknown";

export type InsightSeverity = "low" | "medium" | "high";

export type InsightCategory =
  | "cycle"
  | "wellness"
  | "prediction"
  | "nutrition"
  | "alert";

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  age?: number | null;
  cycleLength?: number | null;
  createdAt?: string;
  createdAtServer?: unknown;
}

export interface CycleLog {
  id?: string;
  startDate: string;
  endDate?: string;
  flow: FlowLevel;
  painLevel: PainLevel;
  symptoms?: string[];
  notes?: string;
  createdAt?: string;
}

export interface WellnessLog {
  id?: string;
  date: string;
  mood: Mood;
  energyLevel: EnergyLevel;
  sleepHours: number;
  waterGlasses: number;
  stressLevel: number;
  exerciseMinutes?: number;
  notes?: string;
  wellnessScore?: number;
  createdAt?: string;
}

export interface Insight {
  id: string;
  title: string;
  description: string;
  severity: InsightSeverity;
  category: InsightCategory;
}

export interface ReminderItem {
  id: string;
  message: string;
  type?: string;
  createdAt?: string;
}

export interface DashboardStats {
  nextPeriodText: string;
  nextPeriodDate?: string | null;
  averageCycleLength: number;
  averageSleepHours: number;
  latestWellnessScore: number;
  cycleLogsCount: number;
  wellnessLogsCount: number;
  consistencyScore: number;
  currentPhase?: CyclePhase;
  cycleDay?: number | null;
  predictedOvulationDate?: string | null;
  fertileWindowStart?: string | null;
  fertileWindowEnd?: string | null;
  cycleRegularity?: "Regular" | "Needs attention" | "Insufficient data";
  symptomScore?: number;
}

export interface CalendarEvent {
  date?: string;
  type?: string;
  label?: string;
}

export interface PredictedPeriod {
  startDate: string;
  endDate: string;
  label: string;
}

export interface HealthAlert {
  id: string;
  title: string;
  description: string;
  severity: InsightSeverity;
}

export interface FoodSuggestion {
  id: string;
  title: string;
  eat: string[];
  avoid: string[];
  reason: string;
  phase: CyclePhase;
}

export interface InsightSummary {
  averageCycleLength?: number;
  averageSleepHours?: number;
  cycleLogsCount?: number;
  wellnessLogsCount?: number;
  nextPeriodDate?: string | null;
  predictedPeriodStart?: string | null;
  predictedPeriodEnd?: string | null;
  daysUntilNextPeriod?: number | null;
  cycleLengthHistory?: number[];
  insights: Insight[];
  calendarEvents?: CalendarEvent[];
  updatedAt?: string;
}