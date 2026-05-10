import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";

export function MetricCard({
  label,
  value,
  accessibilityValue,
  detail,
  icon,
  accent = "emerald",
}: {
  label: string;
  value: string;
  accessibilityValue?: string;
  detail?: string;
  icon: ReactNode;
  accent?: "emerald" | "gold" | "red" | "slate";
}) {
  const accents = {
    emerald: "bg-emerald-500/12 text-emerald-500",
    gold: "bg-yellow-400/14 text-yellow-600 dark:text-yellow-300",
    red: "bg-red-500/12 text-red-500",
    slate: "bg-slate-500/12 text-slate-500 dark:text-slate-300",
  };
  const accessibleLabel = [label, accessibilityValue ?? value, detail].filter(Boolean).join(". ");
  return (
    <Card className="min-h-32" tabIndex={0} role="group" aria-label={accessibleLabel}>
      <div aria-hidden="true">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-3 text-2xl font-bold text-slate-950 dark:text-white">{value}</p>
          </div>
          <div className={`grid size-11 shrink-0 place-items-center rounded-2xl ${accents[accent]}`}>{icon}</div>
        </div>
        {detail ? <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{detail}</p> : null}
      </div>
    </Card>
  );
}
