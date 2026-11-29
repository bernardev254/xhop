"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  explorerAccountUrl,
  formatAmount,
  formatDate,
  shortenAddress,
} from "@/lib/format";
import { Badge, Card, CopyButton, Skeleton } from "@/components/ui";
import { ArrowUpRight, Wallet } from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";

export default function MerchantSettingsPage() {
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
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const { merchant, balances } = data;
  const wallet = merchant.wallet;

  return (
    <div>
      <PageHeader
        title="Merchant settings"
        description="Business details, wallet custody, and settlement configuration."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="text-sm font-semibold">Business profile</h3>
          <div className="mt-4 divide-y divide-line">
            {[
              ["Business name", merchant.name],
              ["Owner", merchant.owner?.name],
              ["Owner email", merchant.owner?.email],
              ["Status", merchant.status],
              ["Merchant since", formatDate(merchant.createdAt)],
              ["Payment links", merchant.counts.paymentLinks],
              ["Payments", merchant.counts.payments],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <span className="text-ink-muted">{label}</span>
                <span className="font-medium">{value}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Custodial wallet</h3>
          </div>
          {wallet?.publicKey ? (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-ink/[0.03] px-3 py-2">
                <span className="min-w-0 flex-1 truncate font-mono text-xs">
                  {wallet.publicKey}
                </span>
                <CopyButton value={wallet.publicKey} />
                <a
                  href={explorerAccountUrl(wallet.publicKey)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-ink"
                >
                  Explorer
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-line bg-white p-3">
                  <p className="text-[11px] uppercase tracking-wide text-ink-muted">
                    USDC
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    {balances?.usdc
                      ? formatAmount(balances.usdc.balance)
                      : "0.00"}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-white p-3">
                  <p className="text-[11px] uppercase tracking-wide text-ink-muted">
                    XLM
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    {balances?.native
                      ? formatAmount(balances.native.balance)
                      : "0.00"}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-ink/[0.03] px-3 py-2.5 text-sm">
                <span className="text-ink-muted">USDC trustline</span>
                <Badge
                  tone={wallet.trustlineStatus === "ACTIVE" ? "green" : "amber"}
                >
                  {wallet.trustlineStatus}
                </Badge>
              </div>
              {wallet.onboardingError ? (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {wallet.onboardingError}
                </p>
              ) : null}
              <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">
                This wallet is managed by Xhop with encrypted keys. Contact the
                platform admin if you need onboarding changes.
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm text-ink-muted">
              No wallet is attached to this merchant.
            </p>
          )}
        </Card>
      </div>

      <Card className="mt-4">
        <h3 className="text-sm font-semibold">Settlement</h3>
        <p className="mt-1 text-xs text-ink-muted">
          Payments settle in USDC on Stellar. The platform fee is deducted from
          each settled payment.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-ink/[0.03] p-3">
            <p className="text-[11px] uppercase tracking-wide text-ink-muted">
              Asset
            </p>
            <p className="mt-1 text-sm font-semibold">USDC</p>
          </div>
          <div className="rounded-xl bg-ink/[0.03] p-3">
            <p className="text-[11px] uppercase tracking-wide text-ink-muted">
              Network
            </p>
            <p className="mt-1 text-sm font-semibold">{wallet?.network || "testnet"}</p>
          </div>
          <div className="rounded-xl bg-ink/[0.03] p-3">
            <p className="text-[11px] uppercase tracking-wide text-ink-muted">
              Fee
            </p>
            <p className="mt-1 text-sm font-semibold">0.5%</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
