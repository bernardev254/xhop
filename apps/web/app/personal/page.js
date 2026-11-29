"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { connectFreighter } from "@/lib/freighter";
import {
  explorerAccountUrl,
  formatAmount,
  formatDateTime,
  shortenAddress,
} from "@/lib/format";
import { Badge, Button, Card, CopyButton, Skeleton, Toast } from "@/components/ui";
import {
  ArrowUpRight,
  Coins,
  QrCode,
  Receipt,
  Send,
  Users,
  Wallet,
} from "@/components/icons";
import { useAuth } from "@/components/auth/AuthProvider";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import EmptyState from "@/components/dashboard/EmptyState";

export default function PersonalOverviewPage() {
  const { user, attachWallet } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  async function load() {
    try {
      const result = await apiFetch("/api/personal/overview");
      setData(result);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleConnect() {
    setBusy(true);
    try {
      const address = await connectFreighter();
      await attachWallet(address);
      setToast({ tone: "success", message: "Freighter wallet attached." });
      await load();
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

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

  const wallet = data.wallet;
  const usdc = data.balances?.usdc ? Number(data.balances.usdc.balance) : 0;
  const xlm = data.balances?.native ? Number(data.balances.native.balance) : 0;

  return (
    <div>
      <PageHeader
        title={`Hi, ${user?.name?.split(" ")[0] || "there"}`}
        description="Your self-custody USDC wallet and payment activity."
        actions={
          <>
            <Link href="/personal/send">
              <Button size="sm">
                <Send className="h-4 w-4" />
                Send USDC
              </Button>
            </Link>
            <Link href="/personal/receive">
              <Button size="sm" variant="secondary">
                <QrCode className="h-4 w-4" />
                Receive
              </Button>
            </Link>
          </>
        }
      />

      {!wallet?.publicKey ? (
        <Card className="mb-4 border-amber-200 bg-amber-50">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Attach your Freighter wallet
              </p>
              <p className="mt-1 text-xs text-amber-800">
                Connect Freighter to see your live USDC balance, send payments,
                and generate a receive QR code. Xhop never sees your secret key.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleConnect}
              loading={busy}
            >
              <Wallet className="h-3.5 w-3.5" />
              Connect Freighter
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="USDC balance"
          value={formatAmount(usdc)}
          unit="USDC"
          note={
            data.balanceError ||
            (data.balances?.exists ? "Live from Stellar" : "Wallet not funded")
          }
          icon={Wallet}
          tone="dark"
        />
        <StatCard
          label="XLM balance"
          value={formatAmount(xlm)}
          unit="XLM"
          note="Fees and reserves"
          icon={Coins}
          tone="lime"
        />
        <StatCard
          label="Total sent"
          value={formatAmount(data.stats.sentUsdc)}
          unit="USDC"
          note={`${data.stats.payments} payments`}
          icon={Send}
        />
        <StatCard
          label="Contacts"
          value={data.stats.contacts}
          note={`${data.stats.last30DaysPayments} payments in 30 days`}
          icon={Users}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Your wallet</h3>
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
              <div className="mt-4 flex items-center justify-between rounded-xl bg-ink/[0.03] px-3 py-2.5 text-sm">
                <span className="text-ink-muted">Custody</span>
                <Badge tone="blue">Self-custody</Badge>
              </div>
              <div className="mt-2 flex items-center justify-between rounded-xl bg-ink/[0.03] px-3 py-2.5 text-sm">
                <span className="text-ink-muted">Network</span>
                <span className="font-medium">{wallet.network || "testnet"}</span>
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">
                Your secret key stays in Freighter. Xhop stores only this public
                address for payment history.
              </p>
            </>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No wallet attached"
              description="Connect Freighter to start sending and receiving USDC."
              action={
                <Button size="sm" onClick={handleConnect} loading={busy}>
                  Connect Freighter
                </Button>
              }
            />
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-ink-muted" />
              <h3 className="text-sm font-semibold">Recent activity</h3>
            </div>
            <Link
              href="/personal/activity"
              className="text-xs font-semibold text-ink-muted hover:text-ink"
            >
              View all
            </Link>
          </div>
          <div className="mt-3 space-y-2">
            {data.recentPayments.length ? (
              data.recentPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {payment.merchant?.name ||
                        shortenAddress(payment.destinationAddress, 5) ||
                        "USDC payment"}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {formatDateTime(payment.createdAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      {formatAmount(payment.amountUsdc)} USDC
                    </p>
                    <Badge
                      tone={payment.status === "SETTLED" ? "green" : "amber"}
                    >
                      {payment.status.toLowerCase()}
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-xl bg-ink/[0.03] px-4 py-8 text-center text-xs text-ink-muted">
                No payments yet.
              </p>
            )}
          </div>
        </Card>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
