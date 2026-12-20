"use client";

import { useForm, useStore } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRef } from "react";
import { AreaInput } from "@/components/places/area-input";
import { TagPicker } from "@/components/places/tag-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api, ApiError } from "@/lib/api";
import {
  isWebUrl,
  limits,
  priceBandLabels,
  priceBands,
  statusLabels,
  type Duplicate,
  type Place,
  type PlaceInput,
} from "@/lib/places";
import { queryKeys } from "@/lib/query-keys";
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
  initial?: PlaceInput;
  submitLabel: string;
  save: (input: PlaceInput) => Promise<Place>;
  onSaved: (place: Place) => void;
};

export function PlaceForm({ placeId, initial = emptyInput, submitLabel, save, onSaved }: PlaceFormProps) {
  const saved = useRef<Place | null>(null);

  const form = useForm({
    defaultValues: initial,
    validators: {
      onSubmitAsync: async ({ value }) => {
        try {
          saved.current = await save(value);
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

  const name = useStore(form.store, (s) => s.values.name);
  const debouncedName = useDebouncedValue(name.trim(), 400);
  const duplicates = useQuery({
    queryKey: queryKeys.checkName(debouncedName),
    queryFn: () =>
      api<{ duplicates: Duplicate[] }>(`/api/places/check-name?name=${encodeURIComponent(debouncedName)}`),
    enabled: debouncedName !== "" && debouncedName !== initial.name.trim(),
    select: (data) => data.duplicates.filter((d) => d.id !== placeId),
  });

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
            <Label htmlFor={field.name}>Tên quán *</Label>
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
                      <Link href={`/places/${d.id}`} className="underline" target="_blank">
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
            <Label htmlFor={field.name}>Món</Label>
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
              <Label htmlFor={field.name}>Khu vực</Label>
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
            <Label htmlFor={field.name}>Tag</Label>
            <TagPicker id={field.name} value={field.state.value} onChange={field.handleChange} onBlur={field.handleBlur} />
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
              onChange={(e) => field.handleChange(e.target.value)}
              aria-invalid={!field.state.meta.isValid}
            />
            <FieldError errors={field.state.meta.errors} />
          </div>
        )}
      </form.Field>

      <form.Field name="note" validators={{ onBlur: maxLength(limits.note) }}>
        {(field) => (
          <div className="space-y-2">
            <Label htmlFor={field.name}>Ghi chú</Label>
            <Textarea
              id={field.name}
              rows={3}
              className="text-base"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              aria-invalid={!field.state.meta.isValid}
            />
            <FieldError errors={field.state.meta.errors} />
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
          <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : submitLabel}
          </Button>
        )}
      </form.Subscribe>
    </form>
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
