"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { AreaInput } from "@/components/places/area-input";
import { LeaveGuard } from "@/components/places/leave-guard";
import { SaveBar } from "@/components/save-bar";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { chains, cinemaHref, cinemaLimits, toggleTrait, traits, type Cinema, type CinemaInput } from "@/lib/cinemas";
import { useCanWrite } from "@/lib/connectivity";
import { cinemaDraft } from "@/lib/draft";
import { useT } from "@/lib/i18n";
import { applyLookup, looksLikeMapsLink, lookupFailure, lookupMapsLink, type Filled } from "@/lib/maps-lookup";

const emptyInput: CinemaInput = { name: "", area: "", mapsUrl: "", traits: [], note: "" };

type CinemaFormProps = {
  cinemaId?: string;
  initial?: CinemaInput;
  submitLabel: string;
  save: (input: CinemaInput) => Promise<Cinema>;
  onSaved: (cinema: Cinema) => void;
};

export function CinemaForm({ cinemaId, initial = emptyInput, submitLabel, save, onSaved }: CinemaFormProps) {
  const t = useT();
  const write = useCanWrite();
  const draft = cinemaDraft(cinemaId);
  const [base] = useState(initial);
  const [values, setValues] = useState(() => draft.read() ?? initial);
  const [restored, setRestored] = useState(() => draft.read() !== null);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [saving, setSaving] = useState(false);
  const [linkState, setLinkState] = useState("");
  const latest = useRef(values);
  const filled = useRef<Filled>({});
  const reading = useRef("");
  const finished = useRef(false);

  const isUnsaved = () => !finished.current && JSON.stringify(latest.current) !== JSON.stringify(base);

  const update = (next: Partial<CinemaInput>) => {
    latest.current = { ...latest.current, ...next };
    setValues(latest.current);
    setProblems((now) => Object.fromEntries(Object.entries(now).filter(([field]) => !(field in next))));
    if (isUnsaved()) draft.save(latest.current);
    else draft.drop();
  };

  useEffect(() => () => void (reading.current = ""), []);

  async function readLink(link: string) {
    reading.current = link;
    if (!looksLikeMapsLink(link)) {
      setLinkState("");
      return;
    }
    setLinkState(t.link.reading);
    try {
      const result = await lookupMapsLink(link);
      if (reading.current !== link || finished.current) return;
      const now = { name: latest.current.name, area: latest.current.area };
      const chainOnly = chains.some((chain) => chain === now.name.trim());
      const next = applyLookup(now, chainOnly ? { ...filled.current, name: now.name.trim() } : filled.current, result);
      filled.current = next.filled;
      // A link that names no cinema leaves the chosen chain alone.
      update({ ...next.values, name: next.values.name || now.name, mapsUrl: result.link ?? link });
      setLinkState((result.reason && t.link.maps[result.reason]) || "");
    } catch (e) {
      if (reading.current === link) setLinkState(lookupFailure(t, e));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (values.name.trim() === "") {
      setProblems({ name: t.cinemas.nameRequired });
      document.getElementById("cinema-name")?.focus();
      return;
    }
    reading.current = "";
    setLinkState("");
    setSaving(true);
    setFailure("");
    try {
      const saved = await save(latest.current);
      finished.current = true;
      draft.drop();
      onSaved(saved);
    } catch (error) {
      setSaving(false);
      if (error instanceof ApiError && error.code === "validation_failed") {
        setProblems(Object.fromEntries(Object.entries(error.fields).map(([field, code]) => [field, t.form.problems[code] ?? code])));
        setFailure(t.form.checkFields);
      } else {
        setFailure(error instanceof ApiError && error.status === 404 ? t.cinemas.gone : t.common.somethingWrong);
      }
    }
  }

  return (
    <form className="space-y-5 [&_:is(input,textarea,button)]:scroll-mb-24" noValidate onSubmit={submit}>
      <LeaveGuard
        href={cinemaId ? `${cinemaHref(cinemaId)}/edit` : "/cinemas/new"}
        isUnsaved={isUnsaved}
        onDiscard={() => {
          finished.current = true;
          draft.drop();
        }}
      />
      {restored && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-3xl bg-muted p-3 pl-4 text-sm">
          <p>{t.form.draftRestored}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const dropped = latest.current;
              update(base);
              setRestored(false);
              toast(t.form.draftDropped, {
                action: {
                  label: t.common.undo,
                  onClick: () => {
                    update(dropped);
                    setRestored(true);
                  },
                },
              });
            }}
          >
            {t.form.dropDraft}
          </Button>
        </div>
      )}

      <Field id="cinema-name" label={`${t.cinemas.name} *`} problem={problems.name}>
        <div role="group" aria-label={t.cinemas.chains} className="flex flex-wrap gap-1.5">
          {chains.map((chain) => (
            <Chip
              key={chain}
              selected={values.name.startsWith(chain)}
              aria-pressed={values.name.startsWith(chain)}
              onClick={() => {
                const old = chains.find((c) => values.name.startsWith(c)) ?? "";
                update({ name: `${chain} ${values.name.slice(old.length).trim()}` });
                document.getElementById("cinema-name")?.focus();
              }}
            >
              {chain}
            </Chip>
          ))}
        </div>
        <Input
          id="cinema-name"
          value={values.name}
          maxLength={cinemaLimits.name}
          autoComplete="off"
          className="h-11 text-base"
          aria-invalid={!!problems.name}
          onChange={(e) => update({ name: e.target.value })}
        />
      </Field>

      <Field id="cinema-maps" label={t.form.mapsLink} problem={problems.mapsUrl}>
        <Input
          id="cinema-maps"
          type="url"
          inputMode="url"
          value={values.mapsUrl}
          placeholder="https://maps.app.goo.gl/..."
          className="h-11 text-base"
          aria-invalid={!!problems.mapsUrl}
          onChange={(e) => {
            update({ mapsUrl: e.target.value });
            if ((e.nativeEvent as InputEvent).inputType === "insertFromPaste") void readLink(e.target.value.trim());
            else reading.current = "";
          }}
        />
        <p role="status" className="text-sm text-muted-foreground">
          {linkState || t.cinemas.linkHint}
        </p>
      </Field>

      <Field id="cinema-area" label={t.place.area} problem={problems.area}>
        <AreaInput id="cinema-area" value={values.area} invalid={!!problems.area} onChange={(area) => update({ area })} />
      </Field>

      <div role="group" aria-labelledby="cinema-traits" className="space-y-2">
        <p id="cinema-traits" className="text-sm font-medium">
          {t.cinemas.traitsLabel}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {traits.map((trait) => (
            <Chip
              key={trait}
              selected={values.traits.includes(trait)}
              aria-pressed={values.traits.includes(trait)}
              onClick={() => update({ traits: toggleTrait(values.traits, trait) })}
            >
              {t.cinemas.traits[trait]}
            </Chip>
          ))}
        </div>
      </div>

      <Field id="cinema-note" label={t.place.note} problem={problems.note}>
        <Textarea
          id="cinema-note"
          rows={3}
          value={values.note}
          maxLength={cinemaLimits.note}
          className="text-base"
          aria-invalid={!!problems.note}
          onChange={(e) => update({ note: e.target.value })}
        />
      </Field>

      <SaveBar>
        {failure && (
          <p role="alert" className="text-sm text-destructive">
            {failure}
          </p>
        )}
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={saving || write.disabled}>
          {saving ? t.form.saving : submitLabel}
        </Button>
        {write.reason && <p className="text-center text-sm text-muted-foreground">{write.reason}</p>}
      </SaveBar>
    </form>
  );
}

type FieldProps = { id: string; label: string; problem?: string; children: ReactNode };

function Field({ id, label, problem, children }: FieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {problem && (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      )}
    </div>
  );
}
