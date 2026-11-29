"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  formatAmount,
  formatDate,
  toDateInputValue,
} from "@/lib/format";
import { Badge, Button, Card, Field, Skeleton } from "@/components/ui";
import { Bank, Coins, Receipt, TrendingUp } from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import { BarSeries, ProgressBar } from "@/components/dashboard/Charts";

function initialRange() {
  const to = new Date();
  const from = new Date(Date.now() - 30 * 86400000);
  return {
    from: toDateInputValue(from),
    to: toDateInputValue(to),
    groupBy: "day",
  };
}

export default function MerchantReportsPage() {
  const [filters, setFilters] = useState(initialRange);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const query = new URLSearchParams({
        from: filters.from,
        to: filters.to,
        groupBy: filters.groupBy,
      });
      const result = await apiFetch(`/api/merchant/reports?${query}`);
      setData(result);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const series = (data?.series || []).map((item) => ({
    ...item,
    date: item.period,
  }));
  const maxLink = Math.max(
    ...(data?.topLinks || []).map((item) => item.volumeUsdc),
    1,
  );
  const totalMethods = (data?.methods || []).reduce(
    (sum, item) => sum + item.count,
    0,
  );

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Volume, fees, top links, and payment methods for any date range."
      />

      <Card className="mb-4">
        <form
          className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            load();
          }}
        >
          <Field label="From">
            <input
              type="date"
              value={filters.from}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  from: event.target.value,
                }))
              }
              className="input-base"
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              value={filters.to}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  to: event.target.value,
                }))
              }
              className="input-base"
            />
          </Field>
          <Field label="Group by">
            <select
              value={filters.groupBy}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  groupBy: event.target.value,
                }))
              }
              className="input-base"
            >
              <option value="day">Day</option>
              <option value="week">Week</option>
              <option value="month">Month</option>
            </select>
          </Field>
          <Button type="submit">Apply</Button>
        </form>
      </Card>

      {error ? (
        <Card className="border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-700">{error}</p>
        </Card>
      ) : !data ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-32" />
            ))}
          </div>
          <Skeleton className="h-72" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Volume"
              value={formatAmount(data.totals.volumeUsdc)}
              unit="USDC"
              note={`${data.totals.payments} payments`}
              icon={Coins}
              tone="dark"
            />
            <StatCard
              label="Net settled"
              value={formatAmount(data.totals.netUsdc)}
              unit="USDC"
              note={`${formatAmount(data.totals.feesUsdc)} fees`}
              icon={Bank}
              tone="lime"
            />
            <StatCard
              label="Average payment"
              value={formatAmount(data.totals.averageUsdc)}
              unit="USDC"
              note={`${data.totals.growth >= 0 ? "+" : ""}${data.totals.growth.toFixed(1)}% vs previous period`}
              icon={TrendingUp}
            />
          </div>

          <Card className="mt-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Volume trend</h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {formatDate(data.range.from)} – {formatDate(data.range.to)}
                </p>
              </div>
              <Badge tone="neutral">
                Grouped by {data.range.groupBy}
              </Badge>
            </div>
            <BarSeries data={series} />
          </Card>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-ink-muted" />
                <h3 className="text-sm font-semibold">Top links</h3>
              </div>
              <div className="mt-4 space-y-3">
                {data.topLinks.length ? (
                  data.topLinks.map((link) => (
                    <div key={link.id}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="truncate font-medium">
                          {link.title}
                        </span>
                        <span className="shrink-0 text-ink-muted">
                          {formatAmount(link.volumeUsdc)} USDC
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <ProgressBar value={(link.volumeUsdc / maxLink) * 100} />
                      </div>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {link.payments} payments
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl bg-ink/[0.03] px-4 py-6 text-center text-xs text-ink-muted">
                    No settled link payments in this range.
                  </p>
                )}
              </div>
            </Card>

            <Card>
              <h3 className="text-sm font-semibold">Payment methods</h3>
              <div className="mt-4 space-y-3">
                {data.methods.length ? (
                  data.methods.map((method) => (
                    <div key={method.method}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className="font-medium">
                          {method.method.replace(/_/g, " ")}
                        </span>
                        <span className="text-ink-muted">
                          {method.count} · {formatAmount(method.volumeUsdc)}
                        </span>
                      </div>
                      <div className="mt-1.5">
                        <ProgressBar
                          value={
                            totalMethods
                              ? (method.count / totalMethods) * 100
                              : 0
                          }
                          tone="dark"
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="rounded-xl bg-ink/[0.03] px-4 py-6 text-center text-xs text-ink-muted">
                    No payment methods recorded.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
