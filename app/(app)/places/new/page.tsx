"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { PlaceForm } from "@/components/places/place-form";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { placeHref, type Place } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";

export default function NewPlacePage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Quay lại">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">Thêm quán</h1>
      </div>
      <PlaceForm
        submitLabel="Lưu quán"
        save={(input) => api<Place>("/api/places", { method: "POST", body: input })}
        onSaved={async (place) => {
          await queryClient.invalidateQueries({ queryKey: ["places"] });
          await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
          toast.success(`Đã lưu ${place.name}`);
          router.replace(placeHref(place.id));
        }}
      />
    </div>
  );
}
