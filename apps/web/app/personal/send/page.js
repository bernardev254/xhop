"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { buildUsdcPaymentXdrForWallet, relayTransaction } from "@/lib/stellar";
import { connectFreighter, signWithFreighter } from "@/lib/freighter";
import { explorerTxUrl, formatAmount } from "@/lib/format";
import { formatLocal, usdcToLocal } from "@/lib/currency";
import { Badge, Button, Card, Field, Toast } from "@/components/ui";
import { ArrowUpRight, Send, Wallet } from "@/components/icons";
import { useAuth } from "@/components/auth/AuthProvider";
import PageHeader from "@/components/dashboard/PageHeader";

export default function PersonalSendPage() {
  const { user, refresh } = useAuth();
  const [form, setForm] = useState({
    destination: "",
    amountUsdc: "",
    memo: "",
  });
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState("");
  const [toast, setToast] = useState(null);
  const [receipt, setReceipt] = useState(null);

  const wallet = user?.wallet;

  useEffect(() => {
    const destination = new URLSearchParams(window.location.search).get(
      "destination",
    );
    if (destination) {
      setForm((current) => ({ ...current, destination }));
    }
  }, []);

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

  async function handleSubmit(event) {
    event.preventDefault();
    setReceipt(null);
    setBusy(true);
    try {
      setStage("Building transaction");
      const xdr = await buildUsdcPaymentXdrForWallet({
        senderPublicKey: wallet.publicKey,
        destination: form.destination.trim(),
        amount: form.amountUsdc,
      });

      setStage("Waiting for Freighter signature");
      const signedXdr = await signWithFreighter(xdr, wallet.publicKey);

      setStage("Submitting with sponsored fee");
      const relay = await relayTransaction({ xdr: signedXdr });

      setStage("Recording payment");
      const payment = await apiFetch("/api/personal/payments", {
        method: "POST",
        body: {
          destination: form.destination.trim(),
          amountUsdc: form.amountUsdc,
          txHash: relay.hash,
          memo: form.memo.trim() || undefined,
          method: "FREIGHTER",
        },
      });

      setReceipt({ ...payment, txHash: relay.hash });
      setToast({
        tone: "success",
        message: `Sent ${formatAmount(form.amountUsdc)} USDC.`,
      });
      setForm({ destination: "", amountUsdc: "", memo: "" });
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setBusy(false);
      setStage("");
    }
  }

  return (
    <div>
      <PageHeader
        title="Send USDC"
        description="Pay any Stellar address with a sponsored network fee."
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <Card>
          {!wallet?.publicKey ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-3">
                <Wallet className="mt-0.5 h-5 w-5 text-amber-800" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">
                    Connect Freighter first
                  </p>
                  <p className="mt-1 text-xs text-amber-800">
                    You need a self-custody wallet to sign the payment.
                  </p>
                  <Button
                    size="sm"
                    className="mt-3"
                    onClick={handleConnect}
                    loading={busy}
                  >
                    Connect Freighter
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ink/[0.03] px-3 py-2.5">
                <span className="text-xs text-ink-muted">Paying from</span>
                <Badge tone="blue">
                  {wallet.publicKey.slice(0, 6)}...{wallet.publicKey.slice(-6)}
                </Badge>
              </div>

              <form className="mt-5 space-y-4" onSubmit={handleSubmit}>
                <Field
                  label="Destination address"
                  hint="A Stellar public key (starts with G)."
                >
                  <input
                    required
                    value={form.destination}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        destination: event.target.value,
                      }))
                    }
                    className="input-base font-mono text-xs"
                    placeholder="G..."
                  />
                </Field>
                <Field label="Amount (USDC)">
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={form.amountUsdc}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        amountUsdc: event.target.value,
                      }))
                    }
                    className="input-base"
                    placeholder="25.00"
                  />
                </Field>
                {form.amountUsdc ? (
                  <p className="text-xs text-ink-muted">
                    ≈ {formatLocal(usdcToLocal(form.amountUsdc))}
                  </p>
                ) : null}
                <Field label="Memo" hint="Optional. Stored with your payment record.">
                  <input
                    value={form.memo}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        memo: event.target.value,
                      }))
                    }
                    className="input-base"
                    placeholder="Rent, lunch, invoice..."
                    maxLength={28}
                  />
                </Field>

                <div className="rounded-xl border border-line bg-paper/60 p-3 text-xs text-ink-muted">
                  The network fee is sponsored by Xhop. You only need USDC in
                  your wallet.
                </div>

                {stage ? (
                  <p className="rounded-xl bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700">
                    {stage}...
                  </p>
                ) : null}

                <Button
                  type="submit"
                  className="w-full"
                  loading={busy}
                  disabled={busy}
                >
                  <Send className="h-4 w-4" />
                  Send USDC
                </Button>
              </form>
            </>
          )}
        </Card>

        <div className="space-y-4">
          {receipt ? (
            <Card className="border-emerald-200 bg-emerald-50">
              <p className="text-sm font-semibold text-emerald-900">
                Payment sent
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                {formatAmount(receipt.amountUsdc)} USDC to{" "}
                {receipt.destinationAddress?.slice(0, 6)}...
              </p>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-800">Reference</span>
                  <span className="font-mono">{receipt.reference}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-emerald-800">Transaction</span>
                  <a
                    href={explorerTxUrl(receipt.txHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono hover:underline"
                  >
                    {receipt.txHash.slice(0, 10)}...
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </Card>
          ) : null}

          <Card>
            <h3 className="text-sm font-semibold">Before you send</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-ink-muted">
              <li>Double-check the destination address.</li>
              <li>USDC payments are final once settled on Stellar.</li>
              <li>Keep enough USDC in your wallet for the amount.</li>
              <li>Freighter must be set to the same network as Xhop.</li>
            </ul>
          </Card>
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
