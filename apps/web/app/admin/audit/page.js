"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDateTime, timeAgo } from "@/lib/format";
import { Badge, Card, Skeleton } from "@/components/ui";
import { Receipt } from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import EmptyState from "@/components/dashboard/EmptyState";

export default function AdminAuditPage() {
  const [logs, setLogs] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiFetch("/api/admin/audit")
      .then((data) => {
        if (active) setLogs(data);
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
        title="Audit log"
        description="A chronological record of platform and merchant actions."
      />

      {logs === null ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-16" />
          ))}
        </div>
      ) : logs.length ? (
        <Card padded={false}>
          <div className="divide-y divide-line">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink/5">
                    <Receipt className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold">{log.action}</p>
                      <Badge tone="neutral">{log.targetType}</Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {log.actor?.name || "System"} · {log.actor?.email || "—"}
                    </p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium">{timeAgo(log.createdAt)}</p>
                  <p className="text-[11px] text-ink-muted">
                    {formatDateTime(log.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <EmptyState
          icon={Receipt}
          title="No audit events"
          description="Platform and merchant actions will appear here."
        />
      )}
    </div>
  );
}
