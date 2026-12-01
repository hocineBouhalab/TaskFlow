"use client";

import DashboardSidebar from "@/components/dashboard/sidebar";
import { authService } from "@/services/auth.service";
import useAuthStore from "@/stores/auth.store";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { Suspense, useEffect } from "react";

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, setUser, logoutState } = useAuthStore();
  const router = useRouter();
  const locale = useLocale();
  const isRtl = locale === "ar";

  useEffect(() => {
    let isMounted = true;

    if (!user) {
      authService
        .getCurrentUser()
        .then((userData) => {
          if (isMounted && userData) {
            setUser(userData);
          }
        })
        .catch(() => {
          if (isMounted && !isAuthenticated) {
            logoutState();
            router.push(`/${locale}/login`);
          }
        });
    }

    return () => {
      isMounted = false;
    };
  }, [user, isAuthenticated, setUser, logoutState, router, locale]);

  return (
    <div
      className={`min-h-screen bg-[#08090E] text-slate-100 flex flex-row ${isRtl ? "rtl" : "ltr"}`}
      dir={isRtl ? "rtl" : "ltr"}
    >
      <DashboardSidebar />
      <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090E] text-slate-100 flex items-center justify-center">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </Suspense>
  );
}
