import type { ComponentProps } from "react";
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
