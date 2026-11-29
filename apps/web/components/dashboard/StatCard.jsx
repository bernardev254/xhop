import { Card, cn } from "@/components/ui";

export default function StatCard({
  label,
  value,
  unit,
  note,
  icon: Icon,
  tone = "default",
}) {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {label}
          </p>
          <p className="mt-2 flex items-baseline gap-1.5 text-2xl font-semibold tracking-tight">
            {value}
            {unit ? (
              <span className="text-sm font-medium text-ink-muted">{unit}</span>
            ) : null}
          </p>
          {note ? (
            <p className="mt-1 text-xs text-ink-muted">{note}</p>
          ) : null}
        </div>
        {Icon ? (
          <span
            className={cn(
              "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
              tone === "lime"
                ? "bg-lime/70 text-ink"
                : tone === "dark"
                  ? "bg-ink text-lime"
                  : "bg-ink/5 text-ink-muted",
            )}
          >
            <Icon className="h-4.5 w-4.5" />
          </span>
        ) : null}
      </div>
    </Card>
  );
}
