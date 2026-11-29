"use client";

import { formatAmount, formatDate } from "@/lib/format";
import { cn } from "@/components/ui";

export function BarSeries({
  data = [],
  valueKey = "volumeUsdc",
  labelKey = "date",
  className,
  emptyLabel = "No activity yet",
}) {
  const max = Math.max(
    ...data.map((item) => Number(item[valueKey]) || 0),
    1,
  );

  if (!data.length) {
    return (
      <div className="grid h-40 place-items-center rounded-xl bg-ink/[0.03] text-sm text-ink-muted">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex h-40 items-end gap-1.5">
        {data.map((item) => {
          const value = Number(item[valueKey]) || 0;
          const height = Math.max(6, Math.round((value / max) * 100));
          return (
            <div
              key={`${item[labelKey]}-${value}`}
              className="group relative flex flex-1 flex-col items-center justify-end"
            >
              <span className="pointer-events-none absolute -top-7 hidden whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] font-semibold text-white group-hover:block">
                {formatAmount(value)}
              </span>
              <div
                className="w-full rounded-t-md bg-ink/15 transition group-hover:bg-lime"
                style={{ height: `${height}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[10px] text-ink-muted">
        <span>{formatDate(data[0]?.[labelKey])}</span>
        <span>{formatDate(data[data.length - 1]?.[labelKey])}</span>
      </div>
    </div>
  );
}

export function MiniBars({ data = [], valueKey = "volumeUsdc" }) {
  const max = Math.max(...data.map((item) => Number(item[valueKey]) || 0), 1);
  return (
    <div className="flex h-10 items-end gap-1">
      {data.length ? (
        data.map((item, index) => (
          <div
            key={`${item.date || index}`}
            className="w-full rounded-t bg-ink/20"
            style={{
              height: `${Math.max(8, (Number(item[valueKey]) / max) * 100)}%`,
            }}
          />
        ))
      ) : (
        <div className="h-1 w-full rounded bg-ink/10" />
      )}
    </div>
  );
}

export function ProgressBar({ value = 0, tone = "lime" }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-ink/10">
      <div
        className={cn(
          "h-full rounded-full",
          tone === "lime" ? "bg-lime" : "bg-ink",
        )}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}
