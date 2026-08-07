import Link from "next/link";
import { Activity, CalendarDays, HeartPulse, LogIn, Sparkles, UserPlus } from "lucide-react";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/log-cycle", label: "Log Cycle" },
  { href: "/log-wellness", label: "Wellness" },
  { href: "/insights", label: "Insights" },
  { href: "/profile", label: "Profile" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-pink-100/80 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-10">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white shadow-lg shadow-pink-200">
            <HeartPulse size={22} />
          </div>

          <div>
            <p className="text-lg font-bold tracking-tight text-slate-900">
              Health Companion
            </p>
            <p className="text-xs font-medium text-pink-600">
              Menstrual wellness & insights
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 rounded-full border border-pink-100 bg-pink-50/70 px-3 py-2 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white hover:text-pink-600"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-pink-300 hover:text-pink-600"
          >
            <LogIn size={16} />
            Login
          </Link>

          <Link
            href="/signup"
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-200 transition hover:bg-pink-600"
          >
            <UserPlus size={16} />
            Sign Up
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/login"
            className="rounded-full border border-pink-200 bg-white p-2.5 text-slate-700"
          >
            <LogIn size={18} />
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-pink-600 p-2.5 text-white"
          >
            <UserPlus size={18} />
          </Link>
        </div>
      </div>

      <div className="border-t border-pink-100/70 bg-gradient-to-r from-pink-50 via-white to-rose-50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-6 py-3 text-sm text-slate-600 md:px-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm">
            <Sparkles size={14} className="text-pink-500" />
            Smart personalized insights
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm">
            <CalendarDays size={14} className="text-rose-500" />
            Cycle and symptom tracking
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-sm">
            <Activity size={14} className="text-fuchsia-500" />
            Wellness monitoring
          </div>
        </div>
      </div>
    </header>
  );
}