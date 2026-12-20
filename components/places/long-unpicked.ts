import type { LongUnpicked } from "@/lib/places";

export function longUnpickedLabel(gap: LongUnpicked) {
  return `Lâu rồi chưa ăn · ${gap.neverPicked ? "Chưa chốt lần nào" : `${gap.days} ngày`}`;
}
