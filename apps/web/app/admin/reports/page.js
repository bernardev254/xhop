"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatAmount } from "@/lib/format";
import { Badge, Card, Skeleton } from "@/components/ui";
import { Bank, Coins, Store, TrendingUp } from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import { BarSeries } from "@/components/dashboard/Charts";

export default function AdminReportsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch("/api/admin/overview"),
      apiFetch("/api/admin/merchants"),
    ])
      .then(([overview, merchants]) => {
        if (active) setData({ overview, merchants });
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <Card>
        <p className="text-sm font-semibold text-red-700">{error}</p>
      </Card>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const { overview, merchants } = data;
  const ranked = [...merchants].sort(
    (a, b) => b.volume.amountUsdc - a.volume.amountUsdc,
  );

  return (
    <div>
      <PageHeader
        title="Platform reports"
        description="Settled volume, fees, and merchant performance."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total volume"
          value={formatAmount(overview.totals.volumeUsdc)}
          unit="USDC"
          note={`${overview.totals.settledPayments} settled payments`}
          icon={Coins}
          tone="dark"
        />
        <StatCard
          label="Platform fees"
          value={formatAmount(overview.totals.feesUsdc)}
          unit="USDC"
          note={`${formatAmount(overview.totals.netUsdc)} net to merchants`}
          icon={Bank}
          tone="lime"
        />
        <StatCard
          label="30-day volume"
          value={formatAmount(overview.last30Days.volumeUsdc)}
          unit="USDC"
          note={`${overview.last30Days.growth.toFixed(1)}% growth vs prior 30d`}
          icon={TrendingUp}
        />
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">Platform volume</h3>
            <p className="mt-0.5 text-xs text-ink-muted">Last 14 days</p>
          </div>
          <Badge tone={overview.last30Days.growth >= 0 ? "green" : "red"}>
            {overview.last30Days.growth >= 0 ? "+" : ""}
            {overview.last30Days.growth.toFixed(1)}%
          </Badge>
        </div>
        <BarSeries data={overview.series} />
      </Card>

      <Card className="mt-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Merchant performance</h3>
          <Link
            href="/admin/merchants"
            className="text-xs font-semibold text-ink-muted hover:text-ink"
          >
            Manage merchants
          </Link>
        </div>
        {ranked.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="pb-2 font-semibold">Merchant</th>
                  <th className="pb-2 text-right font-semibold">Volume</th>
                  <th className="pb-2 text-right font-semibold">Fees</th>
                  <th className="pb-2 text-right font-semibold">Net</th>
                  <th className="pb-2 text-right font-semibold">Payments</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((merchant) => (
                  <tr
                    key={merchant.id}
                    className="border-b border-line/70 last:border-0"
                  >
                    <td className="py-3">
                      <Link
                        href={`/admin/merchants/${merchant.id}`}
                        className="flex items-center gap-2 font-medium hover:underline"
                      >
                        <Store className="h-4 w-4 text-ink-muted" />
                        {merchant.name}
                      </Link>
                    </td>
                    <td className="py-3 text-right font-medium">
                      {formatAmount(merchant.volume.amountUsdc)} USDC
                    </td>
                    <td className="py-3 text-right text-ink-muted">
                      {formatAmount(merchant.volume.feesUsdc)}
                    </td>
                    <td className="py-3 text-right">
                      {formatAmount(merchant.volume.netUsdc)}
                    </td>
                    <td className="py-3 text-right text-ink-muted">
                      {merchant.volume.payments}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl bg-ink/[0.03] px-4 py-8 text-center text-sm text-ink-muted">
            No merchant activity yet.
          </p>
        )}
      </Card>
    </div>
  );
}
