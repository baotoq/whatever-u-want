"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { PlaceForm } from "@/components/places/place-form";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { placeHref, type Place, type PlaceInput } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

function toInput(place: Place): PlaceInput {
  return {
    name: place.name,
    dishes: place.dishes,
    area: place.area,
    priceBand: place.priceBand ?? "",
    mapsUrl: place.mapsUrl,
    note: place.note,
    tags: place.tags.map((t) => t.name),
  };
}

export default function EditPlacePage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const place = useQuery({
    queryKey: queryKeys.place(id),
    queryFn: () => api<Place>(`/api/places/${encodeURIComponent(id)}`),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href={placeHref(id)} aria-label={t.common.back}>
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">{t.form.editTitle}</h1>
      </div>
      {place.isPending ? (
        <p className="text-muted-foreground">{t.common.loading}</p>
      ) : place.isError || place.data.removedAt ? (
        <p>
          {place.error instanceof ApiError && place.error.status === 404
            ? t.form.notFound
            : place.data?.removedAt
              ? t.form.removed
              : t.common.loadFailed}
        </p>
      ) : (
        <PlaceForm
          placeId={place.data.id}
          initial={toInput(place.data)}
          positionBy={place.data.position?.by?.displayName}
          submitLabel={t.form.editSubmit}
          save={(input) =>
            api<Place>(`/api/places/${place.data.id}`, {
              method: "PATCH",
              body: { ...input, priceBand: input.priceBand === "" ? null : input.priceBand },
            })
          }
          onSaved={async (saved) => {
            queryClient.setQueryData(queryKeys.place(saved.id), saved);
            await queryClient.invalidateQueries({ queryKey: ["places"] });
            await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
            toast.success(t.common.saved);
            router.replace(placeHref(saved.id));
          }}
        />
      )}
    </div>
  );
}
