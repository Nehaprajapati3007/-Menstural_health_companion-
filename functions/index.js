const {setGlobalOptions} = require("firebase-functions");
const {onRequest} = require("firebase-functions/v2/https");
const {onDocumentCreated} = require("firebase-functions/v2/firestore");
const {onSchedule} = require("firebase-functions/v2/scheduler");
const logger = require("firebase-functions/logger");

const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue, Timestamp} = require("firebase-admin/firestore");

setGlobalOptions({maxInstances: 10});

initializeApp();
const db = getFirestore();

function toDate(value) {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function diffInDays(a, b) {
  const start = new Date(a).getTime();
  const end = new Date(b).getTime();
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function formatDateOnly(value) {
  const date = toDate(value);
  if (!date) return null;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(dateInput, days) {
  const date = toDate(dateInput);
  if (!date) return null;
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function generateInsights(cycleLogs, wellnessLogs) {
  const insights = [];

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
    Array.isArray(log.symptoms) &&
    log.symptoms.some((symptom) =>
      String(symptom).toLowerCase().includes("cramp")
    )
  ).length;

  if (crampsCount >= 1) {
    insights.push({
      id: "cramps-pattern",
      title: "Cramp pattern noticed",
      description:
        "Cramps appear in your cycle logs, so you may want to prepare for discomfort near similar days.",
      severity: "medium",
      category: "cycle",
    });
  }

  const lowSleepLogs = wellnessLogs.filter((log) => {
    const sleep = Number(log.sleepHours ?? 0);
    return sleep > 0 && sleep < 7;
  });

  const lowEnergyLogs = wellnessLogs.filter(
    (log) => String(log.energyLevel ?? "").toLowerCase() === "low"
  );

  if (lowSleepLogs.length >= 1 && lowEnergyLogs.length >= 1) {
    insights.push({
      id: "sleep-energy",
      title: "Sleep may affect energy",
      description:
        "Some lower-sleep entries appear alongside lower energy, suggesting rest may support recovery.",
      severity: "medium",
      category: "wellness",
    });
  }

  const lowHydration = wellnessLogs.filter((log) => {
    const water = Number(log.waterGlasses ?? 0);
    return water > 0 && water < 6;
  }).length;

  if (lowHydration >= 1) {
    insights.push({
      id: "hydration-consistency",
      title: "Hydration reminder",
      description:
        "Some hydration logs are below the target range, which may affect how steady you feel through the day.",
      severity: "low",
      category: "wellness",
    });
  }

  if (wellnessLogs.length >= 1 && cycleLogs.length >= 1) {
    insights.push({
      id: "logging-progress",
      title: "Your tracking is working",
      description:
        "You already have enough data started for your dashboard and future patterns to become more useful over time.",
      severity: "low",
      category: "prediction",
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

function buildCalendarEvents({
  cycleLogs,
  predictedPeriodStart,
  predictedPeriodEnd,
}) {
  const events = [];

  for (const log of cycleLogs) {
    if (log.startDate) {
      const date = formatDateOnly(log.startDate);
      if (date) {
        events.push({
          date,
          type: "log",
          label: "Cycle log recorded",
        });
      }
    }
  }

  if (predictedPeriodStart) {
    const startDate = formatDateOnly(predictedPeriodStart);
    if (startDate) {
      events.push({
        date: startDate,
        type: "predicted-period",
        label: "Predicted period start",
      });
    }
  }

  if (predictedPeriodEnd) {
    const endDate = formatDateOnly(predictedPeriodEnd);
    if (endDate) {
      events.push({
        date: endDate,
        type: "predicted-period-end",
        label: "Predicted period end",
      });
    }
  }

  return events;
}

async function buildUserHealthSnapshot(uid) {
  const cycleSnap = await db
    .collection("users")
    .doc(uid)
    .collection("cycleLogs")
    .get();

  const wellnessSnap = await db
    .collection("users")
    .doc(uid)
    .collection("wellnessLogs")
    .get();

  const cycleLogs = cycleSnap.docs.map((doc) => doc.data());
  const wellnessLogs = wellnessSnap.docs.map((doc) => doc.data());

  const sortedCycles = cycleLogs
    .filter((log) => typeof log.startDate === "string" && log.startDate)
    .sort(
      (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );

  const cycleLengths = [];
  for (let i = 0; i < sortedCycles.length - 1; i++) {
    const current = sortedCycles[i];
    const next = sortedCycles[i + 1];
    if (current.startDate && next.startDate) {
      const length = Math.abs(diffInDays(next.startDate, current.startDate));
      if (length > 0 && length < 90) cycleLengths.push(length);
    }
  }

  const averageCycleLength = Math.round(average(cycleLengths)) || 28;
  const averageSleepHours = Number(
    average(
      wellnessLogs
        .map((log) => Number(log.sleepHours ?? 0))
        .filter((value) => value > 0)
    ).toFixed(1)
  );

  let nextPeriodDate = null;
  let lastPeriodStart = null;
  let predictedPeriodStart = null;
  let predictedPeriodEnd = null;
  let daysUntilNextPeriod = null;

  if (sortedCycles.length > 0 && sortedCycles[0].startDate) {
    lastPeriodStart = sortedCycles[0].startDate;

    const latestStart = toDate(sortedCycles[0].startDate);
    const predicted = addDays(latestStart, averageCycleLength);
    const predictedEnd = addDays(predicted, 4);

    if (predicted) {
      nextPeriodDate = predicted.toISOString();
      predictedPeriodStart = predicted.toISOString();
      daysUntilNextPeriod = Math.ceil(
        (predicted.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      );
    }

    if (predictedEnd) {
      predictedPeriodEnd = predictedEnd.toISOString();
    }
  }

  const calendarEvents = buildCalendarEvents({
    cycleLogs,
    predictedPeriodStart,
    predictedPeriodEnd,
  });

  return {
    cycleLogsCount: cycleLogs.length,
    wellnessLogsCount: wellnessLogs.length,
    averageCycleLength,
    averageSleepHours,
    nextPeriodDate,
    lastPeriodStart,
    predictedPeriodStart,
    predictedPeriodEnd,
    daysUntilNextPeriod,
    cycleLengthHistory: cycleLengths,
    insights: generateInsights(cycleLogs, wellnessLogs),
    calendarEvents,
  };
}

async function refreshInsightSummary(uid) {
  const snapshot = await buildUserHealthSnapshot(uid);

  await db
    .collection("users")
    .doc(uid)
    .collection("meta")
    .doc("insightSummary")
    .set(
      {
        ...snapshot,
        updatedAt: FieldValue.serverTimestamp(),
      },
      {merge: true}
    );

  return snapshot;
}

exports.onCycleLogCreated = onDocumentCreated(
  "users/{uid}/cycleLogs/{logId}",
  async (event) => {
    const uid = event.params.uid;
    logger.info("Cycle log created, refreshing insight summary", {uid});
    await refreshInsightSummary(uid);
  }
);

exports.onWellnessLogCreated = onDocumentCreated(
  "users/{uid}/wellnessLogs/{logId}",
  async (event) => {
    const uid = event.params.uid;
    logger.info("Wellness log created, refreshing insight summary", {uid});
    await refreshInsightSummary(uid);
  }
);

exports.scheduledHealthReminders = onSchedule(
  {
    schedule: "0 8 * * *",
    timeZone: "Asia/Kolkata",
  },
  async () => {
    const usersSnap = await db.collection("users").get();

    for (const userDoc of usersSnap.docs) {
      const uid = userDoc.id;

      const summaryDoc = await db
        .collection("users")
        .doc(uid)
        .collection("meta")
        .doc("insightSummary")
        .get();

      const summary = summaryDoc.data() || {};
      const reminders = [];

      if (summary.nextPeriodDate) {
        const nextDate = toDate(summary.nextPeriodDate);
        if (nextDate) {
          const daysUntil = Math.ceil(
            (nextDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
          );

          if (daysUntil >= 0 && daysUntil <= 3) {
            const dayLabel =
              daysUntil === 0
                ? "Your next period may be due today."
                : `Your next period may be due in about ${daysUntil} day(s).`;

            reminders.push({
              id: `period-${formatDateOnly(nextDate)}-${daysUntil}`,
              type: "period",
              message: dayLabel,
            });
          }
        }
      }

      if ((summary.averageSleepHours ?? 0) > 0 && (summary.averageSleepHours ?? 0) < 7) {
        reminders.push({
          id: `sleep-${formatDateOnly(new Date())}`,
          type: "wellness",
          message: "Your recent sleep average looks low. Prioritize recovery today.",
        });
      }

      if ((summary.wellnessLogsCount ?? 0) < 3) {
        reminders.push({
          id: `consistency-${formatDateOnly(new Date())}`,
          type: "consistency",
          message: "Log hydration, mood, and sleep consistently for better wellness insights.",
        });
      }

      for (const reminder of reminders) {
        await db
          .collection("users")
          .doc(uid)
          .collection("reminders")
          .doc(reminder.id)
          .set(
            {
              type: reminder.type,
              message: reminder.message,
              createdAt: FieldValue.serverTimestamp(),
              read: false,
            },
            {merge: true}
          );
      }
    }

    logger.info("Scheduled reminders completed");
  }
);

exports.monthlyHealthSummary = onRequest(async (req, res) => {
  const uid = String(req.query.uid ?? "");

  if (!uid) {
    res.status(400).json({error: "Missing uid"});
    return;
  }

  const snapshot = await buildUserHealthSnapshot(uid);

  const remindersSnap = await db
    .collection("users")
    .doc(uid)
    .collection("reminders")
    .orderBy("createdAt", "desc")
    .limit(5)
    .get();

  const reminders = remindersSnap.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

  const now = new Date();
  const report = {
    uid,
    month: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    generatedAt: now.toISOString(),
    summary: snapshot,
    reminders,
  };

  res.status(200).json(report);
});