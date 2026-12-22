"use client";

import { useForm, useStore } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AreaInput } from "@/components/places/area-input";
import { PlaceMatchWarning } from "@/components/places/place-match-warning";
import { TagPicker } from "@/components/places/tag-picker";
import { useTikTokLookup, type TikTokState } from "@/components/places/use-tiktok-lookup";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import {
  applyLookup,
  looksLikeMapsLink,
  lookupFailure,
  lookupMapsLink,
  type Filled,
  type MapsLookup,
} from "@/lib/maps-lookup";
import {
  isWebUrl,
  placeHref,
  limits,
  priceBandLabels,
  priceBands,
  statusLabels,
  type Duplicate,
  type Place,
  type PlaceInput,
  type Point,
} from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { findTikTokLink, type LinkField, type TikTokReason } from "@/lib/tiktok-lookup";
import { useDebouncedValue } from "@/lib/use-debounced-value";

const emptyInput: PlaceInput = {
  name: "",
  dishes: "",
  area: "",
  priceBand: "",
  mapsUrl: "",
  note: "",
  tags: [],
};

const noPrice = "none";

const lookupDelayMs = 600;

type LookupState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; result: MapsLookup }
  | { kind: "failed"; message: string };

const reasonMessages: Record<string, string> = {
  not_a_place: "Link này không trỏ tới một quán",
  unreachable: "Không đọc được link lúc này",
};

const tiktokMessages: Partial<Record<TikTokReason, string>> = {
  not_a_post: "Link này không trỏ tới một video",
  unreachable: "Không đọc được video này, vẫn lưu link được",
  no_caption: "Video này không có caption để đọc",
  nothing_found: "Không thấy tag, món hay khu vực trong caption",
};

const serverMessages: Record<string, string> = {
  required: "Không được để trống",
  too_long: "Dài quá rồi",
  invalid: "Không hợp lệ",
};

function maxLength(limit: number) {
  return ({ value }: { value: string }) =>
    value.trim().length > limit ? `Tối đa ${limit} ký tự` : undefined;
}

type PlaceFormProps = {
  placeId?: string;
  positionBy?: string;
  initial?: PlaceInput;
  submitLabel: string;
  save: (input: PlaceInput) => Promise<Place>;
  onSaved: (place: Place) => void;
  onValuesChange?: (values: PlaceInput) => void;
};

export function PlaceForm({ placeId, positionBy, initial = emptyInput, submitLabel, save, onSaved, onValuesChange }: PlaceFormProps) {
  const saved = useRef<Place | null>(null);
  const mapsPlaceId = useRef<string | undefined>(undefined);
  const mapsPosition = useRef<Point | null>(null);
  const [keepPosition, setKeepPosition] = useState(true);
  const filled = useRef<Filled>({});
  const lookupFor = useRef<string | null>(null);
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [lookup, setLookup] = useState<LookupState>({ kind: "idle" });
  const write = useCanWrite();

  useEffect(() => () => clearTimeout(lookupTimer.current), []);

  const form = useForm({
    defaultValues: initial,
    validators: {
      onSubmitAsync: async ({ value }) => {
        lookupFor.current = null;
        clearTimeout(lookupTimer.current);
        tiktok.cancel();
        try {
          saved.current = await save({
            ...value,
            mapsPlaceId: mapsPlaceId.current,
            position: mapsPosition.current,
            ...(placeId ? { dropPosition: !keepPosition } : {}),
          });
          return null;
        } catch (e) {
          if (e instanceof ApiError && e.code === "validation_failed") {
            const fields = Object.fromEntries(
              Object.entries(e.fields).map(([field, code]) => [field, serverMessages[code] ?? code]),
            );
            return { form: "Kiểm tra lại mấy ô bị đánh dấu.", fields };
          }
          return "Có lỗi xảy ra, thử lại sau.";
        }
      },
    },
    onSubmit: () => {
      if (saved.current) {
        onSaved(saved.current);
      }
    },
  });

  const tiktok = useTikTokLookup({
    placeId,
    initial,
    read: () => form.state.values,
    write: (next) => {
      for (const field of ["name", "dishes", "area", "mapsUrl", "note"] as const) {
        if (next[field] !== form.getFieldValue(field)) form.setFieldValue(field, next[field]);
      }
      form.setFieldValue("tags", next.tags);
    },
  });

  function isFromLink(field: "name" | "dishes" | "area" | "note", value: string) {
    return value !== "" && tiktok.filled[field] === value;
  }

  function tiktokSection(field: LinkField, value: string) {
    const { state } = tiktok;
    const active = state.kind !== "idle" && state.field === field;
    const loading = state.kind === "loading";
    return (
      <>
        {placeId && findTikTokLink(value) && !loading && (
          <Button type="button" variant="outline" size="sm" onClick={() => void tiktok.run(field)}>
            Lấy từ link
          </Button>
        )}
        {active && <TikTokStatus state={state} />}
        {active && state.kind === "done" && state.result.matches.length > 0 && (
          <PlaceMatchWarning title="Video này lưu ở quán khác rồi" matches={state.result.matches} />
        )}
      </>
    );
  }

  const name = useStore(form.store, (s) => s.values.name);
  const debouncedName = useDebouncedValue(name.trim(), 400);
  const duplicates = useQuery({
    queryKey: queryKeys.checkName(debouncedName),
    queryFn: () =>
      api<{ duplicates: Duplicate[] }>(`/api/places/check-name?name=${encodeURIComponent(debouncedName)}`),
    enabled: debouncedName !== "" && (placeId === undefined || debouncedName !== initial.name.trim()),
    select: (data) => data.duplicates.filter((d) => d.id !== placeId),
  });

  async function runLookup(text: string) {
    lookupFor.current = text;
    setLookup({ kind: "loading" });
    try {
      const result = await lookupMapsLink(text, placeId);
      if (lookupFor.current !== text) return;
      if (result.link && result.link !== text) {
        lookupFor.current = result.link;
        form.setFieldValue("mapsUrl", result.link);
      }
      mapsPlaceId.current = result.mapsPlaceId ?? undefined;
      mapsPosition.current = result.position;
      const current = { name: form.getFieldValue("name"), area: form.getFieldValue("area") };
      const replaceable = { ...filled.current };
      for (const field of ["name", "area"] as const) {
        if (result[field] && tiktok.latestFilled.current[field] === current[field]) replaceable[field] = current[field];
      }
      const { values, filled: nextFilled } = applyLookup(current, replaceable, result);
      filled.current = nextFilled;
      if (values.name !== form.getFieldValue("name")) form.setFieldValue("name", values.name);
      if (values.area !== form.getFieldValue("area")) form.setFieldValue("area", values.area);
      setLookup({ kind: "done", result });
    } catch (e) {
      if (lookupFor.current !== text) return;
      setLookup({ kind: "failed", message: lookupFailure(e) });
    }
  }

  const values = useStore(form.store, (s) => s.values);
  useEffect(() => {
    onValuesChange?.(values);
  }, [values, onValuesChange]);

  const lookedUpOnOpen = useRef(false);
  useEffect(() => {
    if (lookedUpOnOpen.current || placeId !== undefined || !looksLikeMapsLink(initial.mapsUrl)) return;
    lookedUpOnOpen.current = true;
    void runLookup(initial.mapsUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onMapsChange(value: string, pasted: boolean) {
    clearTimeout(lookupTimer.current);
    mapsPlaceId.current = undefined;
    mapsPosition.current = null;
    lookupFor.current = null;
    setLookup({ kind: "idle" });
    if (!looksLikeMapsLink(value)) return;
    if (pasted) {
      void runLookup(value);
    } else {
      lookupTimer.current = setTimeout(() => void runLookup(value), lookupDelayMs);
    }
  }

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <form.Field
        name="name"
        validators={{
          onBlur: maxLength(limits.name),
          onSubmit: ({ value }) => (value.trim() === "" ? "Nhập tên quán" : undefined),
        }}
      >
        {(field) => (
          <div className="space-y-2">
            <FieldLabel htmlFor={field.name} fromLink={isFromLink("name", field.state.value)}>Tên quán *</FieldLabel>
            <Input
              id={field.name}
              autoFocus
              autoComplete="off"
              className="h-11 text-base"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              aria-invalid={!field.state.meta.isValid}
            />
            <FieldError errors={field.state.meta.errors} />
            {duplicates.data && duplicates.data.length > 0 && (
              <div role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                <p>Hình như lưu rồi nè:</p>
                <ul className="mt-1 list-disc pl-5">
                  {duplicates.data.map((d) => (
                    <li key={d.id}>
                      <Link href={placeHref(d.id)} className="underline" target="_blank">
                        {d.name}
                      </Link>{" "}
                      ({d.removedAt ? "đã xoá" : statusLabels[d.status]})
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs">Vẫn lưu được nếu là quán khác.</p>
              </div>
            )}
          </div>
        )}
      </form.Field>

      <form.Field name="dishes" validators={{ onBlur: maxLength(limits.dishes) }}>
        {(field) => (
          <div className="space-y-2">
            <FieldLabel htmlFor={field.name} fromLink={isFromLink("dishes", field.state.value)}>Món</FieldLabel>
            <Input
              id={field.name}
              placeholder="vd: phở tái lăn"
              className="h-11 text-base"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              aria-invalid={!field.state.meta.isValid}
            />
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <div className="grid grid-cols-2 gap-3">
        <form.Field name="area" validators={{ onBlur: maxLength(limits.area) }}>
          {(field) => (
            <div className="space-y-2">
              <FieldLabel htmlFor={field.name} fromLink={isFromLink("area", field.state.value)}>Khu vực</FieldLabel>
              <AreaInput
                id={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={field.handleChange}
                invalid={!field.state.meta.isValid}
              />
              <FieldError errors={field.state.meta.errors} />
            </div>
          )}
        </form.Field>

        <form.Field name="priceBand">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Giá / người</Label>
              <Select
                value={field.state.value === "" ? noPrice : field.state.value}
                onValueChange={(v) => field.handleChange(v === noPrice ? "" : (v as PlaceInput["priceBand"]))}
              >
                <SelectTrigger id={field.name} className="h-11! w-full text-base" aria-invalid={!field.state.meta.isValid}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={noPrice}>Chưa biết</SelectItem>
                  {priceBands.map((band) => (
                    <SelectItem key={band} value={band}>
                      {priceBandLabels[band]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError errors={field.state.meta.errors} />
            </div>
          )}
        </form.Field>
      </div>

      <form.Field name="tags">
        {(field) => (
          <div className="space-y-2">
            <FieldLabel htmlFor={field.name} fromLink={tiktok.filled.tags.length > 0} detail={tiktok.filled.tags.join(", ")}>
              Tag
            </FieldLabel>
            <TagPicker id={field.name} value={field.state.value} onChange={(tags) => {
                tiktok.onTagsChange(tags);
                field.handleChange(tags);
              }} onBlur={field.handleBlur} />
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.Field
        name="mapsUrl"
        validators={{
          onBlur: ({ value }) => {
            const v = value.trim();
            if (v === "") return undefined;
            if (v.length > limits.mapsUrl) return `Tối đa ${limits.mapsUrl} ký tự`;
            return isWebUrl(v) ? undefined : "Link phải bắt đầu bằng http:// hoặc https://";
          },
        }}
      >
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor={field.name}>Link Google Maps</Label>
            <Input
              id={field.name}
              type="url"
              inputMode="url"
              placeholder="https://maps.app.goo.gl/..."
              className="h-11 text-base"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => {
                field.handleChange(e.target.value);
                onMapsChange(e.target.value, isPaste(e.nativeEvent));
                tiktok.onFieldChange("mapsUrl", e.target.value, isPaste(e.nativeEvent));
              }}
              aria-invalid={!field.state.meta.isValid}
            />
            <FieldError errors={field.state.meta.errors} />
            {placeId && looksLikeMapsLink(field.state.value) && lookup.kind !== "loading" && (
              <Button type="button" variant="outline" size="sm" onClick={() => void runLookup(field.state.value.trim())}>
                Lấy từ link
              </Button>
            )}
            {positionBy && field.state.value.trim() !== initial.mapsUrl && (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="keep-position"
                  checked={keepPosition}
                  onCheckedChange={(checked) => setKeepPosition(checked === true)}
                />
                <Label htmlFor="keep-position" className="font-normal">
                  Giữ vị trí {positionBy} đã đặt
                </Label>
              </div>
            )}
            <LookupStatus state={lookup} />
            {lookup.kind === "done" && lookup.result.matches.length > 0 && (
              <PlaceMatchWarning title="Quán này có trong danh sách rồi" matches={lookup.result.matches} />
            )}
            {tiktokSection("mapsUrl", field.state.value)}
          </div>
        )}
      </form.Field>

      <form.Field name="note" validators={{ onBlur: maxLength(limits.note) }}>
        {(field) => (
          <div className="space-y-2">
            <FieldLabel htmlFor={field.name} fromLink={isFromLink("note", field.state.value)}>Ghi chú</FieldLabel>
            <Textarea
              id={field.name}
              rows={3}
              className="text-base"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => {
                field.handleChange(e.target.value);
                tiktok.onFieldChange("note", e.target.value, isPaste(e.nativeEvent));
              }}
              aria-invalid={!field.state.meta.isValid}
            />
            <FieldError errors={field.state.meta.errors} />
            {tiktokSection("note", field.state.value)}
          </div>
        )}
      </form.Field>

      <form.Subscribe selector={(s) => s.errorMap.onSubmit}>
        {(error) =>
          typeof error === "string" ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null
        }
      </form.Subscribe>

      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={isSubmitting || write.disabled}>
            {isSubmitting ? "Đang lưu..." : submitLabel}
          </Button>
        )}
      </form.Subscribe>
      {write.reason && <p className="text-center text-sm text-muted-foreground">{write.reason}</p>}
    </form>
  );
}

function isPaste(event: Event) {
  return (event as InputEvent).inputType === "insertFromPaste";
}

type FieldLabelProps = { htmlFor: string; fromLink: boolean; detail?: string; children: ReactNode };

function FieldLabel({ htmlFor, fromLink, detail, children }: FieldLabelProps) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <Label htmlFor={htmlFor}>{children}</Label>
      {fromLink && (
        <span className="truncate text-xs leading-none text-muted-foreground">{detail ? `từ link: ${detail}` : "từ link"}</span>
      )}
    </div>
  );
}

function TikTokStatus({ state }: { state: TikTokState }) {
  const messages: string[] = [];
  if (state.kind === "loading") messages.push("Đang đọc link TikTok…");
  if (state.kind === "failed") messages.push(state.message);
  if (state.kind === "done") {
    const reason = state.result.reason && tiktokMessages[state.result.reason];
    if (reason) messages.push(reason);
    if (state.result.areasFound.length > 0) {
      messages.push(`Caption nhắc nhiều khu vực: ${state.result.areasFound.join(", ")}`);
    }
    if (state.shortened) messages.push("Caption dài quá nên đã rút gọn");
  }
  if (messages.length === 0) return null;
  return (
    <p role="status" className="text-sm text-muted-foreground">
      {messages.join(". ")}
    </p>
  );
}

function LookupStatus({ state }: { state: LookupState }) {
  let message: string | undefined;
  if (state.kind === "loading") message = "Đang đọc link…";
  if (state.kind === "failed") message = state.message;
  if (state.kind === "done" && state.result.reason) message = reasonMessages[state.result.reason];
  if (!message) return null;
  return (
    <p role="status" className="text-sm text-muted-foreground">
      {message}
    </p>
  );
}

function FieldError({ errors }: { errors: unknown[] }) {
  const messages = errors.filter((e): e is string => typeof e === "string" && e !== "");
  if (messages.length === 0) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {messages.join(", ")}
    </p>
  );
}
