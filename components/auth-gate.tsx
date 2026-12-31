"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { LanguageButton } from "@/components/language-button";
import { OfflineBanner } from "@/components/offline-banner";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Partner } from "@/lib/api";
import { dropAllDrafts } from "@/lib/draft";
import { useT } from "@/lib/i18n";
import { clearUnsentPhotos } from "@/lib/photos";
import { clearUnsentPictures } from "@/lib/place-pictures";
import { clearPickerState } from "@/lib/picker-round";
import { queryKeys } from "@/lib/query-keys";
import { clearSnapshot, setSignOutPending, signOutPending, useSnapshot } from "@/lib/snapshot";

export function AuthGate({ children }: { children: ReactNode }) {
  const t = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const pendingSignOut = signOutPending();
  const snapshot = useSnapshot();
  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api<{ partner: Partner; sessionExpiresAt: string }>("/api/auth/me"),
    enabled: !pendingSignOut,
  });

  const unauthenticated = pendingSignOut || (me.error instanceof ApiError && me.error.status === 401);
  useEffect(() => {
    if (unauthenticated) {
      clearSnapshot();
      clearPickerState();
      clearUnsentPhotos();
      clearUnsentPictures();
      router.replace("/signin");
    }
  }, [unauthenticated, router]);

  const unreachable = me.error instanceof ApiError && me.error.status === 0;
  const partner = me.data?.partner ?? (unreachable || me.isPending ? snapshot?.partner : undefined);

  if (unauthenticated || (!partner && me.isPending)) {
    return <div className="flex flex-1 items-center justify-center text-muted-foreground">{t.common.loading}</div>;
  }
  if (!partner && unreachable) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-4xl">📵</p>
        <p>{t.offline.noData}</p>
        <Button variant="outline" onClick={() => me.refetch()}>
          {t.common.retry}
        </Button>
      </div>
    );
  }
  if (!partner) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3">
        <p>{t.offline.cannotConnect}</p>
        <Button variant="outline" onClick={() => me.refetch()}>
          {t.common.retry}
        </Button>
      </div>
    );
  }

  const signOut = async () => {
    try {
      await api("/api/auth/signout", { method: "POST" });
    } catch (e) {
      if (e instanceof ApiError && e.status === 0) setSignOutPending(true);
    }
    clearSnapshot();
    clearPickerState();
    clearUnsentPhotos();
    clearUnsentPictures();
    dropAllDrafts();
    queryClient.clear();
    router.replace("/signin");
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-1 flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-background/95 px-4 py-3 backdrop-blur">
        <Link href="/" className="text-lg font-semibold">
          Ăn gì cũng được 🙃
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">{partner.displayName}</span>
          <LanguageButton />
          <Button variant="ghost" size="icon" aria-label={t.auth.signOut} data-leaves onClick={signOut}>
            <LogOut />
          </Button>
        </div>
      </header>
      <OfflineBanner />
      <main className="flex flex-1 flex-col px-4 py-4">{children}</main>
    </div>
  );
}
