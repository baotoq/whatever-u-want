"use client";

import { useState, type ReactNode } from "react";
import { PhotoDialog, PhotoThumbnail } from "@/components/history/photo-view";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type PictureGalleryProps = {
  pictures: string[];
  placeName: string;
  size?: string;
  className?: string;
  actions?: (picture: string, close: () => void) => ReactNode;
  children?: ReactNode;
};

export function PictureGallery({ pictures, placeName, size, className, actions, children }: PictureGalleryProps) {
  const t = useT();
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setOpen(null);

  return (
    <ul aria-label={t.photos.gallery(placeName)} className={cn("flex gap-2", className)}>
      {pictures.map((picture, i) => {
        const label = t.photos.numbered(i + 1, pictures.length, placeName);
        return (
          <li key={picture} className="shrink-0">
            <PhotoThumbnail src={picture} label={label} className={size} onOpen={() => setOpen(picture)} />
            <PhotoDialog
              src={picture}
              title={placeName}
              description={t.photos.position(i + 1, pictures.length)}
              label={label}
              open={open === picture}
              onOpenChange={(next) => setOpen(next ? picture : null)}
            >
              {actions?.(picture, close)}
            </PhotoDialog>
          </li>
        );
      })}
      {children}
    </ul>
  );
}
