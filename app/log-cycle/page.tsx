"use client";

import { Suspense, useEffect, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Droplets,
  FileText,
  HeartPulse,
  Save,
  Sparkles,
  AlertCircle,
  Trash2,
} from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  serverTimestamp,
  orderBy,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/lib/firebase";
import ProtectedRoute from "@/components/ProtectedRoute";

type CycleLogItem = {
  id: string;
  startDate: string;
  endDate?: string;
  flow: string;
  painLevel: string;
  symptoms: string[];
  notes: string;
  createdAt?: unknown;
};

export default function LogCyclePage() {
  return (
    <Suspense fallback={<LogCyclePageFallback />}>
      <ProtectedRoute>
        <LogCycleContent />
      </ProtectedRoute>
    </Suspense>
  );
}

function LogCyclePageFallback() {
  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#fff8fb_0%,#ffffff_42%,#fffafc_100%)]">
      <section className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-[32px] border border-pink-100 bg-white p-7 shadow-sm md:p-8">
            <div className="animate-pulse space-y-4">
              <div className="h-10 w-40 rounded-full bg-pink-100" />
              <div className="h-10 w-3/4 rounded bg-slate-200" />
              <div className="h-5 w-full rounded bg-slate-100" />
              <div className="h-5 w-5/6 rounded bg-slate-100" />
              <div className="grid gap-5 md:grid-cols-2">
                <div className="h-14 rounded-2xl bg-pink-50" />
                <div className="h-14 rounded-2xl bg-pink-50" />
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <div className="h-14 rounded-2xl bg-slate-100" />
                <div className="h-14 rounded-2xl bg-slate-100" />
              </div>
              <div className="h-24 rounded-3xl bg-slate-100" />
              <div className="h-12 w-40 rounded-2xl bg-pink-200" />
            </div>
          </div>

          <div className="space-y-6">
            <div className="h-72 rounded-[32px] bg-slate-200" />
            <div className="h-64 rounded-[32px] bg-slate-100" />
            <div className="h-64 rounded-[32px] bg-slate-100" />
          </div>
        </div>
      </section>
    </main>
  );
}

function LogCycleContent() {
  const [uid, setUid] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cycleLogs, setCycleLogs] = useState<CycleLogItem[]>([]);

  const [form, setForm] = useState({
    startDate: "",
    endDate: "",
    flow: "Medium",
    painLevel: "Moderate",
    symptoms: [] as string[],
    notes: "",
  });

  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const symptomOptions = [
    "Cramps",
    "Headache",
    "Acne",
    "Fatigue",
    "Back Pain",
    "Mood Swings",
    "Bloating",
    "Cravings",
  ];

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUid(user?.uid ?? null);
      setAuthLoading(false);

      if (!user) {
        setCycleLogs([]);
        setLogsLoading(false);
        return;
      }

      try {
        setLogsLoading(true);
        const q = query(
          collection(db, "users", user.uid, "cycleLogs"),
          orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(q);

        const items: CycleLogItem[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            startDate: data.startDate || "",
            endDate: data.endDate || "",
            flow: data.flow || "Medium",
            painLevel: data.painLevel || "Moderate",
            symptoms: Array.isArray(data.symptoms) ? data.symptoms : [],
            notes: data.notes || "",
            createdAt: data.createdAt,
          };
        });

        setCycleLogs(items);
      } catch (err) {
        console.error("Failed to fetch cycle logs:", err);
      } finally {
        setLogsLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const toggleSymptom = (symptom: string) => {
    setForm((prev) => ({
      ...prev,
      symptoms: prev.symptoms.includes(symptom)
        ? prev.symptoms.filter((item) => item !== symptom)
        : [...prev.symptoms, symptom],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaved(false);

    if (!form.startDate) {
      setError("Please select a period start date.");
      return;
    }

    if (!uid) {
      setError("User not authenticated.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        startDate: form.startDate,
        endDate: form.endDate || "",
        flow: form.flow,
        painLevel: form.painLevel,
        symptoms: form.symptoms,
        notes: form.notes.trim(),
        createdAt: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, "users", uid, "cycleLogs"), payload);

      setCycleLogs((prev) => [
        {
          id: docRef.id,
          ...payload,
        },
        ...prev,
      ]);

      setSaved(true);

      setForm({
        startDate: "",
        endDate: "",
        flow: "Medium",
        painLevel: "Moderate",
        symptoms: [],
        notes: "",
      });

      setTimeout(() => {
        setSaved(false);
      }, 2500);
    } catch (err: unknown) {
      console.error("Cycle log save failed:", err);
      setError(err instanceof Error ? err.message : "Failed to save cycle log.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (logId: string) => {
    if (!uid) {
      setError("User not authenticated.");
      return;
    }

    const confirmed = window.confirm("Kya aap ye cycle log delete karna chahte ho?");
    if (!confirmed) return;

    try {
      setDeletingId(logId);
      await deleteDoc(doc(db, "users", uid, "cycleLogs", logId));
      setCycleLogs((prev) => prev.filter((item) => item.id !== logId));
    } catch (err) {
      console.error("Cycle log delete failed:", err);
      setError("Failed to delete cycle log.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#fff8fb_0%,#ffffff_42%,#fffafc_100%)]">
      <section className="mx-auto max-w-7xl px-6 py-10 md:px-10 md:py-14">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-[32px] border border-pink-100 bg-white p-7 shadow-sm md:p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-4 py-2 text-sm font-medium text-pink-700">
              <CalendarDays size={16} />
              Cycle logger
            </div>

            <h1 className="mt-5 text-3xl font-bold text-slate-900 md:text-4xl">
              Log your menstrual cycle details
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 md:text-base">
              Record start date, end date, flow intensity, pain level, and
              symptoms so the app can build more accurate history and future
              personalized insights.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Period start date
                  </label>
                  <div className="rounded-2xl border border-pink-100 bg-pink-50/50 p-3">
                    <input
                      type="date"
                      value={form.startDate}
                      onChange={(e) =>
                        setForm({ ...form, startDate: e.target.value })
                      }
                      className="w-full bg-transparent text-sm text-slate-700 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Period end date
                  </label>
                  <div className="rounded-2xl border border-pink-100 bg-pink-50/50 p-3">
                    <input
                      type="date"
                      value={form.endDate}
                      onChange={(e) =>
                        setForm({ ...form, endDate: e.target.value })
                      }
                      className="w-full bg-transparent text-sm text-slate-700 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Flow intensity
                  </label>
                  <div className="rounded-2xl border border-pink-100 bg-white p-3">
                    <select
                      value={form.flow}
                      onChange={(e) =>
                        setForm({ ...form, flow: e.target.value })
                      }
                      className="w-full bg-transparent text-sm text-slate-700 outline-none"
                    >
                      <option>Light</option>
                      <option>Medium</option>
                      <option>Heavy</option>
                      <option>Very Heavy</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-800">
                    Pain level
                  </label>
                  <div className="rounded-2xl border border-pink-100 bg-white p-3">
                    <select
                      value={form.painLevel}
                      onChange={(e) =>
                        setForm({ ...form, painLevel: e.target.value })
                      }
                      className="w-full bg-transparent text-sm text-slate-700 outline-none"
                    >
                      <option>Mild</option>
                      <option>Moderate</option>
                      <option>High</option>
                      <option>Severe</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-3 block text-sm font-semibold text-slate-800">
                  Symptoms
                </label>
                <div className="flex flex-wrap gap-3">
                  {symptomOptions.map((symptom) => {
                    const active = form.symptoms.includes(symptom);

                    return (
                      <button
                        key={symptom}
                        type="button"
                        onClick={() => toggleSymptom(symptom)}
                        className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                          active
                            ? "border-pink-500 bg-pink-600 text-white shadow-md shadow-pink-200"
                            : "border-pink-100 bg-white text-slate-700 hover:bg-pink-50"
                        }`}
                      >
                        {symptom}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Additional notes
                </label>
                <div className="rounded-3xl border border-pink-100 bg-white p-4">
                  <textarea
                    rows={5}
                    placeholder="Write anything important about your symptoms, mood, flow, or discomfort..."
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full resize-none bg-transparent text-sm leading-7 text-slate-700 outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              {error && (
                <div className="inline-flex w-full items-center gap-2 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="submit"
                  disabled={saving || authLoading || !uid}
                  className="inline-flex items-center gap-2 rounded-2xl bg-pink-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-pink-200 transition hover:bg-pink-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <Save size={18} />
                  {saving ? "Saving..." : authLoading ? "Checking user..." : "Save cycle log"}
                </button>

                {saved && (
                  <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 size={16} />
                    Cycle log saved successfully
                  </div>
                )}
              </div>
            </form>

            <div className="mt-10 border-t border-pink-100 pt-8">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-xl font-bold text-slate-900">Saved cycle logs</h2>
                <span className="rounded-full bg-pink-50 px-3 py-1 text-sm font-medium text-pink-700">
                  {cycleLogs.length} log(s)
                </span>
              </div>

              {logsLoading ? (
                <p className="mt-4 text-sm text-slate-500">Loading saved logs...</p>
              ) : cycleLogs.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-pink-200 bg-pink-50 px-4 py-5 text-sm text-slate-600">
                  No cycle logs yet. Your saved entries will appear here.
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {cycleLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-col gap-4 rounded-3xl border border-pink-100 bg-pink-50/40 p-5 md:flex-row md:items-start md:justify-between"
                    >
                      <div className="space-y-2">
                        <p className="text-sm font-semibold text-slate-900">
                          Start: <span className="font-normal">{log.startDate || "-"}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          End: <span className="font-normal">{log.endDate || "-"}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Flow: <span className="font-normal">{log.flow}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Pain: <span className="font-normal">{log.painLevel}</span>
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          Symptoms:{" "}
                          <span className="font-normal">
                            {log.symptoms.length ? log.symptoms.join(", ") : "No symptoms"}
                          </span>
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
            <div className="rounded-[32px] border border-pink-100 bg-gradient-to-br from-slate-900 via-slate-800 to-pink-700 p-7 text-white shadow-lg shadow-pink-100">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium">
                <Sparkles size={16} />
                Why this matters
              </div>

              <h2 className="mt-5 text-2xl font-bold">
                Better logs create better insights
              </h2>

              <p className="mt-4 text-sm leading-7 text-white/85">
                Accurate cycle entries help the app estimate future periods,
                identify repeated symptoms, and connect menstrual patterns with
                sleep, hydration, stress, and daily wellness habits.
              </p>

              <div className="mt-6 grid gap-4">
                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <p className="text-sm text-white/75">Cycle prediction</p>
                  <p className="mt-1 font-semibold">
                    Improves with regular logging
                  </p>
                </div>

                <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <p className="text-sm text-white/75">Symptom patterns</p>
                  <p className="mt-1 font-semibold">
                    Detect cramps, fatigue, and mood trends
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[32px] border border-pink-100 bg-white p-7 shadow-sm">
              <h3 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <HeartPulse size={20} className="text-pink-600" />
                Quick summary
              </h3>

              <div className="mt-6 space-y-4">
                <div className="rounded-2xl bg-pink-50 p-4">
                  <p className="text-sm text-slate-500">Selected flow</p>
                  <p className="mt-1 font-semibold text-slate-900">{form.flow}</p>
                </div>

                <div className="rounded-2xl bg-rose-50 p-4">
                  <p className="text-sm text-slate-500">Pain level</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {form.painLevel}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Symptoms chosen</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {form.symptoms.length > 0
                      ? form.symptoms.join(", ")
                      : "No symptoms selected yet"}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-[32px] border border-pink-100 bg-white p-7 shadow-sm">
              <h3 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <Droplets size={20} className="text-pink-600" />
                Logging tips
              </h3>

              <ul className="mt-5 space-y-3 text-sm leading-7 text-slate-600">
                <li>Log dates as soon as your period starts and ends.</li>
                <li>Include pain and symptoms honestly for better trends.</li>
                <li>Add notes when something feels unusual or more intense.</li>
                <li>Daily consistency will improve insight quality later.</li>
              </ul>

              <div className="mt-5 rounded-2xl border border-dashed border-pink-200 bg-pink-50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-pink-700">
                  <FileText size={16} />
                  This is a wellness support tool, not a medical diagnosis tool.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}