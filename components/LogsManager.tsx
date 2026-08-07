"use client";

import { useMemo, useState } from "react";
import { deleteCycleLog, deleteWellnessLog } from "@/lib/health";
import type { CycleLog, WellnessLog } from "@/types/health";

type Props = {
  uid: string;
  cycleLogs: CycleLog[];
  wellnessLogs: WellnessLog[];
};

export default function LogsManager({ uid, cycleLogs, wellnessLogs }: Props) {
  const [cycleItems, setCycleItems] = useState<CycleLog[]>(cycleLogs);
  const [wellnessItems, setWellnessItems] = useState<WellnessLog[]>(wellnessLogs);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const sortedCycleLogs = useMemo(() => {
    return [...cycleItems].sort(
      (a, b) =>
        new Date(b.createdAt || b.startDate).getTime() -
        new Date(a.createdAt || a.startDate).getTime()
    );
  }, [cycleItems]);

  const sortedWellnessLogs = useMemo(() => {
    return [...wellnessItems].sort(
      (a, b) =>
        new Date(b.createdAt || b.date).getTime() -
        new Date(a.createdAt || a.date).getTime()
    );
  }, [wellnessItems]);

  const handleDeleteCycle = async (logId?: string) => {
    if (!logId) return;

    const confirmed = window.confirm("Cycle log delete karna hai?");
    if (!confirmed) return;

    try {
      setDeletingId(logId);
      await deleteCycleLog(uid, logId);
      setCycleItems((prev) => prev.filter((item) => item.id !== logId));
    } catch (error) {
      console.error(error);
      alert("Cycle log delete nahi hua");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteWellness = async (logId?: string) => {
    if (!logId) return;

    const confirmed = window.confirm("Wellness log delete karna hai?");
    if (!confirmed) return;

    try {
      setDeletingId(logId);
      await deleteWellnessLog(uid, logId);
      setWellnessItems((prev) => prev.filter((item) => item.id !== logId));
    } catch (error) {
      console.error(error);
      alert("Wellness log delete nahi hua");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Cycle Logs</h2>
          <span className="text-sm text-gray-500">{sortedCycleLogs.length} item(s)</span>
        </div>

        {sortedCycleLogs.length === 0 ? (
          <p className="text-sm text-gray-500">Abhi koi cycle log nahi hai.</p>
        ) : (
          <div className="space-y-3">
            {sortedCycleLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-gray-100 p-4"
              >
                <div className="space-y-1">
                  <p className="font-medium text-gray-900">Start: {log.startDate}</p>
                  {log.endDate ? (
                    <p className="text-sm text-gray-600">End: {log.endDate}</p>
                  ) : null}
                  <p className="text-sm text-gray-600">
                    Flow: {log.flow} | Pain: {log.painLevel}
                  </p>
                  {log.symptoms?.length ? (
                    <p className="text-sm text-gray-500">
                      Symptoms: {log.symptoms.join(", ")}
                    </p>
                  ) : null}
                  {log.notes ? (
                    <p className="text-sm text-gray-500">Notes: {log.notes}</p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteCycle(log.id)}
                  disabled={deletingId === log.id}
                  className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingId === log.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Wellness Logs</h2>
          <span className="text-sm text-gray-500">{sortedWellnessLogs.length} item(s)</span>
        </div>

        {sortedWellnessLogs.length === 0 ? (
          <p className="text-sm text-gray-500">Abhi koi wellness log nahi hai.</p>
        ) : (
          <div className="space-y-3">
            {sortedWellnessLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start justify-between gap-4 rounded-xl border border-gray-100 p-4"
              >
                <div className="space-y-1">
                  <p className="font-medium text-gray-900">Date: {log.date}</p>
                  <p className="text-sm text-gray-600">
                    Mood: {log.mood} | Energy: {log.energyLevel}
                  </p>
                  <p className="text-sm text-gray-600">
                    Sleep: {log.sleepHours}h | Water: {log.waterGlasses} | Stress: {log.stressLevel}/10
                  </p>
                  {log.notes ? (
                    <p className="text-sm text-gray-500">Notes: {log.notes}</p>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteWellness(log.id)}
                  disabled={deletingId === log.id}
                  className="shrink-0 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingId === log.id ? "Deleting..." : "Delete"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}