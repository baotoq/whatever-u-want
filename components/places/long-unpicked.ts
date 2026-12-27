import type { Messages } from "@/lib/messages";
import type { LongUnpicked } from "@/lib/places";

export function longUnpickedLabel(t: Messages, gap: LongUnpicked) {
  return t.place.longUnpicked(gap.neverPicked ? null : gap.days);
}
