"use client";

import { Suspense, FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  HeartPulse,
  Loader2,
  LogIn,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { loginUser, resendVerificationEmail } from "@/lib/auth";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const email = form.email.trim();
    const password = form.password;

    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter your password.");
      return;
    }

    try {
      setLoading(true);
      await loginUser(email, password);
      router.replace(redirectTo);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Unable to login right now.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setError("");
    setSuccess("");

    const email = form.email.trim();
    const password = form.password;

    if (!email) {
      setError("Please enter your email address first.");
      return;
    }

    if (!email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter your password first.");
      return;
    }

    try {
      setResending(true);

      await resendVerificationEmail(email, password);

      setSuccess(
        "A new verification email has been sent. Please check your inbox."
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to resend verification email.";

      setError(message);
    } finally {
      setResending(false);
    }
  };

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#fffafc_0%,#ffffff_40%,#fff7fb_100%)] px-6 py-14 md:px-10">
      <section className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.95fr_1fr]">
        <div className="rounded-[32px] border border-pink-100 bg-gradient-to-br from-slate-900 via-slate-800 to-fuchsia-700 p-8 text-white shadow-lg shadow-pink-100 md:p-10">
          <p className="inline-flex rounded-full bg-white/10 px-4 py-2 text-sm font-medium">
            Welcome back
          </p>

          <h1 className="mt-5 text-3xl font-bold">
            Continue tracking your health journey
          </h1>

          <div className="mt-8 space-y-4">
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
              <p className="font-semibold">Cycle timeline</p>
              <p className="mt-2 text-sm leading-7 text-white/80">
                Revisit logs, patterns, and symptom history in one place.
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
              <p className="font-semibold">Wellness records</p>
              <p className="mt-2 text-sm leading-7 text-white/80">
                Keep mood, sleep, hydration, and stress trends connected to
                your menstrual health journey.
              </p>
            </div>

            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
              <p className="font-semibold">Personalized insights</p>
              <p className="mt-2 text-sm leading-7 text-white/80">
                See smarter summaries and build healthier daily routines.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[32px] border border-pink-100 bg-white p-8 shadow-sm md:p-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-pink-50 px-4 py-2 text-sm font-semibold text-pink-700">
            <HeartPulse size={16} />
            Login to your account
          </div>

          <h2 className="mt-5 text-3xl font-bold text-slate-900 md:text-4xl">
            Access your private dashboard
          </h2>

          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-600 md:text-base">
            Login to view your cycle records, wellness logs, and personal
            insights securely.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }
                placeholder="Enter your email"
                className="w-full rounded-2xl border border-pink-100 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Password
                </label>

                <Link
                  href="/forgot-password"
                  className="text-sm font-semibold text-pink-600 transition hover:text-pink-700"
                >
                  Forgot password?
                </Link>
              </div>

              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    password: e.target.value,
                  }))
                }
                placeholder="Enter your password"
                className="w-full rounded-2xl border border-pink-100 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium leading-6 text-rose-700"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                role="status"
                className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-medium leading-6 text-emerald-700"
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || resending}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-pink-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-pink-200 transition hover:bg-pink-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Logging in...
                </>
              ) : (
                <>
                  <LogIn size={18} />
                  Login
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResendVerification}
              disabled={loading || resending}
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-pink-200 bg-pink-50 px-6 py-3.5 text-sm font-semibold text-pink-700 transition hover:bg-pink-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {resending ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Sending email...
                </>
              ) : (
                <>
                  <RefreshCw size={18} />
                  Resend verification email
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 text-center text-sm text-slate-500">
              <MailCheck size={16} />
              <span>
                Verify your email before accessing the dashboard.
              </span>
            </div>

            <p className="text-center text-sm text-slate-600">
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-semibold text-pink-600 transition hover:text-pink-700"
              >
                Sign up
              </Link>
            </p>
          </form>
        </div>
      </section>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-pink-50 px-6">
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2 size={18} className="animate-spin" />
            Loading login page...
          </div>
        </main>
      }
    >
      <LoginContent />
    </Suspense>
  );
}