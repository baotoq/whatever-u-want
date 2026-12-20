"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError, type Partner } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export function AuthGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const me = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api<{ partner: Partner }>("/api/auth/me"),
  });

  const unauthenticated = me.error instanceof ApiError && me.error.status === 401;
  useEffect(() => {
    if (unauthenticated) {
      router.replace("/signin");
    }
  }, [unauthenticated, router]);

  if (me.isPending || unauthenticated) {
    return <div className="flex flex-1 items-center justify-center text-muted-foreground">Đang tải...</div>;
  }
  if (me.isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3">
        <p>Không kết nối được.</p>
        <Button variant="outline" onClick={() => me.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  const signOut = async () => {
    await api("/api/auth/signout", { method: "POST" }).catch(() => undefined);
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
          <span className="text-sm text-muted-foreground">{me.data.partner.displayName}</span>
          <Button variant="ghost" size="icon" aria-label="Đăng xuất" onClick={signOut}>
            <LogOut />
          </Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col px-4 py-4">{children}</main>
    </div>
  );
}
