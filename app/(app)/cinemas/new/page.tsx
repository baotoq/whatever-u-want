"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { CinemaForm } from "@/components/cinemas/cinema-form";
import { api } from "@/lib/api";
import { cinemaHref, useStoreCinema, type Cinema } from "@/lib/cinemas";
import { useT } from "@/lib/i18n";

export default function NewCinemaPage() {
  const t = useT();
  const router = useRouter();
  const store = useStoreCinema();
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BackButton href="/cinemas" />
        <h1 className="text-xl font-semibold">{t.cinemas.add}</h1>
      </div>
      <CinemaForm
        submitLabel={t.cinemas.save}
        save={(input) => api<Cinema>("/api/cinemas", { method: "POST", body: input })}
        onSaved={(cinema) => {
          void store(cinema);
          toast.success(t.form.savedName(cinema.name));
          router.replace(cinemaHref(cinema.id));
        }}
      />
    </div>
  );
}
