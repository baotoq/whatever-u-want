"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useT } from "@/lib/i18n";
import { placeHref } from "@/lib/places";

export default function OldPlaceDetailPage() {
  const t = useT();
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => {
    router.replace(placeHref(id));
  }, [id, router]);
  return <p className="text-muted-foreground">{t.place.opening}</p>;
}
