"use client";

import { useCallback, useEffect, useState } from "react";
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

const STATUSES = ["", "SETTLED", "PENDING", "FAILED", "CANCELLED"];

export default function MerchantPaymentsPage() {
  const [payments, setPayments] = useState(null);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const query = status ? `?status=${status}` : "";
      const data = await apiFetch(`/api/merchant/payments${query}`);
      setPayments(data);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [status]);

  useEffect(() => {
    setPayments(null);
    load();
  }, [load]);

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Every payment attempt, settlement, and payout reference."
        actions={
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="input-base h-9 w-auto text-xs"
          >
            {STATUSES.map((item) => (
              <option key={item || "all"} value={item}>
                {item ? item.toLowerCase() : "All statuses"}
              </option>
            ))}
          </select>
        }
      />

      {error ? (
        <Card className="border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-700">{error}</p>
        </Card>
      ) : payments === null ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
      ) : payments.length ? (
        <Card padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-ink/[0.02] text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="px-5 py-3 font-semibold">Reference</th>
                  <th className="px-5 py-3 font-semibold">Link</th>
                  <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  <th className="px-5 py-3 text-right font-semibold">Fee</th>
                  <th className="px-5 py-3 text-right font-semibold">Net</th>
                  <th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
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
                        {shortenAddress(payment.txHash, 6) || "No tx hash"}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-ink-muted">
                      {payment.link?.title || "—"}
                    </td>
                    <td className="px-5 py-3 text-right font-medium">
                      {formatAmount(payment.amountUsdc)}
                    </td>
                    <td className="px-5 py-3 text-right text-ink-muted">
                      {formatAmount(payment.feeUsdc)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {formatAmount(payment.netUsdc)}
                    </td>
                    <td className="px-5 py-3 text-xs text-ink-muted">
                      {payment.method}
                    </td>
                    <td className="px-5 py-3">
                      <PaymentStatusBadge status={payment.status} />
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
          title="No payments found"
          description="Payments will appear here as customers check out with your links."
        />
      )}
    </div>
  );
}
