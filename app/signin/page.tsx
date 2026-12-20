"use client";

import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api";
import { useOnline } from "@/lib/connectivity";
import { queryKeys } from "@/lib/query-keys";
import { hasPendingShare } from "@/lib/share";
import { sendPendingSignOut } from "@/lib/snapshot";

const timeFormat = new Intl.DateTimeFormat("vi-VN", { hour: "2-digit", minute: "2-digit" });

export default function SignInPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const online = useOnline();

  const form = useForm({
    defaultValues: { passcode: "" },
    validators: {
      onSubmitAsync: async ({ value }) => {
        try {
          await sendPendingSignOut();
          await api("/api/auth/signin", { method: "POST", body: value });
          return null;
        } catch (e) {
          if (e instanceof ApiError && e.code === "locked") {
            const retryAfter = (e.body as { retryAfter?: string }).retryAfter;
            const at = retryAfter ? timeFormat.format(new Date(retryAfter)) : "15 phút nữa";
            return `Sai quá nhiều lần. Thử lại lúc ${at}.`;
          }
          if (e instanceof ApiError && e.code === "invalid_credentials") {
            return "Sai passcode rồi.";
          }
          if (e instanceof ApiError && e.status === 0) {
            return "Cần có mạng để đăng nhập.";
          }
          return "Có lỗi xảy ra, thử lại sau.";
        }
      },
    },
    onSubmit: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.me });
      router.replace(hasPendingShare() ? "/places/new?from=share" : "/");
    },
  });

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold">Ăn gì cũng được 🙃</h1>
        <p className="text-muted-foreground">(trừ mấy chỗ đã chê)</p>
      </div>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <form.Field
          name="passcode"
          validators={{ onSubmit: ({ value }) => (value.length === 0 ? "Nhập passcode" : undefined) }}
        >
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Passcode</Label>
              <Input
                id={field.name}
                name={field.name}
                type="password"
                autoComplete="current-password"
                autoFocus
                className="h-12 text-base"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {!field.state.meta.isValid && (
                <p role="alert" className="text-sm text-destructive">
                  {field.state.meta.errors.join(", ")}
                </p>
              )}
            </div>
          )}
        </form.Field>

        <form.Subscribe selector={(s) => s.errorMap.onSubmit}>
          {(error) =>
            typeof error === "string" ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null
          }
        </form.Subscribe>

        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={isSubmitting || !online}>
              {isSubmitting ? "Đang vào..." : "Vào"}
            </Button>
          )}
        </form.Subscribe>
        {!online && <p className="text-center text-sm text-muted-foreground">Cần có mạng để đăng nhập.</p>}
      </form>
    </main>
  );
}
