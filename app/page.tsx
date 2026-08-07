"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  Activity,
  Droplets,
  HeartPulse,
  Moon,
  Shield,
  Smile,
  Sparkles,
  TimerReset,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";

type UserProfile = {
  name?: string;
};

type FeatureTone = "rose" | "sky" | "violet" | "amber" | "emerald" | "pink";
type SmartTone = "rose" | "violet" | "amber" | "emerald";

const featureCards: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: FeatureTone;
}[] = [
  {
    title: "Cycle tracking",
    description: "Record dates, flow, pain level, symptoms, and notes with a clean timeline.",
    icon: Activity,
    tone: "rose",
  },
  {
    title: "Hydration & recovery",
    description: "Track water intake and small self-care habits that support daily wellness.",
    icon: Droplets,
    tone: "sky",
  },
  {
    title: "Sleep health",
    description: "Capture sleep hours and notice how rest affects mood, pain, and energy.",
    icon: Moon,
    tone: "violet",
  },
  {
    title: "Mood patterns",
    description: "See emotional trends across your cycle and understand repeating changes.",
    icon: Smile,
    tone: "amber",
  },
  {
    title: "Private records",
    description: "Keep your health information organized in one safe personal space.",
    icon: Shield,
    tone: "emerald",
  },
  {
    title: "Smart insights",
    description: "Turn daily logs into simple patterns, predictions, and supportive suggestions.",
    icon: Sparkles,
    tone: "pink",
  },
];

const smartCards: {
  badge: string;
  title: string;
  description: string;
  items: string[];
  icon: React.ComponentType<{ className?: string }>;
  tone: SmartTone;
}[] = [
  {
    badge: "Today for you",
    title: "Cycle-aware support",
    description:
      "Get a simple daily view of your phase, expected body changes, and a small comfort action.",
    items: ["Phase tip", "Energy hint", "Comfort action"],
    icon: TimerReset,
    tone: "rose",
  },
  {
    badge: "Pattern detected",
    title: "Symptom correlation",
    description:
      "Understand how sleep, hydration, stress, and mood may connect with cramps or fatigue.",
    items: ["Sleep vs mood", "Stress vs pain", "Water vs energy"],
    icon: HeartPulse,
    tone: "violet",
  },
  {
    badge: "Private space",
    title: "Reflection journal",
    description:
      "Save short personal notes, symptom triggers, and emotional reflections in one place.",
    items: ["Mood note", "Trigger log", "Cycle reflection"],
    icon: Shield,
    tone: "amber",
  },
  {
    badge: "Personalized plan",
    title: "Wellness training",
    description:
      "Follow simple routines like stretches, breathing, hydration, and food support by phase.",
    items: ["Stretch", "Breathing", "Food support"],
    icon: Sparkles,
    tone: "emerald",
  },
];

const quickSteps = [
  "Create your account and save your profile.",
  "Add cycle and wellness logs regularly.",
  "Open your dashboard to view predictions and patterns.",
];

export default function HomePage() {
  const [user, setUser] = useState<User | null>(null);
  const [profileName, setProfileName] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);

      if (!currentUser) {
        setProfileName("");
        return;
      }

      const authName = currentUser.displayName?.trim();
      if (authName) {
        setProfileName(authName);
        return;
      }

      try {
        const profileRef = doc(db, "users", currentUser.uid);
        const profileSnap = await getDoc(profileRef);

        if (profileSnap.exists()) {
          const data = profileSnap.data() as UserProfile;
          setProfileName(data.name?.trim() || "");
        } else {
          setProfileName("");
        }
      } catch {
        setProfileName("");
      }
    });

    return () => unsubscribe();
  }, []);

  const greetingName = useMemo(() => {
    if (!user) return "";
    return profileName || user.email?.split("@")[0] || "there";
  }, [profileName, user]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(244,63,94,0.16),_transparent_28%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.12),_transparent_24%),linear-gradient(to_bottom_right,_#fff1f2,_#faf5ff,_#ffffff)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <section className="relative overflow-hidden rounded-[32px] border border-white/70 bg-white/75 p-6 shadow-[0_20px_60px_rgba(244,63,94,0.10)] backdrop-blur xl:p-8">
          <div className="absolute -left-10 top-10 h-40 w-40 rounded-full bg-rose-200/30 blur-3xl" />
          <div className="absolute right-0 top-0 h-48 w-48 rounded-full bg-violet-200/30 blur-3xl" />

          <div className="relative grid gap-8 xl:grid-cols-[1.05fr_0.95fr] xl:items-center">
            <div>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="inline-flex rounded-full border border-rose-200 bg-rose-100 px-4 py-2 text-sm font-medium text-rose-700">
                  {user
                    ? `Welcome back, ${greetingName}`
                    : "Personal menstrual health companion"}
                </span>
                <span className="inline-flex rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-sm font-medium text-slate-600">
                  Track • Understand • Support
                </span>
              </div>

              <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl xl:text-6xl">
                More than a period tracker — your personal space for cycle health and daily wellness.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                Log menstrual health, sleep, hydration, mood, stress, and energy in one place.
                Understand patterns from your own data and get supportive daily guidance.
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                {user ? (
                  <>
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center justify-center rounded-2xl bg-rose-500 px-6 py-3.5 font-semibold text-white shadow-lg shadow-rose-200 transition hover:-translate-y-0.5 hover:bg-rose-600"
                    >
                      Open dashboard
                    </Link>
                    <Link
                      href="/log-cycle"
                      className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Add cycle log
                    </Link>
                    <Link
                      href="/log-wellness"
                      className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Add wellness log
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/signup"
                      className="inline-flex items-center justify-center rounded-2xl bg-rose-500 px-6 py-3.5 font-semibold text-white shadow-lg shadow-rose-200 transition hover:-translate-y-0.5 hover:bg-rose-600"
                    >
                      Get started free
                    </Link>
                    <Link
                      href="/login"
                      className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Login
                    </Link>
                  </>
                )}
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <Pill text="Cycle phase tracking" />
                <Pill text="Daily wellness logs" />
                <Pill text="Pattern insights" />
                <Pill text="Private health data" />
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="overflow-hidden rounded-[28px] border border-white/70 bg-white/80 p-4 shadow-lg">
                <img
                  src="https://pplx-res.cloudinary.com/image/upload/pplx_search_images/298f27bc75f4214358f0a9b96bfa19fa037f2a28.jpg"
                  alt="Menstrual health app screens preview"
                  className="h-full w-full rounded-[22px] object-cover"
                  loading="lazy"
                  width={1500}
                  height={1052}
                />
              </div>

              <div className="grid gap-4">
                <MiniPreviewCard
                  title="Today’s companion"
                  value="Smart"
                  text="A quick daily snapshot with phase-based support and wellness suggestions."
                  tone="rose"
                />
                <MiniPreviewCard
                  title="Pattern insights"
                  value="Personal"
                  text="Understand repeating changes across sleep, mood, stress, and symptoms."
                  tone="violet"
                />
                <MiniPreviewCard
                  title="Your space"
                  value="Private"
                  text="Keep your notes, records, and health journey organized in one place."
                  tone="emerald"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[28px] border border-white/70 bg-white/80 p-6 shadow-lg shadow-rose-100/40 backdrop-blur">
            <p className="text-sm font-semibold uppercase tracking-wide text-rose-500">
              Core features
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              Designed like a real health companion
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featureCards.map((feature) => (
                <FeatureCard
                  key={feature.title}
                  title={feature.title}
                  description={feature.description}
                  icon={feature.icon}
                  tone={feature.tone}
                />
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[28px] border border-white/70 bg-white/80 p-6 shadow-lg shadow-rose-100/40 backdrop-blur">
              <p className="text-sm font-semibold uppercase tracking-wide text-violet-500">
                How it works
              </p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">
                Start in three simple steps
              </h2>

              <div className="mt-6 space-y-4">
                {quickSteps.map((step, index) => (
                  <div
                    key={step}
                    className="flex items-start gap-4 rounded-2xl border border-slate-100 bg-slate-50/80 p-4"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                      {index + 1}
                    </div>
                    <p className="pt-1 text-sm leading-6 text-slate-600">{step}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-white/70 bg-gradient-to-br from-rose-500 to-pink-500 p-6 text-white shadow-xl shadow-rose-200">
              <p className="text-sm font-semibold uppercase tracking-wide text-rose-100">
                Ready to continue
              </p>
              <h2 className="mt-2 text-2xl font-bold">
                {user ? "Jump back into your health dashboard." : "Build your personalized health space."}
              </h2>
              <p className="mt-3 text-sm leading-6 text-rose-50/90">
                {user
                  ? "Open your dashboard, add fresh entries, and keep your health timeline updated."
                  : "Create an account to start tracking your cycle, wellness habits, and supportive insights."}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {user ? (
                  <>
                    <Link
                      href="/dashboard"
                      className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Go to dashboard
                    </Link>
                    <Link
                      href="/insights"
                      className="rounded-2xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      View insights
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      href="/signup"
                      className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
                    >
                      Create account
                    </Link>
                    <Link
                      href="/login"
                      className="rounded-2xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                    >
                      Sign in
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-[28px] border border-white/70 bg-white/80 p-6 shadow-lg shadow-rose-100/40 backdrop-blur">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-500">
            Smart preview
          </p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            A more unique and thoughtful experience
          </h2>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {smartCards.map((card) => (
              <SmartPreviewCard
                key={card.title}
                badge={card.badge}
                title={card.title}
                description={card.description}
                items={card.items}
                icon={card.icon}
                tone={card.tone}
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

function Pill({ text }: { text: string }) {
  return (
    <span className="inline-flex rounded-full border border-white/80 bg-white/80 px-4 py-2 text-sm font-medium text-slate-700 shadow-sm">
      {text}
    </span>
  );
}

function MiniPreviewCard({
  title,
  value,
  text,
  tone,
}: {
  title: string;
  value: string;
  text: string;
  tone: "rose" | "violet" | "emerald";
}) {
  const toneMap: Record<"rose" | "violet" | "emerald", string> = {
    rose: "from-rose-50 to-white text-rose-600 ring-rose-100",
    violet: "from-violet-50 to-white text-violet-600 ring-violet-100",
    emerald: "from-emerald-50 to-white text-emerald-600 ring-emerald-100",
  };

  return (
    <div className={`rounded-3xl bg-gradient-to-br p-5 shadow-sm ring-1 ${toneMap[tone]}`}>
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
    </div>
  );
}

function FeatureCard({
  title,
  description,
  icon: Icon,
  tone,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: FeatureTone;
}) {
  const toneMap: Record<FeatureTone, string> = {
    rose: "bg-rose-50 text-rose-600 ring-rose-100",
    sky: "bg-sky-50 text-sky-600 ring-sky-100",
    violet: "bg-violet-50 text-violet-600 ring-violet-100",
    amber: "bg-amber-50 text-amber-600 ring-amber-100",
    emerald: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    pink: "bg-pink-50 text-pink-600 ring-pink-100",
  };

  return (
    <div className="rounded-3xl border border-slate-100 bg-slate-50/60 p-5 transition hover:-translate-y-1 hover:bg-white hover:shadow-md">
      <div className={`inline-flex rounded-2xl p-3 ring-1 ${toneMap[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

function SmartPreviewCard({
  badge,
  title,
  description,
  items,
  icon: Icon,
  tone,
}: {
  badge: string;
  title: string;
  description: string;
  items: string[];
  icon: React.ComponentType<{ className?: string }>;
  tone: SmartTone;
}) {
  const toneMap: Record<SmartTone, string> = {
    rose: "from-rose-50 to-white border-rose-100 text-rose-600",
    violet: "from-violet-50 to-white border-violet-100 text-violet-600",
    amber: "from-amber-50 to-white border-amber-100 text-amber-600",
    emerald: "from-emerald-50 to-white border-emerald-100 text-emerald-600",
  };

  return (
    <div className={`rounded-3xl border bg-gradient-to-br p-5 shadow-sm ${toneMap[tone]}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-semibold">
          {badge}
        </span>
        <div className="rounded-2xl bg-white/80 p-2">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <h3 className="mt-4 text-xl font-bold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {items.map((item) => (
          <span
            key={item}
            className="rounded-full border border-white/90 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}