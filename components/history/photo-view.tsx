"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { shortDate } from "@/lib/history";
import type { Messages } from "@/lib/messages";
import type { MealPhoto } from "@/lib/photos";
import { cn } from "@/lib/utils";

export function photoLabel(t: Messages, photo: MealPhoto, placeName: string) {
  return t.photos.label(placeName, shortDate(photo.day));
}

type PhotoThumbnailProps = { src: string; label: string; className?: string; onOpen: () => void };

export function PhotoThumbnail({ src, label, className, onOpen }: PhotoThumbnailProps) {
  const [broken, setBroken] = useState(false);
  return (
    <button
      type="button"
      className={cn("block size-24 overflow-hidden rounded-2xl bg-muted transition-opacity hover:opacity-80", className)}
      onClick={onOpen}
    >
      {broken ? (
        <span className="flex size-full items-center justify-center text-muted-foreground">
          <ImageOff aria-hidden />
          <span className="sr-only">{label}</span>
        </span>
      ) : (
        <Image
          unoptimized
          src={`${src}?size=small`}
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
  src: string;
  title: string;
  description: string;
  label: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: ReactNode;
};

export function PhotoDialog({ src, title, description, label, open, onOpenChange, children }: PhotoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-dvh max-w-full flex-col rounded-none sm:max-w-full">
        <DialogTitle className="pr-8">{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <div className="relative min-h-0 flex-1">
          <Image unoptimized fill src={src} alt={label} className="object-contain" />
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
