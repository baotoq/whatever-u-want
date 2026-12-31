import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { kindOf, kindOptions, type Kind } from "@/lib/kinds";
import { lookupFailure } from "@/lib/maps-lookup";
import type { PlaceInput } from "@/lib/places";
import {
  applyTikTok,
  findTikTokLink,
  lookupTikTokLink,
  type LinkField,
  type TikTokFilled,
  type TikTokLookup,
} from "@/lib/tiktok-lookup";

const typingDelayMs = 600;

export type TikTokState =
  | { kind: "idle" }
  | { kind: "loading"; field: LinkField }
  | { kind: "done"; field: LinkField; result: TikTokLookup; shortened: boolean }
  | { kind: "failed"; field: LinkField; message: string };

type Options = {
  kind: Kind;
  placeId?: string;
  initial: PlaceInput;
  read: () => PlaceInput;
  write: (values: PlaceInput) => void;
};

export function useTikTokLookup({ kind, placeId, initial, read: values, write }: Options) {
  const t = useT(kind);
  const [state, setState] = useState<TikTokState>({ kind: "idle" });
  const [filled, setFilled] = useState<TikTokFilled>({ tags: [] });
  const latestFilled = useRef(filled);
  const handled = useRef<Record<LinkField, string | null>>({
    mapsUrl: findTikTokLink(initial.mapsUrl),
    note: findTikTokLink(initial.note),
  });
  const running = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function remember(next: TikTokFilled) {
    latestFilled.current = next;
    setFilled(next);
  }

  function cancel() {
    clearTimeout(timer.current);
    running.current++;
  }

  async function run(field: LinkField) {
    const link = findTikTokLink(values()[field]);
    if (!link) return;
    cancel();
    const id = running.current;
    handled.current[field] = link;
    setState({ kind: "loading", field });
    try {
      const read = await lookupTikTokLink(link, placeId);
      const result = {
        ...read,
        matches: read.matches.filter((m) => kindOf(m) === kind),
        // The word lists are about food.
        ...(kindOptions[kind].meals ? {} : { tags: [], dishes: null }),
      };
      if (running.current !== id) return;
      if (result.reason === "unreachable" || result.reason === "not_a_post") {
        setState({ kind: "done", field, result, shortened: false });
        return;
      }
      const applied = applyTikTok(values(), latestFilled.current, result, field, link);
      handled.current = {
        mapsUrl: findTikTokLink(applied.values.mapsUrl),
        note: findTikTokLink(applied.values.note),
      };
      remember(applied.filled);
      write(applied.values);
      setState({ kind: "done", field, result, shortened: applied.shortened });
    } catch (e) {
      if (running.current === id) setState({ kind: "failed", field, message: lookupFailure(t, e) });
    }
  }

  function onFieldChange(field: LinkField, value: string, pasted: boolean) {
    const link = findTikTokLink(value);
    if (link === handled.current[field]) return;
    cancel();
    handled.current[field] = link;
    setState({ kind: "idle" });
    if (!link) return;
    if (pasted) {
      void run(field);
    } else {
      timer.current = setTimeout(() => void run(field), typingDelayMs);
    }
  }

  function onTagsChange(tags: string[]) {
    const current = latestFilled.current;
    remember({ ...current, tags: current.tags.filter((t) => tags.includes(t)) });
  }

  useEffect(() => {
    const field = (["mapsUrl", "note"] as const).find((f) => findTikTokLink(initial[f]));
    if (placeId === undefined && field) timer.current = setTimeout(() => void run(field), 0);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { state, filled, latestFilled, run, cancel, onFieldChange, onTagsChange };
}
