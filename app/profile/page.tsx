"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  HeartPulse,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  UserCircle2,
} from "lucide-react";
import type { User } from "firebase/auth";
import ProtectedRoute from "@/components/ProtectedRoute";
import {
  getUserProfile,
  logoutUser,
  subscribeToAuth,
} from "@/lib/auth";
import type { UserProfile } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}

function ProfileContent() {
  const router = useRouter();

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAuth(async (user) => {
      setAuthUser(user);

      if (!user) {
        setProfile(null);
        setLoadingProfile(false);
        return;
      }

      try {
        const profileData = await getUserProfile(user.uid);
        setProfile(profileData);
      } finally {
        setLoadingProfile(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logoutUser();
      router.push("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const joinedText = useMemo(() => {
    if (loadingProfile) return "Loading...";

    const rawCreatedAt =
      profile && "createdAt" in profile ? profile.createdAt : null;

    const createdAt =
      typeof rawCreatedAt === "string" || typeof rawCreatedAt === "number"
        ? rawCreatedAt
        : null;

    if (!createdAt) return "Recently joined";

    const date = new Date(createdAt);
    if (Number.isNaN(date.getTime())) return "Recently joined";

    return date.toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }, [loadingProfile, profile]);

  const displayName =
    (profile && "name" in profile && typeof profile.name === "string"
      ? profile.name
      : null) ||
    authUser?.displayName ||
    "Health Companion User";

  const displayEmail = authUser?.email || "Not available";

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#fff8fc_0%,#ffffff_38%,#fff6fb_100%)] px-4 py-6 md:px-8 md:py-10">
      <section className="mx-auto max-w-6xl space-y-4">
        <div className="overflow-hidden rounded-[32px] border border-pink-100/80 bg-[radial-gradient(circle_at_top_left,#fff1f7_0%,#ffffff_42%,#fff7fb_100%)] shadow-[0_18px_50px_rgba(236,72,153,0.08)]">
          <div className="grid gap-6 p-6 md:grid-cols-[1.3fr_0.7fr] md:p-8">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white/80 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-pink-600">
                <Sparkles size={14} />
                Personal profile
              </div>

              <div className="mt-5 flex items-start gap-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-pink-100 via-rose-50 to-white text-pink-600 shadow-sm">
                  <UserCircle2 size={42} />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-500">
                    Welcome back
                  </p>
                  <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                    {displayName}
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 md:text-base">
                    Manage your account, review your profile details, and keep your health space organized in one calm place.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
              <TopMetric
                label="Member since"
                value={joinedText}
                icon={<CalendarDays size={18} />}
              />
              <TopMetric
                label="Email status"
                value={authUser?.emailVerified ? "Verified" : "Pending"}
                icon={<ShieldCheck size={18} />}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="rounded-[30px] border border-pink-100 bg-white p-6 shadow-[0_12px_34px_rgba(15,23,42,0.05)]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink-500">
                    Account details
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    Personal information
                  </h2>
                </div>
                <div className="rounded-2xl bg-pink-50 p-3 text-pink-600">
                  <Mail size={18} />
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <InfoCard
                  label="Full name"
                  value={displayName}
                  subtext="Your profile display name"
                />
                <InfoCard
                  label="Email address"
                  value={displayEmail}
                  subtext="Primary signed-in account"
                />
                <InfoCard
                  label="Joined"
                  value={joinedText}
                  subtext="Account creation date"
                />
                <InfoCard
                  label="Authentication"
                  value={authUser ? "Active session" : "Signed out"}
                  subtext="Current access status"
                />
              </div>
            </div>

            <div className="rounded-[30px] border border-pink-100 bg-white p-6 shadow-[0_12px_34px_rgba(15,23,42,0.05)]">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink-500">
                Health space
              </p>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                Account overview
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
                This area can later show your cycle history, wellness streak, smart insights, and recent health activity once those sections are connected.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <SoftStat title="Cycle logs" value="Soon" tone="pink" />
                <SoftStat title="Wellness logs" value="Soon" tone="rose" />
                <SoftStat title="Smart insights" value="Soon" tone="violet" />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-[30px] border border-pink-100 bg-[linear-gradient(180deg,#fff7fb_0%,#ffffff_100%)] p-6 shadow-[0_12px_34px_rgba(15,23,42,0.05)]">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink-500">
                Account actions
              </p>
              <h2 className="mt-2 text-xl font-bold text-slate-900">
                Quick controls
              </h2>

              <div className="mt-5 space-y-3">
                <ActionRow
                  icon={<UserCircle2 size={18} />}
                  title="Profile identity"
                  description="Your account name and basic profile details."
                />
                <ActionRow
                  icon={<Mail size={18} />}
                  title="Email access"
                  description="Signed in with your active email account."
                />
                <ActionRow
                  icon={<HeartPulse size={18} />}
                  title="Health sync"
                  description="Your future logs and insights will appear here."
                />
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-pink-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-pink-300 hover:text-pink-600 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <LogOut size={18} />
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>

            <div className="rounded-[30px] border border-pink-100 bg-white p-6 shadow-[0_12px_34px_rgba(15,23,42,0.05)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-pink-500">
                    Summary
                  </p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    Profile snapshot
                  </h2>
                </div>
                <ChevronRight className="text-slate-300" size={18} />
              </div>

              <div className="mt-5 space-y-4">
                <SummaryRow label="Name" value={displayName} />
                <SummaryRow label="Email" value={displayEmail} />
                <SummaryRow label="Joined" value={joinedText} />
                <SummaryRow
                  label="Verification"
                  value={authUser?.emailVerified ? "Verified" : "Not verified"}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function TopMetric({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-[24px] border border-white/80 bg-white/80 px-4 py-4 shadow-sm backdrop-blur">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        <span className="rounded-xl bg-pink-50 p-2 text-pink-600">{icon}</span>
        {label}
      </div>
      <p className="mt-3 text-lg font-bold text-slate-900">{value}</p>
    </div>
  );
}

function InfoCard({
  label,
  value,
  subtext,
}: {
  label: string;
  value: string;
  subtext: string;
}) {
  return (
    <div className="rounded-[24px] border border-pink-100 bg-pink-50/50 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-base font-bold text-slate-900 break-words">
        {value}
      </p>
      <p className="mt-1 text-sm text-slate-500">{subtext}</p>
    </div>
  );
}

function SoftStat({
  title,
  value,
  tone,
}: {
  title: string;
  value: string;
  tone: "pink" | "rose" | "violet";
}) {
  const toneMap = {
    pink: "bg-pink-50 text-pink-700 border-pink-100",
    rose: "bg-rose-50 text-rose-700 border-rose-100",
    violet: "bg-violet-50 text-violet-700 border-violet-100",
  };

  return (
    <div className={`rounded-[22px] border p-4 ${toneMap[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em]">
        {title}
      </p>
      <p className="mt-2 text-xl font-bold">{value}</p>
    </div>
  );
}

function ActionRow({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-[22px] border border-pink-100 bg-white px-4 py-4">
      <div className="rounded-2xl bg-pink-50 p-3 text-pink-600">{icon}</div>
      <div>
        <p className="text-sm font-semibold text-slate-900">{title}</p>
        <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-900 text-right break-words">
        {value}
      </span>
    </div>
  );
}