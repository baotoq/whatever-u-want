"use client";

import { useParams } from "next/navigation";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { CinemaForm } from "@/components/cinemas/cinema-form";
import { api, ApiError } from "@/lib/api";
import { cinemaHref, cinemaPath, useCinema, useStoreCinema, type Cinema } from "@/lib/cinemas";
import { useGoBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";

export default function EditCinemaPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const goBack = useGoBack();
  const store = useStoreCinema();
  // Saving replaces the whole description, so the form starts from what the other partner may just have changed.
  const cinema = useCinema(id, "always");
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BackButton href={cinemaHref(id)} />
        <h1 className="text-xl font-semibold">{t.cinemas.edit}</h1>
      </div>
      {cinema.data && cinema.isFetchedAfterMount ? (
        <CinemaForm
          cinemaId={id}
          initial={{
            name: cinema.data.name,
            area: cinema.data.area,
            mapsUrl: cinema.data.mapsUrl,
            traits: cinema.data.traits,
            note: cinema.data.note,
          }}
          submitLabel={t.form.editSubmit}
          save={(input) => api<Cinema>(cinemaPath(id), { method: "PUT", body: input })}
          onSaved={(saved) => {
            void store(saved);
            toast.success(t.common.saved);
            goBack(cinemaHref(id));
          }}
        />
      ) : cinema.isFetching ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : (
        <p>{cinema.error instanceof ApiError && cinema.error.status === 404 ? t.cinemas.gone : t.common.loadFailed}</p>
      )}
    </div>
  );
}
