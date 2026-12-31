import { X } from "lucide-react";
import type { ComponentProps, MouseEvent } from "react";
import { cn } from "@/lib/utils";

type ChipProps = ComponentProps<"button"> & { selected?: boolean };

export function Chip({ selected = false, className, ...props }: ChipProps) {
  return (
    <button
      type="button"
      data-slot="chip"
      className={cn(
        "inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 [&_svg]:size-3.5 [&_svg]:shrink-0",
        selected
          ? "border-primary bg-primary text-primary-foreground hover:bg-primary/80"
          : "border-border bg-background hover:bg-muted active:bg-muted",
        className,
      )}
      {...props}
    />
  );
}

type RemovableChipProps = { children: string; removeLabel: string; onRemove: (e: MouseEvent) => void };

export function RemovableChip({ children, removeLabel, onRemove }: RemovableChipProps) {
  return (
    <span className="inline-flex h-9 max-w-full items-center rounded-full bg-secondary pl-3 text-sm font-medium text-secondary-foreground">
      <span className="truncate">{children}</span>
      <button
        type="button"
        aria-label={removeLabel}
        className="group/remove flex size-9 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
        onClick={onRemove}
      >
        <span className="flex size-6 items-center justify-center rounded-full transition-colors group-hover/remove:bg-foreground/10">
          <X aria-hidden className="size-3.5" />
        </span>
      </button>
    </span>
  );
}
