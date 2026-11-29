"use client";

import { useState } from "react";
import { Badge, Button, Card, Field } from "./ui";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bank,
  Check,
  Phone,
  Send,
  Wallet,
} from "./icons";
import { formatAmount, normalizeAmount } from "@/lib/format";

const ANCHORS = [
  {
    id: "mpesa",
    name: "M-PESA",
    detail: "Mobile money",
    rate: "129.40 KES / USDC",
    icon: Phone,
    label: "Phone number",
    placeholder: "+254 7XX XXX XXX",
  },
  {
    id: "bank",
    name: "Bank transfer",
    detail: "Local bank",
    rate: "129.10 KES / USDC",
    icon: Bank,
    label: "Account number",
    placeholder: "0123456789",
  },
  {
    id: "circle",
    name: "Circle wire",
    detail: "USD settlement",
    rate: "1.00 USD / USDC",
    icon: Wallet,
    label: "Destination",
    placeholder: "Wallet address or account",
  },
];

export default function FundingPanel({
  usdcBalance = 0,
  xlmBalance = 0,
  onFund,
  onWithdraw,
  funding,
  accountExists,
}) {
  const [tab, setTab] = useState("deposit");
  const [anchorId, setAnchorId] = useState("mpesa");
  const [amount, setAmount] = useState("");
  const [destination, setDestination] = useState("");
  const [error, setError] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);

  const anchor = ANCHORS.find((item) => item.id === anchorId) || ANCHORS[0];
  const AnchorIcon = anchor.icon;
  const available = Number(usdcBalance || 0);

  async function handleWithdraw(event) {
    event.preventDefault();
    setError("");
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid USDC amount.");
      return;
    }
    if (value > available) {
      setError("Amount exceeds your available USDC balance.");
      return;
    }
    const normalized = normalizeAmount(amount);
    if (Number(normalized) <= 0) {
      setError("Enter an amount of at least 0.0000001 USDC.");
      return;
    }
    if (!destination.trim()) {
      setError(`Enter the ${anchor.label.toLowerCase()}.`);
      return;
    }

    setWithdrawing(true);
    try {
      const ok = await onWithdraw?.({
        amount: normalized,
        anchor: anchor.name,
        anchorId: anchor.id,
        destination: destination.trim(),
        rate: anchor.rate,
      });
      if (ok) {
        setAmount("");
        setDestination("");
      }
    } finally {
      setWithdrawing(false);
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em]">Money in / out</h2>
          <p className="mt-1 text-xs text-ink-muted">
            Testnet funding and off-ramp simulation
          </p>
        </div>
        <Badge tone="neutral">Demo rails</Badge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1">
        <button
          type="button"
          onClick={() => setTab("deposit")}
          className={`flex h-9 items-center justify-center gap-2 rounded-lg text-xs font-semibold transition ${
            tab === "deposit"
              ? "bg-white text-ink shadow-sm"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          <ArrowDownLeft className="h-3.5 w-3.5" />
          Deposit
        </button>
        <button
          type="button"
          onClick={() => setTab("withdraw")}
          className={`flex h-9 items-center justify-center gap-2 rounded-lg text-xs font-semibold transition ${
            tab === "withdraw"
              ? "bg-white text-ink shadow-sm"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          <ArrowUpRight className="h-3.5 w-3.5" />
          Withdraw
        </button>
      </div>

      {tab === "deposit" ? (
        <div className="mt-4 animate-fade-up">
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-lime">
                  <ArrowDownLeft className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Friendbot faucet</p>
                  <p className="text-[11px] text-ink-muted">
                    Free testnet XLM, no card needed
                  </p>
                </div>
              </div>
              <p className="text-right text-sm font-semibold">
                {formatAmount(xlmBalance)}
                <span className="ml-1 text-[10px] uppercase text-ink-muted">
                  XLM
                </span>
              </p>
            </div>
            <Button
              className="mt-4 w-full"
              onClick={() => onFund?.()}
              loading={funding}
            >
              {accountExists ? "Top up with Friendbot" : "Create account with Friendbot"}
              <Send className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-3 space-y-2.5 rounded-2xl bg-paper p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              How funding works
            </p>
            {[
              "Fund XLM for reserves and account activation.",
              "Add a USDC trustline from the balance card.",
              "Receive USDC from any payment link you share.",
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" />
                <p className="text-xs leading-relaxed text-ink-muted">{item}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <form onSubmit={handleWithdraw} className="mt-4 animate-fade-up">
          <div className="flex items-center justify-between rounded-xl border border-line bg-white px-3.5 py-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Available
            </span>
            <span className="text-sm font-semibold">
              {formatAmount(available)} USDC
            </span>
          </div>

          <div className="mt-3 grid gap-2">
            {ANCHORS.map((item) => {
              const ItemIcon = item.icon;
              const selected = item.id === anchorId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAnchorId(item.id)}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    selected
                      ? "border-ink bg-white ring-2 ring-lime/50"
                      : "border-line bg-white hover:border-ink/30"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <ItemIcon className="h-4 w-4" />
                    <span>
                      <span className="block text-xs font-semibold">
                        {item.name}
                      </span>
                      <span className="block text-[10px] text-ink-muted">
                        {item.detail}
                      </span>
                    </span>
                  </span>
                  <span className="text-[10px] font-medium text-ink-muted">
                    {item.rate}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Amount (USDC)">
              <div className="relative">
                <input
                  className="input-base pr-14"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setAmount(String(available))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-paper px-2 py-1 text-[10px] font-semibold text-ink-muted transition hover:text-ink"
                >
                  MAX
                </button>
              </div>
            </Field>
            <Field label={anchor.label}>
              <input
                className="input-base"
                placeholder={anchor.placeholder}
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
              />
            </Field>
          </div>

          {error ? (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </p>
          ) : null}

          <div className="mt-3 flex items-center justify-between rounded-xl bg-paper px-3.5 py-2.5">
            <span className="text-[11px] text-ink-muted">
              Estimated payout
            </span>
            <span className="text-xs font-semibold">
              {amount
                ? anchor.id === "circle"
                  ? `$${formatAmount(amount, 7)} USD`
                  : `${formatAmount(Number(amount) * (anchor.id === "mpesa" ? 129.4 : 129.1))} KES`
                : "—"}
            </span>
          </div>

          <Button
            type="submit"
            variant="secondary"
            className="mt-3 w-full"
            loading={withdrawing}
          >
            Simulate off-ramp
            <AnchorIcon className="h-4 w-4" />
          </Button>
          <p className="mt-2 text-center text-[10px] leading-relaxed text-ink-muted">
            Simulation only. No fiat leaves the demo environment.
          </p>
        </form>
      )}
    </Card>
  );
}
