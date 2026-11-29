"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import {
  explorerTxUrl,
  formatAmount,
  shortenAddress,
  timeAgo,
} from "@/lib/format";
import { Badge, Button, Card, Skeleton } from "@/components/ui";
import {
  ArrowUpRight,
  Bank,
  Coins,
  Receipt,
  Store,
  TrendingUp,
  Users,
} from "@/components/icons";
import StatCard from "@/components/dashboard/StatCard";
import { BarSeries } from "@/components/dashboard/Charts";
import PageHeader from "@/components/dashboard/PageHeader";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/api/admin/overview")
      .then((result) => {
        if (active) setData(result);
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
        <Button className="mt-4" variant="secondary" onClick={() => location.reload()}>
          Try again
        </Button>
      </Card>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  const { totals, last30Days, series, recentPayments } = data;

  return (
    <div>
      <PageHeader
        title="Platform overview"
        description="Merchant onboarding, settled volume, and the latest payments."
        actions={
          <Link href="/admin/merchants">
            <Button size="sm">
              <Store className="h-4 w-4" />
              Manage merchants
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Settled volume"
          value={formatAmount(totals.volumeUsdc)}
          unit="USDC"
          note={`${totals.settledPayments} payments all time`}
          icon={Coins}
          tone="dark"
        />
        <StatCard
          label="Platform fees"
          value={formatAmount(totals.feesUsdc)}
          unit="USDC"
          note={`${formatAmount(totals.netUsdc)} USDC net to merchants`}
          icon={Bank}
          tone="lime"
        />
        <StatCard
          label="Merchants"
          value={totals.merchants}
          note={`${totals.activeMerchants} active · ${totals.pendingMerchants} pending`}
          icon={Store}
        />
        <StatCard
          label="Personal users"
          value={totals.personalUsers}
          note={`${last30Days.payments} payments in 30 days`}
          icon={Users}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <Card>
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Settled volume</h3>
              <p className="mt-0.5 text-xs text-ink-muted">Last 14 days</p>
            </div>
            <Badge tone={last30Days.growth >= 0 ? "green" : "red"}>
              <TrendingUp className="h-3.5 w-3.5" />
              {last30Days.growth >= 0 ? "+" : ""}
              {last30Days.growth.toFixed(1)}% vs prior 30d
            </Badge>
          </div>
          <BarSeries data={series} />
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-sm">
            <div>
              <p className="text-xs text-ink-muted">30-day volume</p>
              <p className="mt-1 font-semibold">
                {formatAmount(last30Days.volumeUsdc)} USDC
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">30-day fees</p>
              <p className="mt-1 font-semibold">
                {formatAmount(last30Days.feesUsdc)} USDC
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">30-day payments</p>
              <p className="mt-1 font-semibold">{last30Days.payments}</p>
            </div>
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold">Quick actions</h3>
          <div className="mt-4 space-y-2">
            {[
              {
                href: "/admin/merchants",
                label: "Onboard a merchant",
                note: "Create owner, wallet, and trustline",
                icon: Store,
              },
              {
                href: "/admin/audit",
                label: "Review audit log",
                note: "Inspect platform activity",
                icon: Receipt,
              },
              {
                href: "/admin/reports",
                label: "View platform report",
                note: "Volume by merchant and fees",
                icon: TrendingUp,
              },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.href}
                  href={action.href}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white p-3 transition hover:border-ink/20 hover:bg-paper"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-ink/5">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {action.label}
                    </span>
                    <span className="block text-[11px] text-ink-muted">
                      {action.note}
                    </span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-ink-muted" />
                </Link>
              );
            })}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Recent payments</h3>
          <Link
            href="/admin/reports"
            className="text-xs font-semibold text-ink-muted hover:text-ink"
          >
            View report
          </Link>
        </div>
        {recentPayments.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="pb-2 font-semibold">Reference</th>
                  <th className="pb-2 font-semibold">Merchant</th>
                  <th className="pb-2 text-right font-semibold">Amount</th>
                  <th className="pb-2 text-right font-semibold">Fee</th>
                  <th className="pb-2 font-semibold">Status</th>
                  <th className="pb-2 text-right font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((payment) => (
                  <tr key={payment.id} className="border-b border-line/70 last:border-0">
                    <td className="py-3">
                      <p className="font-medium">{payment.reference}</p>
                      <p className="text-[11px] text-ink-muted">
                        {shortenAddress(payment.txHash, 6) || "No tx hash"}
                      </p>
                    </td>
                    <td className="py-3">
                      {payment.merchant?.name || "Personal"}
                    </td>
                    <td className="py-3 text-right font-medium">
                      {formatAmount(payment.amountUsdc)} USDC
                    </td>
                    <td className="py-3 text-right text-ink-muted">
                      {formatAmount(payment.feeUsdc)}
                    </td>
                    <td className="py-3">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                    <td className="py-3 text-right text-xs text-ink-muted">
                      {payment.txHash ? (
                        <a
                          href={explorerTxUrl(payment.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-ink"
                        >
                          {timeAgo(payment.createdAt)}
                        </a>
                      ) : (
                        timeAgo(payment.createdAt)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="rounded-xl bg-ink/[0.03] px-4 py-8 text-center text-sm text-ink-muted">
            No settled payments yet.
          </p>
        )}
      </Card>
    </div>
  );
}
