"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { defaultDueDate, formatAmount, formatDate } from "@/lib/format";
import { formatLocal, usdcToLocal } from "@/lib/currency";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Field,
  Skeleton,
  Toast,
} from "@/components/ui";
import {
  ArrowUpRight,
  LinkIcon,
  Plus,
  Refresh,
} from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import EmptyState from "@/components/dashboard/EmptyState";

const STATUS_TONES = {
  ACTIVE: "green",
  PAID: "blue",
  CANCELLED: "neutral",
  EXPIRED: "amber",
};

export default function MerchantLinksPage() {
  const [links, setLinks] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [form, setForm] = useState({
    title: "",
    amountUsdc: "",
    dueDate: defaultDueDate(7),
    description: "",
  });

  async function load() {
    try {
      const data = await apiFetch("/api/merchant/payment-links");
      setLinks(data);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createLink(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const link = await apiFetch("/api/merchant/payment-links", {
        method: "POST",
        body: {
          title: form.title.trim() || undefined,
          amountUsdc: form.amountUsdc,
          dueDate: form.dueDate || undefined,
          description: form.description.trim() || undefined,
        },
      });
      setForm({
        title: "",
        amountUsdc: "",
        dueDate: defaultDueDate(7),
        description: "",
      });
      setToast({ tone: "success", message: "Payment link created." });
      await load();
      if (link?.url) {
        setToast({ tone: "success", message: `Link ready: ${link.url}` });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(link, status) {
    setBusyId(link.id);
    try {
      await apiFetch(`/api/merchant/payment-links/${link.id}`, {
        method: "PATCH",
        body: { status },
      });
      setToast({ tone: "success", message: `Link marked ${status}.` });
      await load();
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setBusyId("");
    }
  }

  return (
    <div>
      <PageHeader
        title="Payment links"
        description="Create shareable USDC checkout links for your customers."
      />

      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="h-fit">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">New payment link</h3>
          </div>
          <form className="mt-4 space-y-3" onSubmit={createLink}>
            <Field label="Title" hint="Shown to the customer at checkout.">
              <input
                value={form.title}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                className="input-base"
                placeholder="Invoice #1042"
                maxLength={120}
              />
            </Field>
            <Field label="Amount (USDC)" hint="Maximum 1,000 USDC per link.">
              <input
                type="number"
                required
                min="0.01"
                max="1000"
                step="0.01"
                value={form.amountUsdc}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    amountUsdc: event.target.value,
                  }))
                }
                className="input-base"
                placeholder="125.00"
              />
            </Field>
            {form.amountUsdc ? (
              <p className="text-xs text-ink-muted">
                ≈ {formatLocal(usdcToLocal(form.amountUsdc))}
              </p>
            ) : null}
            <Field label="Due date">
              <input
                type="date"
                value={form.dueDate}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    dueDate: event.target.value,
                  }))
                }
                className="input-base"
              />
            </Field>
            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                className="input-base min-h-20 resize-y"
                placeholder="What is this payment for?"
                maxLength={500}
              />
            </Field>
            {error ? (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            ) : null}
            <Button
              type="submit"
              className="w-full"
              loading={submitting}
              disabled={submitting}
            >
              <LinkIcon className="h-4 w-4" />
              Create link
            </Button>
          </form>
        </Card>

        <div className="space-y-3">
          {links === null ? (
            Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-36" />
            ))
          ) : links.length ? (
            links.map((link) => (
              <Card key={link.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">
                        {link.title || "Payment link"}
                      </h3>
                      <Badge tone={STATUS_TONES[link.status] || "neutral"}>
                        {link.status}
                      </Badge>
                    </div>
                    {link.description ? (
                      <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                        {link.description}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs text-ink-muted">
                      Created {formatDate(link.createdAt)}
                      {link.dueDate ? ` · Due ${formatDate(link.dueDate)}` : ""}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xl font-semibold tracking-tight">
                      {formatAmount(link.amountUsdc)}{" "}
                      <span className="text-xs text-ink-muted">USDC</span>
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      ≈ {formatLocal(usdcToLocal(link.amountUsdc))}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-ink/[0.03] px-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink-muted">
                    {link.url}
                  </span>
                  <CopyButton value={link.url} label="Copy link" />
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-ink"
                  >
                    Open
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {link.status === "ACTIVE" ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => updateStatus(link, "CANCELLED")}
                      loading={busyId === link.id}
                    >
                      Cancel link
                    </Button>
                  ) : null}
                  {link.status === "CANCELLED" ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => updateStatus(link, "ACTIVE")}
                      loading={busyId === link.id}
                    >
                      <Refresh className="h-3.5 w-3.5" />
                      Reactivate
                    </Button>
                  ) : null}
                </div>
              </Card>
            ))
          ) : (
            <EmptyState
              icon={LinkIcon}
              title="No payment links yet"
              description="Create a link to start accepting USDC from customers."
            />
          )}
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
