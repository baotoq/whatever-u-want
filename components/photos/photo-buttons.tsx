"use client";

import { Camera, Images } from "lucide-react";
import { useRef, type ChangeEvent, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type PhotoButtonsProps = {
  placeName: string;
  chooseText?: string;
  multiple?: boolean;
  disabled?: boolean;
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
  onFiles: (files: File[]) => void;
};

// Two inputs, because `capture` opens the camera at once and leaves no way to the library.
// Only touch screens get the camera: elsewhere browsers ignore `capture`.
export function PhotoButtons({ placeName, chooseText, multiple = false, disabled, size, className, onFiles }: PhotoButtonsProps) {
  const t = useT();
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);

  function onChange(e: ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (files.length > 0) onFiles(files);
  }

  const input = { type: "file", accept: "image/*", className: "hidden", onChange } as const;
  const button = { type: "button", variant: "outline", size, disabled } as const;

  return (
    <>
      <input ref={camera} {...input} capture="environment" aria-label={t.photos.shoot(placeName)} />
      <input ref={library} {...input} multiple={multiple} aria-label={t.photos.choose(placeName)} />
      <Button {...button} className={cn("hidden pointer-coarse:inline-flex", className)} onClick={() => camera.current?.click()}>
        <Camera />
        {t.photos.camera}
      </Button>
      <Button {...button} className={className} onClick={() => library.current?.click()}>
        <Images />
        {chooseText ?? t.photos.add}
      </Button>
    </>
  );
}
