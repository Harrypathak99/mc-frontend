import * as React from "react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tint = "primary",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tint?: "primary" | "green" | "blue";
}) {
  const tints = {
    primary: "bg-primary/10 text-primary",
    green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    blue: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  } as const;

  return (
    <div className="group rounded-2xl border bg-card p-5 transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {label}
          </p>
          <p className="font-heading text-2xl font-semibold tracking-tight">
            {value}
          </p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        <span
          className={cn(
            "grid size-9 place-items-center rounded-xl",
            tints[tint]
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
    </div>
  );
}
