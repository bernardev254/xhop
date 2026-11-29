"use client";

import { useMemo, useState } from "react";
import QRCode from "react-qr-code";
import { apiFetch } from "@/lib/api";
import { connectFreighter } from "@/lib/freighter";
import { config } from "@/lib/config";
import { explorerAccountUrl } from "@/lib/format";
import { formatLocal, usdcToLocal } from "@/lib/currency";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Field,
  Toast,
} from "@/components/ui";
import { ArrowUpRight, QrCode, Wallet } from "@/components/icons";
import { useAuth } from "@/components/auth/AuthProvider";
import PageHeader from "@/components/dashboard/PageHeader";

function buildPaymentUri({ destination, amount, memo }) {
  if (!destination) return "";
  const params = new URLSearchParams({
    destination,
    asset_code: config.usdcCode,
    asset_issuer: config.usdcIssuer,
  });
  if (amount) params.set("amount", amount);
  if (memo) params.set("memo", memo);
  return `web+stellar:pay?${params.toString()}`;
}

export default function PersonalReceivePage() {
  const { user, refresh } = useAuth();
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const wallet = user?.wallet;
  const uri = useMemo(
    () =>
      buildPaymentUri({
        destination: wallet?.publicKey,
        amount: amount || undefined,
        memo: memo || undefined,
      }),
    [wallet?.publicKey, amount, memo],
  );

  async function handleConnect() {
    setBusy(true);
    try {
      const address = await connectFreighter();
      await apiFetch("/api/personal/wallet", {
        method: "POST",
        body: { stellarPublicKey: address },
      });
      await refresh();
      setToast({ tone: "success", message: "Freighter wallet attached." });
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Receive USDC"
        description="Share your address or a SEP-0007 QR code with the payer."
      />

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Receive QR</h3>
          </div>
          {wallet?.publicKey ? (
            <>
              <div className="mt-4 flex justify-center rounded-2xl border border-line bg-white p-5">
                <QRCode
                  value={uri || wallet.publicKey}
                  size={208}
                  bgColor="#ffffff"
                  fgColor="#101010"
                  level="M"
                />
              </div>
              <div className="mt-4 space-y-2 rounded-xl bg-ink/[0.03] px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px]">
                    {wallet.publicKey}
                  </span>
                  <CopyButton value={wallet.publicKey} />
                </div>
                {uri ? (
                  <div className="flex items-center gap-2 border-t border-line/70 pt-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-ink-muted">
                      {uri}
                    </span>
                    <CopyButton value={uri} label="Copy URI" />
                  </div>
                ) : null}
              </div>
              <a
                href={explorerAccountUrl(wallet.publicKey)}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
              >
                View on explorer
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </>
          ) : (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">
                Connect your wallet
              </p>
              <p className="mt-1 text-xs text-amber-800">
                Attach Freighter to generate a receive address and QR code.
              </p>
              <Button
                size="sm"
                className="mt-3"
                onClick={handleConnect}
                loading={busy}
              >
                <Wallet className="h-3.5 w-3.5" />
                Connect Freighter
              </Button>
            </div>
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-semibold">Request details</h3>
          <p className="mt-1 text-xs text-ink-muted">
            Add an amount and memo to make the QR code a complete payment
            request.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Amount (USDC)" hint="Optional. Leave blank for any amount.">
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="input-base"
                placeholder="25.00"
              />
            </Field>
            {amount ? (
              <p className="text-xs text-ink-muted">
                ≈ {formatLocal(usdcToLocal(amount))}
              </p>
            ) : null}
            <Field label="Memo" hint="Optional. Text memo for the payment.">
              <input
                value={memo}
                onChange={(event) => setMemo(event.target.value)}
                className="input-base"
                placeholder="Invoice #1042"
                maxLength={28}
              />
            </Field>
            <div className="rounded-xl border border-line bg-paper/60 p-3 text-xs leading-relaxed text-ink-muted">
              The QR code uses the SEP-0007 <span className="font-mono">pay</span>{" "}
              URI. Wallets that support SEP-0007 can prefill the destination,
              asset, amount, and memo.
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone="neutral">USDC</Badge>
              <Badge tone="neutral">{config.network}</Badge>
              <Badge tone="neutral">Self-custody</Badge>
            </div>
          </div>
        </Card>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
