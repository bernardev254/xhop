"use client";

import { Badge, Button, Card, CopyButton, Skeleton } from "./ui";
import {
  ArrowDownLeft,
  Minus,
  Plus,
  Refresh,
  Shield,
  Wallet,
} from "./icons";
import { formatAmount, shortenAddress } from "@/lib/format";

function AssetIcon({ code }) {
  const isXlm = code === "XLM";
  return (
    <span
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-bold ${
        isXlm ? "bg-ink text-white" : "bg-lime text-ink"
      }`}
    >
      {isXlm ? "X" : "$"}
    </span>
  );
}

export default function BalanceCard({
  balances,
  loading,
  error,
  onRefresh,
  onAddTrustline,
  onRemoveTrustline,
  onFund,
  action,
  usdcCode,
  usdcIssuer,
}) {
  const exists = Boolean(balances?.exists);
  const usdc = balances?.usdc;
  const otherAssets =
    balances?.assets?.filter((asset) => !asset.isUsdc) || [];
  const hasUsdcFunds = usdc ? Number(usdc.balance) !== 0 : false;
  const busy = Boolean(action);

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em]">Balances</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Live from Stellar Horizon · testnet
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onRefresh?.()}
          disabled={loading}
        >
          <Refresh className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}

      {loading && !balances ? (
        <div className="mt-5 space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      ) : !exists ? (
        <div className="mt-5 rounded-2xl border border-dashed border-line bg-paper px-5 py-8 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white">
            <Wallet className="h-5 w-5" />
          </div>
          <p className="mt-4 text-sm font-semibold">This wallet is not on-chain yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-ink-muted">
            Fund the business account with Friendbot to create it on testnet and
            activate your XLM balance.
          </p>
          <Button
            size="sm"
            className="mt-4"
            onClick={() => onFund?.()}
            loading={action === "fund"}
            disabled={busy && action !== "fund"}
          >
            <ArrowDownLeft className="h-4 w-4" />
            Fund with Friendbot
          </Button>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <AssetIcon code={usdcCode} />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{usdcCode}</p>
                    {usdc ? (
                      <Badge tone={hasUsdcFunds ? "green" : "neutral"}>
                        Trustline
                      </Badge>
                    ) : (
                      <Badge tone="amber">Not added</Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Stablecoin · issued by {shortenAddress(usdcIssuer, 6)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-semibold tracking-[-0.03em]">
                  {formatAmount(usdc?.balance || 0, 7)}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  {usdcCode}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <div className="flex min-w-0 items-center gap-1">
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  Issuer
                </span>
                <span className="truncate font-mono text-[11px] text-ink-muted">
                  {usdcIssuer || "not configured"}
                </span>
                {usdcIssuer ? <CopyButton value={usdcIssuer} /> : null}
              </div>
              {usdc ? (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => onRemoveTrustline?.()}
                  loading={action === "trustline-remove"}
                  disabled={busy || hasUsdcFunds}
                  title={
                    hasUsdcFunds
                      ? "Move or spend the full USDC balance first"
                      : "Remove USDC trustline"
                  }
                >
                  <Minus className="h-3.5 w-3.5" />
                  Remove
                </Button>
              ) : (
                <Button
                  variant="lime"
                  size="sm"
                  onClick={() => onAddTrustline?.()}
                  loading={action === "trustline-add"}
                  disabled={busy}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add trustline
                </Button>
              )}
            </div>
            {usdc && hasUsdcFunds ? (
              <p className="mt-2 text-[11px] text-ink-muted">
                Balance must be 0.00 {usdcCode} before the trustline can be
                removed.
              </p>
            ) : null}
            {usdc && !usdc.authorized ? (
              <p className="mt-2 text-[11px] font-medium text-amber-700">
                This trustline is not authorized by the issuer yet.
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AssetIcon code="XLM" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">XLM</p>
                    <Badge tone="neutral">Native</Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    Network fees, reserves, and sponsored checkout
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-semibold tracking-[-0.03em]">
                  {formatAmount(balances?.native?.balance || 0)}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                  XLM
                </p>
              </div>
            </div>
          </div>

          {otherAssets.length ? (
            <div className="space-y-2">
              {otherAssets.map((asset) => (
                <div
                  key={`${asset.code}-${asset.issuer}`}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{asset.code}</p>
                    <p className="truncate font-mono text-[11px] text-ink-muted">
                      {shortenAddress(asset.issuer, 8)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold">
                    {formatAmount(asset.balance, 7)}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          <div className="flex items-center gap-2 rounded-xl bg-paper px-3.5 py-2.5 text-[11px] leading-relaxed text-ink-muted">
            <Shield className="h-4 w-4 shrink-0 text-ink" />
            Keys stay in this browser. Trustline changes are signed locally and
            submitted to Horizon.
          </div>
        </div>
      )}
    </Card>
  );
}
