"use client";

import { Map, Tag } from "lucide-react";
import { Suspense } from "react";
import { BackButton } from "@/components/back-button";
import { AddPlaceButton } from "@/components/places/add-place-button";
import { PlaceList } from "@/components/places/place-list";
import { useT } from "@/lib/i18n";
import { withKind } from "@/lib/kinds";

const pages = [
  { href: withKind("/map", "shopping"), name: "map", icon: Map },
  { href: withKind("/tags", "shopping"), name: "tags", icon: Tag },
] as const;

export default function ShoppingPage() {
  const t = useT();
  return (
    <div className="flex flex-1 flex-col gap-3 pb-20">
      <div className="flex items-center gap-2">
        <BackButton />
        <h1 className="text-xl font-semibold">{t.outings.shopping}</h1>
      </div>
      <Suspense fallback={<p className="text-muted-foreground">{t.common.loading}</p>}>
        <PlaceList kind="shopping" pages={pages} />
      </Suspense>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2">
        <AddPlaceButton kind="shopping" />
      </div>
    </div>
  );
}
