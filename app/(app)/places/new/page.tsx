"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { toast } from "sonner";
import { BackButton } from "@/components/back-button";
import { PlaceForm } from "@/components/places/place-form";
import { api } from "@/lib/api";
import { toPlaceBody } from "@/lib/branches";
import { useT } from "@/lib/i18n";
import { kindFromParams, kindOptions } from "@/lib/kinds";
import { placeHref, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

export default function NewPlacePage() {
  const t = useT();
  return (
    <Suspense fallback={<p className="text-muted-foreground">{t.common.loading}</p>}>
      <NewPlace />
    </Suspense>
  );
}

function NewPlace() {
  const kind = kindFromParams(useSearchParams());
  const t = useT(kind);
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <BackButton href={kindOptions[kind].list} />
        <h1 className="text-xl font-semibold">{t.form.addTitle}</h1>
      </div>
      <PlaceForm
        key={kind}
        kind={kind}
        submitLabel={t.form.addSubmit}
        save={(input) => api<Place>("/api/places", { method: "POST", body: { ...toPlaceBody(input), kind } })}
        onSaved={async (place) => {
          await queryClient.invalidateQueries({ queryKey: ["places"] });
          await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
          toast.success(t.form.savedName(place.name));
          router.replace(placeHref(place.id));
        }}
      />
    </div>
  );
}
