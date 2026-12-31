"use client";

import { Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AreaInput } from "@/components/places/area-input";
import { PlaceMatchWarning } from "@/components/places/place-match-warning";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n";
import { kindOf, type Kind } from "@/lib/kinds";
import { looksLikeMapsLink, lookupFailure, lookupMapsLink, type LinkMatch } from "@/lib/maps-lookup";
import { isWebUrl, limits, type BranchInput } from "@/lib/places";

const lookupDelayMs = 600;

type Change = (change: (branches: BranchInput[]) => BranchInput[]) => void;

type BranchFieldsProps = {
  kind: Kind;
  placeId?: string;
  branches: BranchInput[];
  onChange: Change;
  /** Told about every link being read, so that saving can wait for it. */
  onReading: (reading: Promise<void>) => void;
};

export function BranchFields({ kind, placeId, branches, onChange, onReading }: BranchFieldsProps) {
  const t = useT(kind);
  const add = () => onChange((all) => [...all, { key: `new-${Date.now()}-${all.length}`, area: "", mapsUrl: "" }]);
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-medium">{t.branches.others}</legend>
      {branches.map((branch, i) => (
        <BranchRow
          key={branch.key}
          kind={kind}
          placeId={placeId}
          branch={branch}
          number={i + 2}
          onChange={(change) => onChange((all) => all.map((b) => (b.key === branch.key ? change(b) : b)))}
          onRemove={() => onChange((all) => all.filter((b) => b.key !== branch.key))}
          onReading={onReading}
        />
      ))}
      {branches.length < limits.branches && (
        <Button type="button" variant="outline" className="h-11 w-full" onClick={add}>
          <Plus />
          {t.branches.add}
        </Button>
      )}
    </fieldset>
  );
}

type Status = { reading?: boolean; message?: string; matches?: LinkMatch[] };

type BranchRowProps = {
  kind: Kind;
  placeId?: string;
  branch: BranchInput;
  number: number;
  onChange: (change: (branch: BranchInput) => BranchInput) => void;
  onRemove: () => void;
  onReading: (reading: Promise<void>) => void;
};

function BranchRow({ kind, placeId, branch, number, onChange, onRemove, onReading }: BranchRowProps) {
  const t = useT(kind);
  const [status, setStatus] = useState<Status>({});
  const latest = useRef("");
  const filledArea = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = `branch-${branch.key}`;
  const link = branch.mapsUrl.trim();
  const invalid = link !== "" && !isWebUrl(link);
  const name = t.branches.numbered(number);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function read(text: string) {
    clearTimeout(timer.current);
    latest.current = text;
    setStatus({ reading: true });
    try {
      const found = await lookupMapsLink(text, placeId);
      if (latest.current !== text) return;
      onChange((b) => {
        const replaceable = b.area.trim() === "" || b.area === filledArea.current;
        const area = replaceable && found.area ? found.area : b.area;
        if (replaceable && found.area) filledArea.current = found.area;
        return {
          ...b,
          area,
          mapsUrl: found.link ?? b.mapsUrl,
          mapsPlaceId: found.mapsPlaceId ?? undefined,
          position: found.position,
        };
      });
      setStatus({ message: found.reason ? t.link.maps[found.reason] : undefined, matches: found.matches.filter((m) => kindOf(m) === kind) });
    } catch (e) {
      if (latest.current === text) setStatus({ message: lookupFailure(t, e) });
    }
  }

  function onLinkChange(mapsUrl: string, pasted: boolean) {
    clearTimeout(timer.current);
    latest.current = mapsUrl;
    setStatus({});
    onChange((b) => ({ ...b, mapsUrl, mapsPlaceId: undefined, position: undefined }));
    if (!looksLikeMapsLink(mapsUrl)) return;
    if (pasted) onReading(read(mapsUrl));
    else timer.current = setTimeout(() => onReading(read(mapsUrl)), lookupDelayMs);
  }

  return (
    <div role="group" aria-label={name} className="space-y-3 rounded-3xl bg-muted/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">{name}</p>
        <Button type="button" variant="ghost" size="icon" aria-label={t.branches.remove(number)} onClick={onRemove}>
          <Trash2 />
        </Button>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-link`}>{t.form.mapsLink}</Label>
        <Input
          id={`${id}-link`}
          type="url"
          inputMode="url"
          placeholder="https://maps.app.goo.gl/..."
          className="h-11 text-base"
          maxLength={limits.mapsUrl}
          value={branch.mapsUrl}
          aria-invalid={invalid}
          onChange={(e) => onLinkChange(e.target.value, (e.nativeEvent as InputEvent).inputType === "insertFromPaste")}
        />
        {invalid && <p className="text-sm text-destructive">{t.form.linkInvalid}</p>}
        {status.reading && (
          <p role="status" className="text-sm text-muted-foreground">
            {t.link.reading}
          </p>
        )}
        {status.message && (
          <p role="status" className="text-sm text-muted-foreground">
            {status.message}
          </p>
        )}
        {branch.id && looksLikeMapsLink(link) && !status.reading && (
          <Button type="button" variant="outline" size="sm" onClick={() => onReading(read(branch.mapsUrl))}>
            {t.form.fillFromLink}
          </Button>
        )}
        {status.matches && status.matches.length > 0 && (
          <PlaceMatchWarning title={t.form.alreadyListed} matches={status.matches} />
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-area`}>{t.place.area}</Label>
        <AreaInput id={`${id}-area`} value={branch.area} onChange={(area) => onChange((b) => ({ ...b, area }))} />
      </div>
    </div>
  );
}
