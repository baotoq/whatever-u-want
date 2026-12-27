"use client";

import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function PlacePicture({ picture, className }: { picture: string | null | undefined; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (!picture || broken) return null;
  return (
    <Image
      unoptimized
      src={`${picture}?size=small`}
      alt=""
      width={80}
      height={80}
      className={cn("size-20 shrink-0 rounded-2xl bg-muted object-cover", className)}
      onError={() => setBroken(true)}
    />
  );
}
