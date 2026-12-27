"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, Download } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { toast } from "sonner";
import { RequiresConnection } from "@/components/requires-connection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { copyWhenReady, isApple, useShareKey, type ShareKey } from "@/lib/share-key";
import { currentDay, dayAndMonth, dayOf } from "@/lib/today";

const title = "Lưu từ nút Chia sẻ";
const subscribeNothing = () => () => {};
const time = new Intl.DateTimeFormat("vi-VN", { timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

export default function SharePage() {
  const apple = useSyncExternalStore(subscribeNothing, isApple, () => true);
  return (
    <RequiresConnection title={title}>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/" aria-label="Quay lại">
              <ArrowLeft />
            </Link>
          </Button>
          <h1 className="text-xl font-semibold">{title}</h1>
        </div>
        {apple ? <Setup /> : <p>Cái này chỉ có trên iPhone, iPad và Mac.</p>}
      </div>
    </RequiresConnection>
  );
}

function Setup() {
  const [secret, setSecret] = useState("");
  const queryClient = useQueryClient();
  const key = useShareKey();
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.shareKey });

  const copy = useMutation({
    mutationFn: async () => {
      const ready = secret
        ? Promise.resolve(secret)
        : api<{ secret: string }>("/api/share-key", { method: "POST" }).then((res) => res.secret);
      const copied = copyWhenReady(ready).then(
        () => true,
        () => false,
      );
      return { secret: await ready, copied: await copied };
    },
    onSuccess: (res) => {
      setSecret(res.secret);
      if (res.copied) toast.success("Đã chép khoá");
      else toast.error("Máy không cho chép, chép tay ở ô bên dưới nhé.");
      return refresh();
    },
    onError: () => toast.error("Không lấy được khoá, thử lại sau."),
  });

  const turnOff = useMutation({
    mutationFn: () => api<void>("/api/share-key", { method: "DELETE" }),
    onSuccess: () => {
      setSecret("");
      toast.success("Đã tắt, phím tắt trên máy hết dùng được");
      return refresh();
    },
    onError: () => toast.error("Không tắt được, thử lại sau."),
  });

  const on = key.data && !secret;
  return (
    <>
      <p className="text-muted-foreground">
        Đang xem TikTok hay Google Maps thì bấm Chia sẻ, chọn <b>Lưu quán</b> là xong. Khỏi copy link, khỏi mở app.
      </p>
      {key.data && (
        <div className="flex items-center gap-3 rounded-xl bg-primary-container text-on-primary-container p-3 text-sm">
          <p className="flex-1">{status(key.data)}</p>
          <Button variant="outline" className="h-10" disabled={turnOff.isPending} onClick={() => turnOff.mutate()}>
            Tắt
          </Button>
        </div>
      )}
      <ol className="space-y-5">
        <Step number={1} title="Chép khoá">
          <Button className="h-11 w-full" disabled={copy.isPending || key.isPending} onClick={() => copy.mutate()}>
            <Copy />
            {on ? "Chép khoá mới" : "Chép khoá"}
          </Button>
          {secret && (
            <Input readOnly aria-label="Khoá" value={secret} className="h-11" onFocus={(e) => e.target.select()} />
          )}
          <p>
            Khoá này của riêng bạn, chỉ dùng để thêm quán.
            {on && " Lấy khoá mới thì khoá đang dùng hết tác dụng."}
          </p>
        </Step>
        <Step number={2} title="Cài phím tắt">
          <Button variant="outline" className="h-11 w-full text-foreground" asChild>
            <a href="/luu-quan.shortcut">
              <Download />
              Mở phím tắt
            </a>
          </Button>
          <p>
            Bấm nút mở bằng Phím tắt, rồi bấm Thêm phím tắt. Xong mà app này đứng im thì vuốt tắt rồi mở lại.
          </p>
        </Step>
        <Step number={3} title="Dán khoá vào">
          <p>
            Trong app Phím tắt, bấm ••• ở Lưu quán, dán đè lên dòng <b>DÁN KHOÁ VÀO ĐÂY</b> rồi bấm Xong. Lần đầu dùng,
            iPhone hỏi thì bấm Luôn cho phép.
          </p>
        </Step>
      </ol>
    </>
  );
}

function Step({ number, title: name, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-2 text-sm text-muted-foreground">
        <h2 className="pt-0.5 text-base font-medium text-foreground">{name}</h2>
        {children}
      </div>
    </li>
  );
}

function status({ createdAt, lastUsedAt }: ShareKey) {
  const since = `Đang bật từ ${dayAndMonth(dayOf(createdAt))}`;
  if (!lastUsedAt) return `${since}, chưa dùng lần nào.`;
  const day = dayOf(lastUsedAt);
  const when = day === currentDay() ? `lúc ${time.format(new Date(lastUsedAt))}` : `hôm ${dayAndMonth(day)}`;
  return `${since}, dùng lần cuối ${when}.`;
}
