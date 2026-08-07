"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import LogsManager from "@/components/LogsManager";
import { getCycleLogs, getWellnessLogs } from "@/lib/health";
import { auth } from "@/lib/firebase";
import type { CycleLog, WellnessLog } from "@/types/health";

export default function LogsPage() {
  const [uid, setUid] = useState<string>("");
  const [cycleLogs, setCycleLogs] = useState<CycleLog[]>([]);
  const [wellnessLogs, setWellnessLogs] = useState<WellnessLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUid("");
        setCycleLogs([]);
        setWellnessLogs([]);
        setLoading(false);
        return;
      }

      try {
        setUid(user.uid);

        const [cycles, wellness] = await Promise.all([
          getCycleLogs(user.uid),
          getWellnessLogs(user.uid),
        ]);

        setCycleLogs(cycles);
        setWellnessLogs(wellness);
      } catch (error) {
        console.error("Failed to load logs:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm text-gray-600">Loading logs...</p>
        </div>
      </main>
    );
  }

  if (!uid) {
    return (
      <main className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm text-red-600">Please login first.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Your Health Logs</h1>
          <p className="text-sm text-gray-600">
            Yahan se user cycle aur wellness logs delete kar sakta hai.
          </p>
        </div>

        <LogsManager
          uid={uid}
          cycleLogs={cycleLogs}
          wellnessLogs={wellnessLogs}
        />
      </div>
    </main>
  );
}