import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/connectivity";
import { useT } from "@/lib/i18n";
import { withKind, type Kind } from "@/lib/kinds";

const look = "h-12 rounded-full px-5 text-base shadow-lg";

export function AddPlaceButton({ kind }: { kind: Kind }) {
  const t = useT(kind);
  const online = useOnline();
  const content = (
    <>
      <Plus />
      {t.home.addPlace}
    </>
  );
  return online ? (
    <Button asChild size="lg" className={look}>
      <Link href={withKind("/places/new", kind)}>{content}</Link>
    </Button>
  ) : (
    <Button size="lg" disabled className={look}>
      {content}
    </Button>
  );
}
