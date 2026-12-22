import { api, type Partner } from "@/lib/api";

export type MealPhoto = { id: string; pickId: string; day: string; by: Partner };

export type ShrunkPhoto = { large: Blob; small: Blob; preview: string };

export class UnreadablePhotoError extends Error {}

const largeSide = 1600;
const smallSide = 320;
const maxLargeBytes = 500 * 1024;
const maxSmallBytes = 60 * 1024;
const uploadTimeoutMs = 30_000;

const unsent = new Map<string, ShrunkPhoto>();

export function photoUrl(id: string, size?: "small") {
  return `/api/photos/${id}${size ? `?size=${size}` : ""}`;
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

export function unsentPhoto(pickId: string) {
  return unsent.get(pickId);
}

export function dropUnsentPhoto(pickId: string) {
  const photo = unsent.get(pickId);
  if (photo) URL.revokeObjectURL(photo.preview);
  unsent.delete(pickId);
}

export function clearUnsentPhotos() {
  for (const pickId of [...unsent.keys()]) dropUnsentPhoto(pickId);
}

export function keepUnsentPhoto(pickId: string, photo: ShrunkPhoto) {
  dropUnsentPhoto(pickId);
  unsent.set(pickId, photo);
}

export function sendPhoto(pickId: string, photo: ShrunkPhoto): Promise<MealPhoto> {
  const form = new FormData();
  form.append("large", photo.large, "large.jpg");
  form.append("small", photo.small, "small.jpg");
  return api<MealPhoto>(`/api/picks/${pickId}/photo`, { method: "PUT", body: form, timeoutMs: uploadTimeoutMs });
}
