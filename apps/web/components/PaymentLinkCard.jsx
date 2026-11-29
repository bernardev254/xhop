"use client";

import { useState } from "react";
import { Badge, Button, Card, CopyButton, Field } from "./ui";
import {
  ArrowUpRight,
  Calendar,
  Check,
  LinkIcon,
  Send,
  Sparkles,
} from "./icons";
import {
  defaultDueDate,
  formatAmount,
  formatDate,
  normalizeAmount,
  timeAgo,
} from "@/lib/format";
import { protocolFee, toStroops } from "@/lib/stellar";

const MAX_STROOPS = 10000000000n;

export default function PaymentLinkCard({
  links = [],
  businessName,
  publicKey,
  onGenerate,
  onSettle,
  settling,
  stage,
  usdcCode,
}) {
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [due, setDue] = useState(defaultDueDate());
  const [error, setError] = useState("");

  const latest = links[0] || null;

  function handleGenerate(event) {
    event.preventDefault();
    setError("");
    let stroops;
    try {
      stroops = toStroops(amount);
    } catch {
      setError("Enter a valid USDC amount with up to 7 decimals.");
      return;
    }
    if (stroops <= 0n) {
      setError("Enter a USDC amount greater than zero.");
      return;
    }
    if (stroops > MAX_STROOPS) {
      setError("The payment contract caps a single payment at 1,000 USDC.");
      return;
    }

    if (!due || new Date(`${due}T00:00:00`).getTime() < new Date().setHours(0, 0, 0, 0)) {
      setError("Choose a due date that is today or later.");
      return;
    }

    const normalized = normalizeAmount(amount);
    const id =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : String(Date.now());
    const description = (memo.trim() || `Payment to ${businessName}`).slice(
      0,
      80,
    );
    const params = new URLSearchParams({
      to: publicKey,
      amount: normalized,
      memo: description,
      b: businessName,
      id,
      due,
    });
    const url = `${window.location.origin}/pay?${params.toString()}`;
    onGenerate?.({
      id,
      amount: normalized,
      memo: description,
      due,
      url,
      createdAt: new Date().toISOString(),
    });
    setAmount("");
    setMemo("");
    setDue(defaultDueDate());
  }

  const fee = latest ? protocolFee(latest.amount) : 0;

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em]">
            Payment link
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Create a checkout link for any USDC amount
          </p>
        </div>
        <Badge tone="lime">
          <Sparkles className="h-3 w-3" />
          Fee sponsored
        </Badge>
      </div>

      <form onSubmit={handleGenerate} className="mt-4 grid gap-3 sm:grid-cols-[0.6fr_1.1fr_0.7fr_auto] sm:items-end">
        <Field label={`Amount (${usdcCode || "USDC"})`}>
          <input
            className="input-base"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
        </Field>
        <Field label="Description (optional)">
          <input
            className="input-base"
            placeholder="Table 12 · lunch"
            value={memo}
            onChange={(event) => setMemo(event.target.value)}
            maxLength={80}
          />
        </Field>
        <Field label="Due date">
          <input
            type="date"
            className="input-base"
            value={due}
            min={defaultDueDate(0)}
            onChange={(event) => setDue(event.target.value)}
          />
        </Field>
        <Button type="submit" className="h-11">
          Generate
          <ArrowUpRight className="h-4 w-4" />
        </Button>
      </form>

      {error ? (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </p>
      ) : null}

      {latest ? (
        <div className="mt-4 animate-fade-up rounded-2xl border border-line bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                Checkout link
              </p>
              <p className="mt-1 text-lg font-semibold tracking-[-0.02em]">
                {formatAmount(latest.amount, 7)} {usdcCode || "USDC"}
              </p>
              <p className="text-xs text-ink-muted">{latest.memo}</p>
              {latest.due ? (
                <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-ink-muted">
                  <Calendar className="h-3 w-3" />
                  Due {formatDate(latest.due)}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <CopyButton value={latest.url} label="Copy link" />
              <a
                href={latest.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[11px] font-semibold text-ink transition hover:bg-paper"
              >
                Open
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl bg-paper px-3 py-2.5">
            <LinkIcon className="h-4 w-4 shrink-0 text-ink-muted" />
            <p className="truncate font-mono text-[11px] text-ink-muted">
              {latest.url}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl border border-line px-3 py-2">
              <p className="text-ink-muted">Protocol fee (0.5%)</p>
              <p className="mt-0.5 font-semibold">
                {formatAmount(fee, 7)} {usdcCode || "USDC"}
              </p>
            </div>
            <div className="rounded-xl border border-line px-3 py-2">
              <p className="text-ink-muted">You receive</p>
              <p className="mt-0.5 font-semibold">
                {formatAmount(Number(latest.amount) - fee, 7)}{" "}
                {usdcCode || "USDC"}
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="lime"
              className="flex-1"
              onClick={() => onSettle?.(latest)}
              loading={settling}
            >
              <Send className="h-4 w-4" />
              {settling ? stage || "Settling payment" : "Simulate customer payment"}
            </Button>
            <p className="flex items-center gap-1.5 text-[10px] leading-relaxed text-ink-muted sm:max-w-[46%]">
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              Runs the Soroban rail when configured, otherwise records a demo
              settlement.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-paper px-5 py-7 text-center">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-white">
            <LinkIcon className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold">No links yet</p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">
            Set an amount above and generate a shareable checkout link. Customers
            pay in USDC while the relayer covers the network fee.
          </p>
        </div>
      )}

      {links.length > 1 ? (
        <div className="mt-4">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            Recent links
          </p>
          <div className="space-y-1.5">
            {links.slice(1, 4).map((link) => (
              <div
                key={link.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">
                    {formatAmount(link.amount, 7)} {usdcCode || "USDC"} · {link.memo}
                  </p>
                  <p className="text-[10px] text-ink-muted">
                    {timeAgo(link.createdAt)}
                    {link.due ? ` · due ${formatDate(link.due)}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <CopyButton value={link.url} label="Copy" />
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-1.5 text-ink-muted transition hover:bg-paper hover:text-ink"
                    aria-label="Open link"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
