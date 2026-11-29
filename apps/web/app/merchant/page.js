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
  LinkIcon,
  Plus,
  TrendingUp,
  Wallet,
} from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import { BarSeries } from "@/components/dashboard/Charts";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";

export default function MerchantOverviewPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/api/merchant/overview")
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

  const { merchant, balances, balanceError, stats, series, recentPayments } =
    data;
  const wallet = merchant.wallet;
  const usdcBalance = balances?.usdc ? Number(balances.usdc.balance) : 0;

  return (
    <div>
      <PageHeader
        title={merchant.name}
        description={`Merchant since ${new Date(merchant.createdAt).getFullYear()} · ${merchant.status}`}
        actions={
          <Link href="/merchant/links">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              New payment link
            </Button>
          </Link>
        }
      />

      {wallet?.trustlineStatus !== "ACTIVE" ? (
        <Card className="mb-4 border-amber-200 bg-amber-50">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Wallet onboarding is incomplete
              </p>
              <p className="mt-1 text-xs text-amber-800">
                {wallet?.onboardingError ||
                  "Your merchant wallet needs funding and a USDC trustline before it can receive payments."}
              </p>
            </div>
            <Link href="/merchant/settings">
              <Button size="sm" variant="secondary">
                View wallet
              </Button>
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="USDC balance"
          value={formatAmount(usdcBalance)}
          unit="USDC"
          note={balanceError || (balances?.exists ? "Live from Stellar" : "Wallet not funded")}
          icon={Wallet}
          tone="dark"
        />
        <StatCard
          label="30-day volume"
          value={formatAmount(stats.last30Days.volumeUsdc)}
          unit="USDC"
          note={`${stats.last30Days.payments} payments`}
          icon={Coins}
          tone="lime"
        />
        <StatCard
          label="Net settled"
          value={formatAmount(stats.allTime.netUsdc)}
          unit="USDC"
          note={`${formatAmount(stats.allTime.feesUsdc)} fees all time`}
          icon={Bank}
        />
        <StatCard
          label="Active links"
          value={stats.activeLinks}
          note={`${stats.today.payments} payments today`}
          icon={LinkIcon}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_0.6fr]">
        <Card>
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Settled volume</h3>
              <p className="mt-0.5 text-xs text-ink-muted">Last 14 days</p>
            </div>
            <Badge tone={stats.last30Days.growth >= 0 ? "green" : "red"}>
              <TrendingUp className="h-3.5 w-3.5" />
              {stats.last30Days.growth >= 0 ? "+" : ""}
              {stats.last30Days.growth.toFixed(1)}%
            </Badge>
          </div>
          <BarSeries data={series} />
          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-sm">
            <div>
              <p className="text-xs text-ink-muted">Today</p>
              <p className="mt-1 font-semibold">
                {formatAmount(stats.today.volumeUsdc)} USDC
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">30-day net</p>
              <p className="mt-1 font-semibold">
                {formatAmount(stats.last30Days.netUsdc)} USDC
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-muted">All-time payments</p>
              <p className="mt-1 font-semibold">{stats.allTime.payments}</p>
            </div>
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold">Wallet</h3>
          {wallet?.publicKey ? (
            <>
              <p className="mt-3 font-mono text-xs text-ink-muted">
                {shortenAddress(wallet.publicKey, 8)}
              </p>
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between rounded-xl bg-ink/[0.03] px-3 py-2.5">
                  <span className="text-xs text-ink-muted">USDC</span>
                  <span className="text-sm font-semibold">
                    {formatAmount(usdcBalance)}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-ink/[0.03] px-3 py-2.5">
                  <span className="text-xs text-ink-muted">XLM</span>
                  <span className="text-sm font-semibold">
                    {balances?.native
                      ? formatAmount(balances.native.balance)
                      : "0.00"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-ink/[0.03] px-3 py-2.5">
                  <span className="text-xs text-ink-muted">Trustline</span>
                  <Badge
                    tone={
                      wallet.trustlineStatus === "ACTIVE" ? "green" : "amber"
                    }
                  >
                    {wallet.trustlineStatus}
                  </Badge>
                </div>
              </div>
              <Link
                href="/merchant/settings"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
              >
                Wallet details
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">
              No merchant wallet is attached yet.
            </p>
          )}
        </Card>
      </div>

      <Card className="mt-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Recent payments</h3>
          <Link
            href="/merchant/payments"
            className="text-xs font-semibold text-ink-muted hover:text-ink"
          >
            View all
          </Link>
        </div>
        {recentPayments.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="pb-2 font-semibold">Reference</th>
                  <th className="pb-2 font-semibold">Link</th>
                  <th className="pb-2 text-right font-semibold">Amount</th>
                  <th className="pb-2 text-right font-semibold">Net</th>
                  <th className="pb-2 font-semibold">Status</th>
                  <th className="pb-2 text-right font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-b border-line/70 last:border-0"
                  >
                    <td className="py-3">
                      <p className="font-medium">{payment.reference}</p>
                      <p className="text-[11px] text-ink-muted">
                        {payment.method}
                      </p>
                    </td>
                    <td className="py-3 text-ink-muted">
                      {payment.link?.title || "—"}
                    </td>
                    <td className="py-3 text-right font-medium">
                      {formatAmount(payment.amountUsdc)} USDC
                    </td>
                    <td className="py-3 text-right text-ink-muted">
                      {formatAmount(payment.netUsdc)}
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
            No payments yet. Share a payment link to get started.
          </p>
        )}
      </Card>
    </div>
  );
}
