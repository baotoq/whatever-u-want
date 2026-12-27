"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { profileHref } from "@/lib/reviewers";

const scriptUrl = "https://www.tiktok.com/embed.js";
const giveUpMs = 12_000;

export function CreatorEmbed({ handle }: { handle: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");

  useEffect(() => {
    const target = box.current;
    if (!target) return;

    const quote = document.createElement("blockquote");
    quote.className = "tiktok-embed";
    quote.cite = profileHref(handle);
    quote.dataset.uniqueId = handle;
    quote.dataset.embedType = "creator";
    quote.style.cssText = "max-width: 720px; min-width: 288px; margin: 0;";
    quote.append(document.createElement("section"));
    target.replaceChildren(quote);

    const observer = new MutationObserver(() => {
      if (target.querySelector("iframe")) setState("shown");
    });
    observer.observe(target, { childList: true, subtree: true });

    // TikTok's script looks for embeds once, when it runs, so each profile needs a new run.
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.async = true;
    script.onerror = () => setState("failed");
    document.body.append(script);
    const timer = setTimeout(() => setState((s) => (s === "loading" ? "failed" : s)), giveUpMs);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
      script.remove();
      target.replaceChildren();
    };
  }, [handle]);

  return (
    <div className="space-y-3">
      {state === "loading" && <p className="text-sm text-muted-foreground">Đang mở TikTok...</p>}
      {state === "failed" && <p className="text-sm">TikTok chưa hiện được ở đây, bấm nút dưới để xem trên TikTok nhé.</p>}
      <div ref={box} className="overflow-hidden rounded-2xl" />
      <Button asChild variant="outline" className="h-11 w-full">
        <a href={profileHref(handle)} target="_blank" rel="noopener noreferrer">
          <ExternalLink />
          Mở @{handle} trên TikTok
        </a>
      </Button>
    </div>
  );
}
