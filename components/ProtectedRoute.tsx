"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { User } from "firebase/auth";
import { subscribeToAuth } from "@/lib/auth";

type ProtectedRouteProps = {
  children: React.ReactNode;
};

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  return (
    <Suspense fallback={<ProtectedRouteFallback />}>
      <ProtectedRouteInner>{children}</ProtectedRouteInner>
    </Suspense>
  );
}

function ProtectedRouteInner({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((currentUser) => {
      setUser(currentUser);
      setCheckingAuth(false);

      if (!currentUser) {
        const query = searchParams?.toString();
        const fullPath = query ? `${pathname}?${query}` : pathname;
        router.replace(`/login?redirect=${encodeURIComponent(fullPath)}`);
      }
    });

    return () => unsubscribe();
  }, [router, pathname, searchParams]);

  if (checkingAuth) {
    return <ProtectedRouteFallback />;
  }

  if (!user) {
    return null;
  }

  return <>{children}</>;
}

function ProtectedRouteFallback() {
  return (
    <main className="flex min-h-[60vh] items-center justify-center px-6">
      <div className="rounded-3xl border border-pink-100 bg-white px-8 py-6 text-center shadow-sm">
        <p className="text-lg font-semibold text-slate-900">
          Checking your session...
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Please wait while we securely load your account.
        </p>
      </div>
    </main>
  );
}