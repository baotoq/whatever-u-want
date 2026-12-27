"use client";

import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { profileHref } from "@/lib/reviewers";

const embedOrigin = "https://www.tiktok.com";
const giveUpMs = 12_000;
const giveUpAfterLoadMs = 4_000;

export function CreatorEmbed({ handle }: { handle: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(0);
  const [gaveUp, setGaveUp] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // TikTok's page reports its height once the videos are there; an error page of theirs never does.
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== embedOrigin || e.source !== frame.current?.contentWindow) return;
      const { height: reported, link } = readMessage(e.data);
      if (typeof reported === "number" && reported > 0) setHeight(reported);
      const page = typeof link === "string" ? tiktokPage(link) : null;
      if (page) window.open(page, "_blank", "noopener");
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setGaveUp(true), loaded ? giveUpAfterLoadMs : giveUpMs);
    return () => clearTimeout(timer);
  }, [loaded]);

  const shown = height > 0;

  return (
    <div className="relative space-y-3">
      {!shown && !gaveUp && <p className="text-sm text-muted-foreground">Đang mở TikTok...</p>}
      {!shown && gaveUp && <p className="text-sm">TikTok chưa hiện được ở đây, bấm nút dưới để xem trên TikTok nhé.</p>}
      <iframe
        ref={frame}
        // TikTok's page sends messages only to a frame with this name prefix.
        name={`__tt_embed__${handle}`}
        title={`Video của @${handle} trên TikTok`}
        src={`${embedOrigin}/embed/@${handle}?lang=vi-VN`}
        sandbox="allow-popups allow-popups-to-escape-sandbox allow-scripts allow-same-origin"
        className={shown ? "block w-full rounded-2xl" : "invisible absolute w-full"}
        style={{ height }}
        onLoad={() => setLoaded(true)}
      />
      <Button asChild variant="outline" className="h-11 w-full">
        <a href={profileHref(handle)} target="_blank" rel="noopener noreferrer">
          <ExternalLink />
          Mở @{handle} trên TikTok
        </a>
      </Button>
    </div>
  );
}

function readMessage(data: unknown): { height?: unknown; link?: unknown } {
  try {
    return (JSON.parse(String(data)) as object | null) ?? {};
  } catch {
    return {};
  }
}

// On a phone, tapping a video asks this page to open an app redirect that carries the video's web address in `dl`.
// Only an address on TikTok itself is opened.
function tiktokPage(link: string) {
  if (!URL.canParse(link)) return null;
  const target = new URL(link).searchParams.get("dl") ?? link;
  if (!URL.canParse(target)) return null;
  const { origin, pathname } = new URL(target);
  return origin === embedOrigin ? origin + pathname : null;
}
