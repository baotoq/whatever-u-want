"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { placeHref } from "@/lib/places";

export default function OldPlaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => {
    router.replace(placeHref(id));
  }, [id, router]);
  return <p className="text-muted-foreground">Đang mở...</p>;
}
