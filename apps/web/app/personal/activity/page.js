"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  explorerTxUrl,
  formatAmount,
  formatDateTime,
  shortenAddress,
} from "@/lib/format";
import { Card, Skeleton } from "@/components/ui";
import { Receipt } from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import EmptyState from "@/components/dashboard/EmptyState";

export default function PersonalActivityPage() {
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/api/personal/payments")
      .then((data) => {
        if (active) setPayments(data);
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

  return (
    <div>
      <PageHeader
        title="Activity"
        description="Your USDC payments, references, and transaction hashes."
      />

      {payments === null ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
      ) : payments.length ? (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-ink/[0.02] text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-5 py-3 font-semibold">Reference</th>
                  <th className="px-5 py-3 font-semibold">To</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 text-right font-semibold">Date</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-b border-line/70 last:border-0"
                  >
                    <td className="px-5 py-3">
                      <p className="font-medium">{payment.reference}</p>
                      <p className="text-[11px] text-ink-muted">
                        {payment.metadata?.memo || "No memo"}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium">
                        {payment.merchant?.name || "Stellar address"}
                      </p>
                      <p className="font-mono text-[11px] text-ink-muted">
                        {shortenAddress(payment.destinationAddress, 6)}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-right font-medium">
                      {formatAmount(payment.amountUsdc)} USDC
                    </td>
                    <td className="px-5 py-3">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                    <td className="px-5 py-3 text-xs text-ink-muted">
                      {payment.method}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-ink-muted">
                      {payment.txHash ? (
                        <a
                          href={explorerTxUrl(payment.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-ink"
                        >
                          {formatDateTime(payment.createdAt)}
                        </a>
                      ) : (
                        formatDateTime(payment.createdAt)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <EmptyState
          icon={Receipt}
          title="No activity yet"
          description="Send your first USDC payment to see it here."
        />
      )}
    </div>
  );
}
