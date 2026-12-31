"use client";

import { useForm, useStore } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AreaInput } from "@/components/places/area-input";
import { BranchFields } from "@/components/places/branch-fields";
import { DishPicker } from "@/components/places/dish-picker";
import { LeaveGuard } from "@/components/places/leave-guard";
import { PlaceMatchWarning } from "@/components/places/place-match-warning";
import { TagPicker } from "@/components/places/tag-picker";
import { useTikTokLookup, type TikTokState } from "@/components/places/use-tiktok-lookup";
import { SaveBar } from "@/components/save-bar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import { useCanWrite } from "@/lib/connectivity";
import { applyDraft, dropDraft, readDraft, sameInput, saveDraft, type Draft } from "@/lib/draft";
import { useT } from "@/lib/i18n";
import { kindOf, kindOptions, withKind, type Kind } from "@/lib/kinds";
import {
  applyLookup,
  looksLikeMapsLink,
  lookupFailure,
  lookupMapsLink,
  type Filled,
  type MapsLookup,
} from "@/lib/maps-lookup";
import type { Messages } from "@/lib/messages";
import {
  isWebUrl,
  placeHref,
  limits,
  priceBands,
  type Duplicate,
  type Place,
  type PlaceInput,
  type Point,
} from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
import { findTikTokLink, type LinkField } from "@/lib/tiktok-lookup";
import { useDebouncedValue } from "@/lib/use-debounced-value";

const emptyInput: PlaceInput = {
  name: "",
  dishes: "",
  area: "",
  priceBand: "",
  mapsUrl: "",
  note: "",
  tags: [],
  branches: [],
};

const noPrice = "none";

const lookupDelayMs = 600;

type LookupState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; result: MapsLookup }
  | { kind: "failed"; message: string };

function maxLength(t: Messages, limit: number) {
  return ({ value }: { value: string }) =>
    value.trim().length > limit ? t.common.maxCharacters(limit) : undefined;
}

type PlaceFormProps = {
  kind: Kind;
  placeId?: string;
  positionBy?: string;
  initial?: PlaceInput;
  submitLabel: string;
  save: (input: PlaceInput) => Promise<Place>;
  onSaved: (place: Place) => void;
};

export function PlaceForm({ kind, placeId, positionBy, initial = emptyInput, submitLabel, save, onSaved }: PlaceFormProps) {
  const t = useT(kind);
  const draftId = placeId ?? (kind === "food" ? undefined : `new-${kind}`);
  const formElement = useRef<HTMLFormElement>(null);
  const saved = useRef<Place | null>(null);
  const mapsPlaceId = useRef<string | undefined>(undefined);
  const mapsPosition = useRef<Point | null>(null);
  const [keepPosition, setKeepPosition] = useState(true);
  const filled = useRef<Filled>({});
  const lookupFor = useRef<string | null>(null);
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [lookup, setLookup] = useState<LookupState>({ kind: "idle" });
  const write = useCanWrite();
  const base = useRef(initial);
  const finished = useRef(false);
  const branchReading = useRef<Promise<unknown>>(Promise.resolve());
  const [restored, setRestored] = useState(false);

  useEffect(() => () => clearTimeout(lookupTimer.current), []);

  const form = useForm({
    defaultValues: initial,
    validators: {
      onSubmitAsync: async ({ value }) => {
        lookupFor.current = null;
        clearTimeout(lookupTimer.current);
        tiktok.cancel();
        await branchReading.current;
        try {
          saved.current = await save({
            ...value,
            branches: form.getFieldValue("branches"),
            mapsPlaceId: mapsPlaceId.current,
            position: mapsPosition.current,
            ...(placeId ? { dropPosition: !keepPosition } : {}),
          });
          finished.current = true;
          dropDraft(draftId);
          return null;
        } catch (e) {
          if (e instanceof ApiError && e.code === "validation_failed") {
            const fields = Object.fromEntries(
              Object.entries(e.fields).map(([field, code]) => [field, t.form.problems[code] ?? code]),
            );
            return { form: t.form.checkFields, fields };
          }
          return t.common.somethingWrong;
        }
      },
    },
    onSubmitInvalid: () => {
      requestAnimationFrame(() => formElement.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    },
    onSubmit: () => {
      if (saved.current) {
        onSaved(saved.current);
      }
    },
  });

  const tiktok = useTikTokLookup({
    kind,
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

  const isUnsaved = () => !finished.current && !sameInput(form.state.values, base.current);

  function currentDraft(): Draft {
    return {
      base: base.current,
      values: form.state.values,
      mapsPlaceId: mapsPlaceId.current,
      position: mapsPosition.current,
      keepPosition,
    };
  }

  function fill(draft: Draft) {
    clearTimeout(lookupTimer.current);
    lookupFor.current = null;
    setLookup({ kind: "idle" });
    tiktok.cancel();
    mapsPlaceId.current = draft.mapsPlaceId;
    mapsPosition.current = draft.position;
    setKeepPosition(draft.keepPosition);
    for (const field of Object.keys(draft.values) as (keyof PlaceInput)[]) form.setFieldValue(field, draft.values[field]);
  }

  function discardRestored() {
    const draft = currentDraft();
    fill({ base: base.current, values: base.current, position: null, keepPosition: true });
    setRestored(false);
    toast(t.form.draftDropped, {
      action: {
        label: t.common.undo,
        onClick: () => {
          fill(draft);
          setRestored(true);
        },
      },
    });
  }

  useEffect(() => {
    if (!form.state.isTouched) base.current = initial;
  }, [form, initial]);

  useEffect(() => {
    const draft = readDraft(draftId);
    if (!draft) return;
    const values = applyDraft(draft, base.current);
    if (sameInput(values, base.current)) return;
    fill({ ...draft, values });
    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const values = useStore(form.store, (s) => s.values);
  useEffect(() => {
    if (finished.current) return;
    if (isUnsaved()) saveDraft(draftId, currentDraft());
    else dropDraft(draftId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values, lookup, keepPosition, draftId]);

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
            {t.form.fillFromLink}
          </Button>
        )}
        {active && <TikTokStatus kind={kind} state={state} />}
        {active && state.kind === "done" && state.result.matches.length > 0 && (
          <PlaceMatchWarning title={t.form.videoSaved} matches={state.result.matches} />
        )}
      </>
    );
  }

  const name = useStore(form.store, (s) => s.values.name);
  const debouncedName = useDebouncedValue(name.trim(), 400);
  const duplicates = useQuery({
    queryKey: queryKeys.checkName(debouncedName, kind),
    queryFn: () =>
      api<{ duplicates: Duplicate[] }>(`/api/places/check-name?${new URLSearchParams({ name: debouncedName, kind })}`),
    enabled: debouncedName !== "" && (placeId === undefined || debouncedName !== initial.name.trim()),
    select: (data) => data.duplicates.filter((d) => d.id !== placeId),
  });

  async function runLookup(text: string) {
    lookupFor.current = text;
    setLookup({ kind: "loading" });
    try {
      const found = await lookupMapsLink(text, placeId);
      const result = { ...found, matches: found.matches.filter((m) => kindOf(m) === kind) };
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
      setLookup({ kind: "failed", message: lookupFailure(t, e) });
    }
  }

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
      ref={formElement}
      className="space-y-5 [&_:is(input,textarea,button)]:scroll-mb-24"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void form.handleSubmit();
      }}
    >
      <LeaveGuard
        href={placeId ? `/places/${placeId}/edit` : withKind("/places/new", kind)}
        isUnsaved={() => isUnsaved() && !form.state.isSubmitting}
        onDiscard={() => {
          finished.current = true;
          dropDraft(draftId);
        }}
      />
      {restored && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-3xl bg-muted p-3 pl-4 text-sm">
          <p>{t.form.draftRestored}</p>
          <Button type="button" variant="outline" size="sm" onClick={discardRestored}>
            {t.form.dropDraft}
          </Button>
        </div>
      )}
      <form.Field
        name="name"
        validators={{
          onBlur: maxLength(t, limits.name),
          onSubmit: ({ value }) => (value.trim() === "" ? t.form.nameRequired : undefined),
        }}
      >
        {(field) => (
          <div className="space-y-2">
            <FieldLabel htmlFor={field.name} fromLink={isFromLink("name", field.state.value)}>{t.form.name} *</FieldLabel>
            <Input
              id={field.name}
              autoFocus={placeId === undefined}
              autoComplete="off"
              className="h-11 text-base"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              aria-invalid={!field.state.meta.isValid}
            />
            <FieldError errors={field.state.meta.errors} />
            {duplicates.data && duplicates.data.length > 0 && (
              <div role="status" className="rounded-3xl bg-amber-50 p-4 text-sm text-amber-900">
                <p>{t.form.maybeSaved}</p>
                <ul className="mt-1 list-disc pl-5">
                  {duplicates.data.map((d) => (
                    <li key={d.id}>
                      <Link href={placeHref(d.id)} className="underline" target="_blank">
                        {d.name}
                      </Link>{" "}
                      ({d.removedAt ? t.form.alreadyRemoved : t.status[d.status]})
                    </li>
                  ))}
                </ul>
                <p className="mt-1 text-xs">{t.form.canStillSave}</p>
              </div>
            )}
          </div>
        )}
      </form.Field>

      {kindOptions[kind].meals && (
        <form.Field name="dishes" validators={{ onChange: maxLength(t, limits.dishes) }}>
          {(field) => (
            <div className="space-y-2">
              <FieldLabel htmlFor={field.name} fromLink={isFromLink("dishes", field.state.value)}>{t.place.dishes}</FieldLabel>
              <DishPicker
                id={field.name}
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                invalid={!field.state.meta.isValid}
                placeName={debouncedName}
                tags={values.tags}
              />
              <FieldError errors={field.state.meta.errors} />
            </div>
          )}
        </form.Field>
      )}

      <div className="grid grid-cols-2 gap-3">
        <form.Field name="area" validators={{ onBlur: maxLength(t, limits.area) }}>
          {(field) => (
            <div className="space-y-2">
              <FieldLabel htmlFor={field.name} fromLink={isFromLink("area", field.state.value)}>{t.place.area}</FieldLabel>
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
              <Label htmlFor={field.name}>{t.place.price}</Label>
              <Select
                value={field.state.value === "" ? noPrice : field.state.value}
                onValueChange={(v) => field.handleChange(v === noPrice ? "" : (v as PlaceInput["priceBand"]))}
              >
                <SelectTrigger id={field.name} className="h-11! w-full text-base md:text-sm" aria-invalid={!field.state.meta.isValid}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={noPrice}>{t.form.noPrice}</SelectItem>
                  {(initial.priceBand === "over_500k" || field.state.value === "over_500k" ? [...priceBands, "over_500k" as const] : priceBands).map((band) => (
                    <SelectItem key={band} value={band}>
                      {t.price[band]}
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
              {t.common.tag}
            </FieldLabel>
            <TagPicker kind={kind} id={field.name} value={field.state.value} onChange={(tags) => {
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
            if (v.length > limits.mapsUrl) return t.common.maxCharacters(limits.mapsUrl);
            return isWebUrl(v) ? undefined : t.form.linkInvalid;
          },
        }}
      >
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor={field.name}>{t.form.mapsLink}</Label>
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
                {t.form.fillFromLink}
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
                  {t.form.keepPosition(positionBy)}
                </Label>
              </div>
            )}
            <LookupStatus kind={kind} state={lookup} />
            {lookup.kind === "done" && lookup.result.matches.length > 0 && (
              <PlaceMatchWarning title={t.form.alreadyListed} matches={lookup.result.matches} />
            )}
            {tiktokSection("mapsUrl", field.state.value)}
          </div>
        )}
      </form.Field>

      <form.Field name="branches">
        {(field) => (
          <div className="space-y-2">
            <BranchFields
              kind={kind}
              placeId={placeId}
              branches={field.state.value}
              onChange={field.handleChange}
              onReading={(reading) => {
                branchReading.current = Promise.all([branchReading.current, reading]);
              }}
            />
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.Field name="note" validators={{ onBlur: maxLength(t, limits.note) }}>
        {(field) => (
          <div className="space-y-2">
            <FieldLabel htmlFor={field.name} fromLink={isFromLink("note", field.state.value)}>{t.place.note}</FieldLabel>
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

      <SaveBar>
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
              {isSubmitting ? t.form.saving : submitLabel}
            </Button>
          )}
        </form.Subscribe>
        {write.reason && <p className="text-center text-sm text-muted-foreground">{write.reason}</p>}
      </SaveBar>
    </form>
  );
}

function isPaste(event: Event) {
  return (event as InputEvent).inputType === "insertFromPaste";
}

type FieldLabelProps = { htmlFor: string; fromLink: boolean; detail?: string; children: ReactNode };

function FieldLabel({ htmlFor, fromLink, detail, children }: FieldLabelProps) {
  const t = useT();
  return (
    <div className="flex items-baseline justify-between gap-2">
      <Label htmlFor={htmlFor}>{children}</Label>
      {fromLink && (
        <span className="truncate text-xs leading-none text-muted-foreground">{t.form.fromLink(detail)}</span>
      )}
    </div>
  );
}

function TikTokStatus({ kind, state }: { kind: Kind; state: TikTokState }) {
  const t = useT(kind);
  const messages: string[] = [];
  if (state.kind === "loading") messages.push(t.link.readingTikTok);
  if (state.kind === "failed") messages.push(state.message);
  if (state.kind === "done") {
    const reason = state.result.reason && t.link.tiktok[state.result.reason];
    if (reason) messages.push(reason);
    if (state.result.areasFound.length > 0) {
      messages.push(t.link.manyAreas(state.result.areasFound.join(", ")));
    }
    if (state.shortened) messages.push(t.link.shortened);
  }
  if (messages.length === 0) return null;
  return (
    <p role="status" className="text-sm text-muted-foreground">
      {messages.join(". ")}
    </p>
  );
}

function LookupStatus({ kind, state }: { kind: Kind; state: LookupState }) {
  const t = useT(kind);
  let message: string | undefined;
  if (state.kind === "loading") message = t.link.reading;
  if (state.kind === "failed") message = state.message;
  if (state.kind === "done" && state.result.reason) message = t.link.maps[state.result.reason];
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
