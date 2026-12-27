"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { onReconnect } from "@/lib/connectivity";
import { useLocale } from "@/lib/i18n";
import { refreshSnapshot, sendPendingSignOut } from "@/lib/snapshot";
import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10_000,
            refetchOnWindowFocus: true,
            retry: (count, error) =>
              !(error instanceof ApiError && error.status < 500) && count < 2,
          },
        },
      }),
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useFreshVersion();

  useEffect(() => {
    void sendPendingSignOut();
    return onReconnect(() => {
      void sendPendingSignOut().then(() => {
        void client.invalidateQueries();
        void refreshSnapshot(true);
      });
    });
  }, [client]);

  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster position="top-center" />
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools buttonPosition="bottom-left" />}
    </QueryClientProvider>
  );
}

// An installed app can stay open for days, so it looks for a new version each time it comes back.
// The new version starts on the next change of page, never in the middle of a form.
function useFreshVersion() {
  const pathname = usePathname();
  const outdated = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const worker = navigator.serviceWorker;
    const hadVersion = worker.controller !== null;
    const registered = worker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void registered.then((r) => r?.update()).catch(() => undefined);
    };
    const onNewVersion = () => {
      if (hadVersion) outdated.current = true;
    };
    document.addEventListener("visibilitychange", onVisible);
    worker.addEventListener("controllerchange", onNewVersion);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      worker.removeEventListener("controllerchange", onNewVersion);
    };
  }, []);

  useEffect(() => {
    if (outdated.current && navigator.onLine) window.location.reload();
  }, [pathname]);
}
