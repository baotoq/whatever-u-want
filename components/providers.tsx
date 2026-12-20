"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { useEffect, useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { onReconnect } from "@/lib/connectivity";
import { refreshSnapshot, sendPendingSignOut } from "@/lib/snapshot";
import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: ReactNode }) {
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
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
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
