"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { shortDate } from "@/lib/history";
import { useT } from "@/lib/i18n";
import type { Messages } from "@/lib/messages";
import { photoUrl, type MealPhoto } from "@/lib/photos";

export function photoLabel(t: Messages, photo: MealPhoto, placeName: string) {
  return t.photos.label(placeName, shortDate(photo.day));
}

export function PhotoThumbnail({ photo, label, onOpen }: { photo: MealPhoto; label: string; onOpen: () => void }) {
  const [broken, setBroken] = useState(false);
  return (
    <button type="button" className="block size-24 overflow-hidden rounded-2xl bg-muted transition-opacity hover:opacity-80" onClick={onOpen}>
      {broken ? (
        <span className="flex size-full items-center justify-center text-muted-foreground">
          <ImageOff aria-hidden />
          <span className="sr-only">{label}</span>
        </span>
      ) : (
        <Image
          unoptimized
          src={photoUrl(photo.id, "small")}
          alt={label}
          width={96}
          height={96}
          className="size-full object-cover"
          onError={() => setBroken(true)}
        />
      )}
    </button>
  );
}

type PhotoDialogProps = {
  photo: MealPhoto;
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
};

export function PhotoDialog({ photo, label, open, onOpenChange, children }: PhotoDialogProps) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-w-full flex-col rounded-none sm:max-w-full">
        <DialogTitle className="pr-8">{shortDate(photo.day)}</DialogTitle>
        <DialogDescription>{t.photos.addedBy(photo.by.displayName)}</DialogDescription>
        <div className="relative min-h-0 flex-1">
          <Image unoptimized fill src={photoUrl(photo.id)} alt={label} className="object-contain" />
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
