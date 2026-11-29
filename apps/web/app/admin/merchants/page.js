"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatAmount, shortenAddress } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Field,
  Modal,
  Skeleton,
  Toast,
} from "@/components/ui";
import {
  ArrowUpRight,
  Check,
  Plus,
  Store,
  Wallet,
} from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import EmptyState from "@/components/dashboard/EmptyState";

const STATUS_TONES = {
  ACTIVE: "green",
  PENDING: "amber",
  SUSPENDED: "red",
  DISABLED: "neutral",
};

export default function AdminMerchantsPage() {
  const [merchants, setMerchants] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    businessName: "",
    ownerName: "",
    email: "",
    password: "",
    localCurrency: "KES",
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState(null);

  async function load() {
    try {
      const data = await apiFetch("/api/admin/merchants");
      setMerchants(data);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const data = await apiFetch("/api/admin/merchants", {
        method: "POST",
        body: {
          businessName: form.businessName.trim(),
          ownerName: form.ownerName.trim(),
          email: form.email.trim(),
          password: form.password || undefined,
          localCurrency: form.localCurrency,
        },
      });
      setResult(data);
      setOpen(false);
      setForm({
        businessName: "",
        ownerName: "",
        email: "",
        password: "",
        localCurrency: "KES",
      });
      setToast({
        tone: data.onboardingError ? "info" : "success",
        message: data.onboardingError
          ? `Merchant created, but onboarding needs attention: ${data.onboardingError}`
          : "Merchant created and wallet onboarded.",
      });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Merchants"
        description="Create merchant accounts, custodial wallets, and USDC trustlines."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Onboard merchant
          </Button>
        }
      />

      {error && !open ? (
        <Card className="mb-4 border-red-200 bg-red-50">
          <p className="text-sm font-medium text-red-700">{error}</p>
        </Card>
      ) : null}

      {result ? (
        <Card className="mb-4 border-emerald-200 bg-emerald-50">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                {result.merchant.name} is ready for handoff
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                Share the temporary password with the owner. They can change it
                after signing in.
              </p>
              <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 font-mono text-xs text-ink ring-1 ring-emerald-200">
                {result.temporaryPassword}
                <CopyButton value={result.temporaryPassword} label="Copy" />
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setResult(null)}>
              Dismiss
            </Button>
          </div>
        </Card>
      ) : null}

      {merchants === null ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-48" />
          ))}
        </div>
      ) : merchants.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {merchants.map((merchant) => (
            <Card key={merchant.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-lime">
                    <Store className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{merchant.name}</h3>
                    <p className="text-xs text-ink-muted">
                      {merchant.owner?.email}
                    </p>
                  </div>
                </div>
                <Badge tone={STATUS_TONES[merchant.status] || "neutral"}>
                  {merchant.status}
                </Badge>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-ink/[0.03] p-3 text-center">
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-ink-muted">
                    Volume
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {formatAmount(merchant.volume.amountUsdc)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-ink-muted">
                    Payments
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {merchant.volume.payments}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-ink-muted">
                    Links
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    {merchant.counts.paymentLinks}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-muted">Wallet</span>
                  <span className="flex items-center gap-1 font-mono">
                    <Wallet className="h-3.5 w-3.5" />
                    {shortenAddress(merchant.wallet?.publicKey, 6) || "Pending"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-ink-muted">Trustline</span>
                  <span className="flex items-center gap-1 font-medium">
                    {merchant.wallet?.trustlineStatus === "ACTIVE" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : null}
                    {merchant.wallet?.trustlineStatus || "PENDING"}
                  </span>
                </div>
              </div>

              <Link
                href={`/admin/merchants/${merchant.id}`}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition hover:gap-2.5"
              >
                Open merchant
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Store}
          title="No merchants yet"
          description="Create the first merchant account to generate a custodial wallet and USDC trustline."
          action={
            <Button size="sm" onClick={() => setOpen(true)}>
              Onboard merchant
            </Button>
          }
        />
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Onboard a merchant"
      >
        <form className="space-y-4" onSubmit={handleSubmit}>
          <Field label="Business name">
            <input
              required
              value={form.businessName}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  businessName: event.target.value,
                }))
              }
              className="input-base"
              placeholder="Kilimani Coffee Co."
            />
          </Field>
          <Field label="Owner name">
            <input
              required
              value={form.ownerName}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  ownerName: event.target.value,
                }))
              }
              className="input-base"
              placeholder="Amina Otieno"
            />
          </Field>
          <Field label="Owner email">
            <input
              type="email"
              required
              value={form.email}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  email: event.target.value,
                }))
              }
              className="input-base"
              placeholder="owner@business.com"
            />
          </Field>
          <Field
            label="Temporary password"
            hint="Leave blank to generate a secure temporary password."
          >
            <input
              type="text"
              minLength={8}
              value={form.password}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  password: event.target.value,
                }))
              }
              className="input-base"
              placeholder="Optional"
            />
          </Field>
          <Field label="Local currency">
            <select
              value={form.localCurrency}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  localCurrency: event.target.value,
                }))
              }
              className="input-base"
            >
              <option value="KES">KES</option>
              <option value="USD">USD</option>
            </select>
          </Field>
          {error ? (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={submitting} disabled={submitting}>
              Create merchant
            </Button>
          </div>
        </form>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
