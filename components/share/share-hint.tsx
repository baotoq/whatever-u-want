import { Share } from "lucide-react";
import Link from "next/link";
import { useT } from "@/lib/i18n";
import { isApple, useShareKey } from "@/lib/share-key";

export function ShareHint() {
  const t = useT();
  const apple = isApple();
  const key = useShareKey(apple);
  if (!apple || key.data === undefined) return null;
  return (
    <Link
      href="/share"
      className="flex items-center gap-2 text-sm text-muted-foreground underline underline-offset-4"
    >
      <Share className="size-4 shrink-0" />
      {key.data ? t.share.hintOn : t.share.hintOff}
    </Link>
  );
}
