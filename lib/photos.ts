import { api, type Partner } from "@/lib/api";

export type MealPhoto = { id: string; pickId: string; day: string; by: Partner };

export type ShrunkPhoto = { large: Blob; small: Blob; preview: string };

export class UnreadablePhotoError extends Error {}

const largeSide = 1600;
const smallSide = 320;
const maxLargeBytes = 500 * 1024;
const maxSmallBytes = 60 * 1024;
export const uploadTimeoutMs = 30_000;

const unsent = new Map<string, ShrunkPhoto>();

export function photoUrl(id: string) {
  return `/api/photos/${id}`;
}

async function decode(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } catch {
    throw new UnreadablePhotoError();
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function draw(image: HTMLImageElement, side: number, qualities: number[], maxBytes: number): Promise<Blob> {
  const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new UnreadablePhotoError();
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of qualities) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= maxBytes) return blob;
  }
  throw new UnreadablePhotoError();
}

export async function shrinkPhoto(file: Blob): Promise<ShrunkPhoto> {
  const image = await decode(file);
  const large = await draw(image, largeSide, [0.8, 0.65, 0.5, 0.35], maxLargeBytes);
  const small = await draw(image, smallSide, [0.7, 0.5], maxSmallBytes);
  return { large, small, preview: URL.createObjectURL(small) };
}

export function unsentPhoto(path: string) {
  return unsent.get(path);
}

export function dropUnsentPhoto(path: string) {
  const photo = unsent.get(path);
  if (photo) URL.revokeObjectURL(photo.preview);
  unsent.delete(path);
}

export function clearUnsentPhotos() {
  for (const path of [...unsent.keys()]) dropUnsentPhoto(path);
}

export function keepUnsentPhoto(path: string, photo: ShrunkPhoto) {
  dropUnsentPhoto(path);
  unsent.set(path, photo);
}

export function photoForm(photo: ShrunkPhoto, key?: string) {
  const form = new FormData();
  form.append("large", photo.large, "large.jpg");
  form.append("small", photo.small, "small.jpg");
  if (key) form.append("key", key);
  return form;
}

export function sendPhoto(path: string, photo: ShrunkPhoto): Promise<unknown> {
  return api(path, { method: "PUT", body: photoForm(photo), timeoutMs: uploadTimeoutMs });
}
