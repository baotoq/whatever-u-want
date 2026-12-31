"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { PlaceForm } from "@/components/places/place-form";
import { PlacePhotoField } from "@/components/places/place-photo-field";
import { api, ApiError } from "@/lib/api";
import { toBranchInputs, toPlaceBody } from "@/lib/branches";
import { useGoBack } from "@/lib/go-back";
import { useT } from "@/lib/i18n";
import { kindOf } from "@/lib/kinds";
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
    branches: toBranchInputs(place),
  };
}

export default function EditPlacePage() {
  const { id } = useParams<{ id: string }>();
  const goBack = useGoBack();
  const queryClient = useQueryClient();
  const place = useQuery({
    queryKey: queryKeys.place(id),
    queryFn: () => api<Place>(`/api/places/${encodeURIComponent(id)}`),
  });
  const kind = place.data ? kindOf(place.data) : "food";
  const t = useT(kind);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BackButton href={placeHref(id)} />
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
        <>
          <PlacePhotoField place={place.data} />
          <PlaceForm
            kind={kind}
            placeId={place.data.id}
            initial={toInput(place.data)}
            positionBy={place.data.position?.by?.displayName}
            submitLabel={t.form.editSubmit}
            save={(input) =>
              api<Place>(`/api/places/${place.data.id}`, {
                method: "PATCH",
                body: { ...toPlaceBody(input), priceBand: input.priceBand === "" ? null : input.priceBand },
              })
            }
            onSaved={async (saved) => {
              queryClient.setQueryData(queryKeys.place(saved.id), saved);
              await queryClient.invalidateQueries({ queryKey: ["places"] });
              await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
              toast.success(t.common.saved);
              goBack(placeHref(saved.id));
            }}
          />
        </>
      )}
    </div>
  );
}
