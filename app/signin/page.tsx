"use client";

import { useForm } from "@tanstack/react-form";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { LanguageButton } from "@/components/language-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api";
import { useOnline } from "@/lib/connectivity";
import { useHydrated } from "@/lib/hydrated";
import { useT } from "@/lib/i18n";
import { formatDate } from "@/lib/messages";
import { queryKeys } from "@/lib/query-keys";
import { sendPendingSignOut } from "@/lib/snapshot";

export default function SignInPage() {
  const t = useT();
  const router = useRouter();
  const queryClient = useQueryClient();
  const online = useOnline();
  const hydrated = useHydrated();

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
            const at = retryAfter ? formatDate(t, retryAfter, { hour: "2-digit", minute: "2-digit" }) : null;
            return t.auth.locked(at);
          }
          if (e instanceof ApiError && e.code === "invalid_credentials") {
            return t.auth.wrongPasscode;
          }
          if (e instanceof ApiError && e.status === 0) {
            return t.auth.needsConnection;
          }
          return t.common.somethingWrong;
        }
      },
    },
    onSubmit: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.me });
      router.replace("/");
    },
  });

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-6 py-12">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold">Ăn gì cũng được 🙃</h1>
        <p className="text-muted-foreground">{t.auth.tagline}</p>
      </div>

      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          // The field is uncontrolled: React would empty it if someone types before the page is ready.
          form.setFieldValue("passcode", String(new FormData(e.currentTarget).get("passcode") ?? ""));
          void form.handleSubmit();
        }}
      >
        <form.Field
          name="passcode"
          validators={{ onSubmit: ({ value }) => (value.length === 0 ? t.auth.enterPasscode : undefined) }}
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
            <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={isSubmitting || !online || !hydrated}>
              {isSubmitting ? t.auth.signingIn : t.auth.signIn}
            </Button>
          )}
        </form.Subscribe>
        {!online && <p className="text-center text-sm text-muted-foreground">{t.auth.needsConnection}</p>}
      </form>
      <LanguageButton className="mx-auto h-10" />
    </main>
  );
}
