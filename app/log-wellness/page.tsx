"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";
import {
  Activity,
  Brain,
  CheckCircle2,
  Dumbbell,
  GlassWater,
  HeartPulse,
  MoonStar,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { auth, db } from "@/lib/firebase";

type WellnessLogItem = {
  id: string;
  date: string;
  mood: string;
  sleepHours: number;
  waterGlasses: number;
  stressLevel: number;
  exerciseMinutes: number;
  energyLevel: string;
  notes: string;
  wellnessScore: number;
  createdAt?: unknown;
};

export default function LogWellnessPage() {
  return (
    <ProtectedRoute>
      <LogWellnessContent />
    </ProtectedRoute>
  );
}

function LogWellnessContent() {
  const [uid, setUid] = useState<string | null>(null);
  const [logsLoading, setLogsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLogItem[]>([]);

  const [form, setForm] = useState({
    mood: "Calm",
    sleepHours: 7,
    waterGlasses: 5,
    stressLevel: 4,
    exerciseMinutes: 20,
    energyLevel: "Medium",
    notes: "",
  });

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setUid(user?.uid ?? null);

      if (!user) {
        setWellnessLogs([]);
        setLogsLoading(false);
        return;
      }

      try {
        setLogsLoading(true);
        const q = query(
          collection(db, "users", user.uid, "wellnessLogs"),
          orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(q);

        const items: WellnessLogItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            date: data.date || "",
            mood: data.mood || "Calm",
            sleepHours: Number(data.sleepHours || 0),
            waterGlasses: Number(data.waterGlasses || 0),
            stressLevel: Number(data.stressLevel || 0),
            exerciseMinutes: Number(data.exerciseMinutes || 0),
            energyLevel: data.energyLevel || "Medium",
            notes: data.notes || "",
            wellnessScore: Number(data.wellnessScore || 0),
            createdAt: data.createdAt,
          };
        });

        setWellnessLogs(items);
      } catch (err) {
        console.error("Failed to fetch wellness logs:", err);
      } finally {
        setLogsLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const wellnessScore = useMemo(() => {
    let score = 50;

    if (form.sleepHours >= 8) score += 15;
    else if (form.sleepHours >= 7) score += 10;
    else if (form.sleepHours >= 6) score += 5;

    if (form.waterGlasses >= 8) score += 15;
    else if (form.waterGlasses >= 6) score += 10;
    else if (form.waterGlasses >= 4) score += 5;

    if (form.exerciseMinutes >= 30) score += 10;
    else if (form.exerciseMinutes >= 15) score += 6;

    if (form.stressLevel <= 3) score += 10;
    else if (form.stressLevel <= 5) score += 5;

    if (form.energyLevel === "High") score += 10;
    else if (form.energyLevel === "Medium") score += 5;

    return Math.min(score, 100);
  }, [form]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaved(false);

    if (!uid) {
      setError("User not authenticated. Please login again.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        date: new Date().toISOString().slice(0, 10),
        mood: form.mood,
        sleepHours: Number(form.sleepHours),
        waterGlasses: Number(form.waterGlasses),
        stressLevel: Number(form.stressLevel),
        exerciseMinutes: Number(form.exerciseMinutes),
        energyLevel: form.energyLevel,
        notes: form.notes.trim(),
        wellnessScore,
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, "users", uid, "wellnessLogs"), payload);

      setWellnessLogs((prev) => [
        {
          id: docRef.id,
          ...payload,
        },
        ...prev,
      ]);

      setSaved(true);
      setForm({
        mood: "Calm",
        sleepHours: 7,
        waterGlasses: 5,
        stressLevel: 4,
        exerciseMinutes: 20,
        energyLevel: "Medium",
        notes: "",
      });

      setTimeout(() => setSaved(false), 2500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save wellness log.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (logId: string) => {
    if (!uid) {
      setError("User not authenticated. Please login again.");
      return;
    }

    const confirmed = window.confirm("Kya aap ye wellness log delete karna chahte ho?");
    if (!confirmed) return;

    try {
      setDeletingId(logId);
      await deleteDoc(doc(db, "users", uid, "wellnessLogs", logId));
      setWellnessLogs((prev) => prev.filter((item) => item.id !== logId));
    } catch (err) {
      console.error("Wellness log delete failed:", err);
      setError("Failed to delete wellness log.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#fffafc_0%,#ffffff_40%,#fff7fb_100%)]">
      <section className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
          <div className="rounded-[32px] border border-pink-100 bg-white p-7 shadow-sm md:p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-4 py-2 text-sm font-medium text-pink-700">
              <Sparkles size={16} />
              Wellness logger
            </div>

            <h1 className="mt-5 text-3xl font-bold text-slate-900 md:text-4xl">
              Track your daily wellness habits
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 md:text-base">
              Record your mood, sleep, hydration, stress, energy, and exercise.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Mood
                  </label>
                  <div className="rounded-2xl border border-pink-100 bg-white p-3">
                    <select
                      value={form.mood}
                      onChange={(e) => setForm({ ...form, mood: e.target.value })}
                      className="w-full bg-transparent text-sm text-slate-700 outline-none"
                    >
                      <option>Happy</option>
                      <option>Calm</option>
                      <option>Low</option>
                      <option>Anxious</option>
                      <option>Irritated</option>
                      <option>Tired</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Energy level
                  </label>
                  <div className="rounded-2xl border border-pink-100 bg-white p-3">
                    <select
                      value={form.energyLevel}
                      onChange={(e) =>
                        setForm({ ...form, energyLevel: e.target.value })
                      }
                      className="w-full bg-transparent text-sm text-slate-700 outline-none"
                    >
                      <option>Low</option>
                      <option>Medium</option>
                      <option>High</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Sleep hours: {form.sleepHours}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="12"
                    value={form.sleepHours}
                    onChange={(e) =>
                      setForm({ ...form, sleepHours: Number(e.target.value) })
                    }
                    className="w-full accent-pink-600"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Water glasses: {form.waterGlasses}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="12"
                    value={form.waterGlasses}
                    onChange={(e) =>
                      setForm({ ...form, waterGlasses: Number(e.target.value) })
                    }
                    className="w-full accent-cyan-500"
                  />
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Stress level: {form.stressLevel}/10
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={form.stressLevel}
                    onChange={(e) =>
                      setForm({ ...form, stressLevel: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Exercise minutes: {form.exerciseMinutes}
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="120"
                    step="5"
                    value={form.exerciseMinutes}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        exerciseMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full accent-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Notes
                </label>
                <div className="rounded-3xl border border-pink-100 bg-white p-4">
                  <textarea
                    rows={5}
                    placeholder="Write anything about your mood, tiredness, cravings, focus, stress, or overall wellness..."
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full resize-none bg-transparent text-sm leading-7 text-slate-700 outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-pink-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-pink-200 transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Save size={18} />
                  {saving ? "Saving..." : "Save wellness log"}
                </button>

                {saved && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 size={16} />
                    Wellness log saved successfully
                  </div>
                )}

                {error && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700">
                    {error}
                  </div>
                )}
              </div>
            </form>

            <div className="mt-10 border-t border-pink-100 pt-8">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-bold text-slate-900">Saved wellness logs</h2>
                <span className="rounded-full bg-pink-50 px-3 py-1 text-sm font-medium text-pink-700">
                  {wellnessLogs.length} log(s)
                </span>
              </div>

              {logsLoading ? (
                <p className="mt-4 text-sm text-slate-500">Loading saved wellness logs...</p>
              ) : wellnessLogs.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-pink-200 bg-pink-50 px-4 py-5 text-sm text-slate-600">
                  No wellness logs yet. Your saved entries will appear here.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {wellnessLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-col gap-4 rounded-3xl border border-pink-100 bg-pink-50/40 p-5 md:flex-row md:items-start md:justify-between"
                    >
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-slate-900">
                          Date: <span className="font-normal">{log.date || "-"}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Mood: <span className="font-normal">{log.mood}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Energy: <span className="font-normal">{log.energyLevel}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Sleep: <span className="font-normal">{log.sleepHours} hours</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Water: <span className="font-normal">{log.waterGlasses} glasses</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Stress: <span className="font-normal">{log.stressLevel}/10</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Exercise: <span className="font-normal">{log.exerciseMinutes} min</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Score: <span className="font-normal">{log.wellnessScore}/100</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Notes: <span className="font-normal">{log.notes || "No notes"}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(log.id)}
                        disabled={deletingId === log.id}
                        className="inline-flex items-center justify-center gap-2 self-start rounded-2xl bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        <Trash2 size={16} />
                        {deletingId === log.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[32px] border border-pink-100 bg-gradient-to-br from-slate-900 via-slate-800 to-fuchsia-700 p-7 text-white shadow-lg shadow-pink-100">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium">
                <HeartPulse size={16} />
                Wellness score
              </div>

              <h2 className="mt-5 text-4xl font-bold">{wellnessScore}/100</h2>
              <p className="mt-3 text-sm leading-7 text-white/85">
                This score is based on sleep, hydration, stress, activity, and energy.
              </p>

              <div className="mt-6 h-3 overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${wellnessScore}%` }}
                />
              </div>
            </div>

            <div className="rounded-[32px] border border-pink-100 bg-white p-7 shadow-sm">
              <h3 className="text-xl font-bold text-slate-900">Daily summary</h3>

              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
                  <div className="rounded-2xl bg-indigo-100 p-3 text-indigo-600">
                    <MoonStar size={18} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Sleep</p>
                    <p className="font-semibold text-slate-900">{form.sleepHours} hours</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
                  <div className="rounded-2xl bg-cyan-100 p-3 text-cyan-600">
                    <GlassWater size={18} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Hydration</p>
                    <p className="font-semibold text-slate-900">
                      {form.waterGlasses} glasses
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
                  <div className="rounded-2xl bg-amber-100 p-3 text-amber-600">
                    <Brain size={18} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Stress</p>
                    <p className="font-semibold text-slate-900">{form.stressLevel}/10</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
                  <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-600">
                    <Dumbbell size={18} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Exercise</p>
                    <p className="font-semibold text-slate-900">
                      {form.exerciseMinutes} minutes
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[32px] border border-pink-100 bg-white p-7 shadow-sm">
              <h3 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <Activity size={20} className="text-pink-600" />
                Smart tips
              </h3>

              <ul className="mt-5 space-y-3 text-sm leading-7 text-slate-600">
                <li>Log wellness daily for better personalized insights.</li>
                <li>Sleep and stress trends often affect cycle comfort.</li>
                <li>Hydration and movement support energy balance.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}