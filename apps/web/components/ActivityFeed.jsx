"use client";

import { useState } from "react";
import { Badge, Card } from "./ui";
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  Plus,
  Shield,
  Sparkles,
} from "./icons";
import {
  explorerTxUrl,
  formatAmount,
  formatDateTime,
  shortenAddress,
  timeAgo,
} from "@/lib/format";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "payment", label: "Payments" },
  { id: "trustline", label: "Trustlines" },
  { id: "funding", label: "Funding" },
];

const TYPE_META = {
  payment: { icon: ArrowDownLeft, className: "bg-lime/60 text-ink" },
  funding: { icon: Plus, className: "bg-emerald-50 text-emerald-700" },
  withdrawal: { icon: ArrowUpRight, className: "bg-violet/10 text-violet" },
  trustline: { icon: Shield, className: "bg-ink/5 text-ink" },
  sponsorship: { icon: Sparkles, className: "bg-amber-50 text-amber-700" },
};

const STATUS_META = {
  settled: { tone: "green", label: "Settled" },
  simulated: { tone: "blue", label: "Simulated" },
  processing: { tone: "amber", label: "Processing" },
  pending: { tone: "amber", label: "Pending" },
  failed: { tone: "red", label: "Failed" },
};

export default function ActivityFeed({ activity = [], onClear }) {
  const [filter, setFilter] = useState("all");

  const filtered =
    filter === "all"
      ? activity
      : activity.filter((entry) => {
          if (filter === "payment") {
            return entry.type === "payment" || entry.type === "withdrawal";
          }
          return entry.type === filter;
        });

  function countFor(id) {
    if (id === "all") return activity.length;
    if (id === "payment") {
      return activity.filter(
        (entry) => entry.type === "payment" || entry.type === "withdrawal",
      ).length;
    }
    return activity.filter((entry) => entry.type === id).length;
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold tracking-[-0.02em]">Activity</h2>
            <Badge tone="green">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live
            </Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Payments, trustlines, and Soroban fee receipts
          </p>
        </div>
        {onClear && activity.length ? (
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Clear this browser's activity log?")) {
                onClear();
              }
            }}
            className="text-[11px] font-semibold text-ink-muted transition hover:text-ink"
          >
            Clear log
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex gap-1 overflow-x-auto scrollbar-none">
        {FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition ${
              filter === item.id
                ? "bg-ink text-white"
                : "bg-paper text-ink-muted hover:text-ink"
            }`}
          >
            {item.label}
            <span
              className={`rounded-full px-1.5 text-[10px] ${
                filter === item.id ? "bg-white/15" : "bg-ink/5"
              }`}
            >
              {countFor(item.id)}
            </span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-paper px-5 py-10 text-center">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-white">
            <Activity className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-semibold">No activity yet</p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-ink-muted">
            Generate a payment link, add a trustline, or fund the wallet to see
            entries here.
          </p>
        </div>
      ) : (
        <div className="mt-3 -mx-5 overflow-x-auto scrollbar-none sm:-mx-6">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="border-y border-line bg-paper/60 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                <th className="px-5 py-2.5 font-semibold sm:px-6">Activity</th>
                <th className="px-3 py-2.5 font-semibold">Amount</th>
                <th className="px-3 py-2.5 font-semibold">Sponsorship</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-5 py-2.5 text-right font-semibold sm:px-6">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((entry) => {
                const meta = TYPE_META[entry.type] || TYPE_META.payment;
                const Icon = meta.icon;
                const status = STATUS_META[entry.status] || {
                  tone: "neutral",
                  label: entry.status || "Logged",
                };
                return (
                  <tr
                    key={entry.id}
                    className="bg-cream transition hover:bg-white"
                  >
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${meta.className}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">
                            {entry.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <p className="truncate text-[11px] text-ink-muted">
                              {entry.description || entry.asset || "Stellar"}
                            </p>
                            {entry.txHash ? (
                              entry.mode === "onchain" ? (
                                <a
                                  href={explorerTxUrl(entry.txHash)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-muted transition hover:text-ink"
                                >
                                  {shortenAddress(entry.txHash, 4)}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                <span className="font-mono text-[10px] text-ink-muted/70">
                                  demo · {shortenAddress(entry.txHash, 4)}
                                </span>
                              )
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      {entry.amount ? (
                        <div>
                          <p className="text-sm font-semibold">
                            {formatAmount(entry.amount, 7)}
                          </p>
                          <p className="text-[10px] uppercase tracking-[0.1em] text-ink-muted">
                            {entry.asset || "USDC"}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      {entry.sponsored ? (
                        <Badge tone="lime">
                          <Sparkles className="h-3 w-3" />
                          Sponsored
                        </Badge>
                      ) : (
                        <span className="text-xs text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right sm:px-6">
                      <p
                        className="text-xs font-medium text-ink-muted"
                        title={formatDateTime(entry.createdAt)}
                      >
                        {timeAgo(entry.createdAt)}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
