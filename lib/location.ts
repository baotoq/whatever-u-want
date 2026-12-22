import type { Point } from "@/lib/places";

export type Location = Point & { accuracy: number; at: number };

export class LocationError extends Error {
  constructor(readonly refused: boolean) {
    super(refused ? "refused" : "unavailable");
  }
}

const timeoutMs = 10_000;
const maximumAgeMs = 60_000;

export function locate(fresh = false): Promise<Location> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new LocationError(false));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) =>
        resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy, at: timestamp }),
      (error) => reject(new LocationError(error.code === error.PERMISSION_DENIED)),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: fresh ? 0 : maximumAgeMs },
    );
  });
}

export function locationMessage(error: unknown) {
  return error instanceof LocationError && error.refused
    ? "App chưa được xem vị trí. Bật trong cài đặt của trình duyệt, hoặc lọc theo khu vực nhé."
    : "Chưa tìm được bạn đang ở đâu.";
}
