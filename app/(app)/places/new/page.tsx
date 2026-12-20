"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { PlaceForm } from "@/components/places/place-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import { placeHref, type Place, type PlaceInput } from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import {
  clearDraft,
  clearPendingShare,
  parseShare,
  peekPendingShare,
  readDraft,
  saveDraft,
  type ShareValues,
} from "@/lib/share";

const emptyInput: PlaceInput = { name: "", dishes: "", area: "", priceBand: "", mapsUrl: "", note: "", tags: [] };

type Opened =
  | { kind: "ask"; draft: PlaceInput; shared: ShareValues }
  | { kind: "form"; initial: PlaceInput; shared?: ShareValues };

function fromShare(shared: ShareValues): Opened {
  return {
    kind: "form",
    initial: { ...emptyInput, name: shared.name, mapsUrl: shared.mapsUrl, note: shared.note },
    shared,
  };
}

function openForm(viaShare: boolean): Opened {
  const share = viaShare ? peekPendingShare() : null;
  const draft = viaShare ? readDraft() : null;
  const shared = share && parseShare(share);
  if (shared && draft) return { kind: "ask", draft, shared };
  if (shared) return fromShare(shared);
  return { kind: "form", initial: draft ?? emptyInput };
}

const subscribeNothing = () => () => {};

let draftClearTimer: ReturnType<typeof setTimeout> | undefined;

export default function NewPlacePage() {
  const onClient = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
  const loading = <p className="text-muted-foreground">Đang tải...</p>;
  return onClient ? (
    <Suspense fallback={loading}>
      <NewPlace />
    </Suspense>
  ) : (
    loading
  );
}

function NewPlace() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const viaShare = useSearchParams().get("from") === "share";
  const [opened, setOpened] = useState<Opened>(() => openForm(viaShare));

  useEffect(() => {
    clearTimeout(draftClearTimer);
    if (!viaShare) {
      clearPendingShare();
      clearDraft();
    }
    return () => {
      draftClearTimer = setTimeout(clearDraft, 0);
    };
  }, [viaShare]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Quay lại">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">Thêm quán</h1>
      </div>

      {opened.kind === "ask" && (
        <Dialog open>
          <DialogContent showCloseButton={false}>
            <DialogHeader>
              <DialogTitle>Thay bằng nội dung vừa share?</DialogTitle>
              <DialogDescription>Form đang có chữ bạn gõ dở. Chọn &ldquo;Không&rdquo; để giữ lại.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" className="h-11" onClick={() => {
                  clearPendingShare();
                  setOpened({ kind: "form", initial: opened.draft });
                }}>
                Không
              </Button>
              <Button className="h-11" onClick={() => setOpened(fromShare(opened.shared))}>
                Thay
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {opened.kind === "form" && (
        <>
          {opened.shared && <ShareNotice shared={opened.shared} />}
          <PlaceForm
            initial={opened.initial}
            submitLabel="Lưu quán"
            save={(input) => api<Place>("/api/places", { method: "POST", body: input })}
            onValuesChange={saveDraft}
            onSaved={async (place) => {
              clearDraft();
              clearPendingShare();
              await queryClient.invalidateQueries({ queryKey: ["places"] });
              await queryClient.invalidateQueries({ queryKey: queryKeys.tags });
              toast.success(`Đã lưu ${place.name}`);
              router.replace(placeHref(place.id));
            }}
          />
        </>
      )}
    </div>
  );
}

function ShareNotice({ shared }: { shared: ShareValues }) {
  return (
    <div role="status" className="space-y-1 rounded-lg border bg-muted p-3 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <Share2 className="size-4" />
        Từ nội dung được share
      </p>
      {shared.noLink && <p className="text-muted-foreground">Không thấy link nào, nội dung để trong ghi chú.</p>}
      {shared.truncated && <p className="text-muted-foreground">Đã rút gọn cho vừa.</p>}
    </div>
  );
}
