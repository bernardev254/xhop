"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import {
  explorerAccountUrl,
  explorerTxUrl,
  formatAmount,
  formatDate,
  shortenAddress,
  timeAgo,
} from "@/lib/format";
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
  Bank,
  Coins,
  LinkIcon,
  Refresh,
  Send,
  Users,
  Wallet,
} from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import PaymentStatusBadge from "@/components/dashboard/PaymentStatusBadge";
import StatCard from "@/components/dashboard/StatCard";
import EmptyState from "@/components/dashboard/EmptyState";

const STATUS_TONES = {
  ACTIVE: "green",
  PENDING: "amber",
  SUSPENDED: "red",
  DISABLED: "neutral",
};

export default function AdminMerchantDetailPage() {
  const params = useParams();
  const id = params.id;
  const [merchant, setMerchant] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState("");
  const [staff, setStaff] = useState({ name: "", email: "", password: "" });

  const load = useCallback(async () => {
    try {
      const data = await apiFetch(`/api/admin/merchants/${id}`);
      setMerchant(data);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function retryTrustline() {
    setBusy("trustline");
    try {
      const result = await apiFetch(`/api/admin/merchants/${id}/trustline`, {
        method: "POST",
      });
      setToast({
        tone: "success",
        message: result.trustlineAdded
          ? "USDC trustline is ready."
          : "Wallet is funded and the trustline is already in place.",
      });
      await load();
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setBusy("");
    }
  }

  async function updateStatus(status) {
    setBusy(status);
    try {
      await apiFetch(`/api/admin/merchants/${id}`, {
        method: "PATCH",
        body: { status },
      });
      setToast({ tone: "success", message: `Merchant marked ${status}.` });
      await load();
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setBusy("");
    }
  }

  async function addStaff(event) {
    event.preventDefault();
    setBusy("staff");
    try {
      const result = await apiFetch(`/api/admin/merchants/${id}/staff`, {
        method: "POST",
        body: {
          name: staff.name.trim(),
          email: staff.email.trim(),
          password: staff.password || undefined,
        },
      });
      setStaff({ name: "", email: "", password: "" });
      setToast({
        tone: "success",
        message: `Staff added. Temporary password: ${result.temporaryPassword}`,
      });
      await load();
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setBusy("");
    }
  }

  if (error) {
    return (
      <Card>
        <p className="text-sm font-semibold text-red-700">{error}</p>
      </Card>
    );
  }

  if (!merchant) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-72" />
      </div>
    );
  }

  const wallet = merchant.wallet;
  const balances = merchant.balances;

  return (
    <div>
      <PageHeader
        title={merchant.name}
        description={`Owned by ${merchant.owner?.name} · ${merchant.owner?.email}`}
        actions={
          <>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => updateStatus("ACTIVE")}
              loading={busy === "ACTIVE"}
            >
              Activate
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => updateStatus("SUSPENDED")}
              loading={busy === "SUSPENDED"}
            >
              Suspend
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge tone={STATUS_TONES[merchant.status] || "neutral"}>
          {merchant.status}
        </Badge>
        <Badge tone="neutral">Created {formatDate(merchant.createdAt)}</Badge>
        {wallet?.trustlineStatus ? (
          <Badge
            tone={wallet.trustlineStatus === "ACTIVE" ? "green" : "amber"}
          >
            Trustline {wallet.trustlineStatus}
          </Badge>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Settled volume"
          value={formatAmount(merchant.volume.amountUsdc)}
          unit="USDC"
          note={`${merchant.volume.payments} payments`}
          icon={Coins}
          tone="dark"
        />
        <StatCard
          label="Platform fees"
          value={formatAmount(merchant.volume.feesUsdc)}
          unit="USDC"
          note={`${formatAmount(merchant.volume.netUsdc)} net`}
          icon={Bank}
          tone="lime"
        />
        <StatCard
          label="Payment links"
          value={merchant.counts.paymentLinks}
          note={`${merchant.counts.payments} total payments`}
          icon={LinkIcon}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Wallet and balances</h3>
              <p className="mt-0.5 text-xs text-ink-muted">
                Custodial Stellar wallet managed by the platform.
              </p>
            </div>
            <Wallet className="h-5 w-5 text-ink-muted" />
          </div>

          {wallet?.publicKey ? (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-ink/[0.03] px-3 py-2">
                <span className="font-mono text-xs">
                  {shortenAddress(wallet.publicKey, 8)}
                </span>
                <CopyButton value={wallet.publicKey} />
                <a
                  href={explorerAccountUrl(wallet.publicKey)}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-ink"
                >
                  Explorer
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-white p-3">
                  <p className="text-[11px] uppercase tracking-wide text-ink-muted">
                    USDC
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    {balances?.usdc
                      ? formatAmount(balances.usdc.balance)
                      : "0.00"}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {balances?.exists ? "Account active" : "Account not funded"}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-white p-3">
                  <p className="text-[11px] uppercase tracking-wide text-ink-muted">
                    XLM
                  </p>
                  <p className="mt-1 text-xl font-semibold">
                    {balances?.native
                      ? formatAmount(balances.native.balance)
                      : "0.00"}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Network fees and reserves
                  </p>
                </div>
              </div>

              {merchant.balanceError ? (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  {merchant.balanceError}
                </p>
              ) : null}

              {wallet.trustlineStatus !== "ACTIVE" ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs font-semibold text-amber-900">
                    Onboarding incomplete
                  </p>
                  <p className="mt-1 text-[11px] text-amber-800">
                    {wallet.onboardingError ||
                      "Fund the wallet and add the USDC trustline."}
                  </p>
                  <Button
                    size="sm"
                    className="mt-3"
                    onClick={retryTrustline}
                    loading={busy === "trustline"}
                  >
                    <Refresh className="h-3.5 w-3.5" />
                    Retry onboarding
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <EmptyState
              icon={Wallet}
              title="No wallet"
              description="This merchant does not have a custodial wallet yet."
            />
          )}
        </Card>

        <Card>
          <h3 className="text-sm font-semibold">Add staff</h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            Staff can create links and view payments.
          </p>
          <form className="mt-4 space-y-3" onSubmit={addStaff}>
            <Field label="Name">
              <input
                required
                value={staff.name}
                onChange={(event) =>
                  setStaff((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                className="input-base"
                placeholder="Staff name"
              />
            </Field>
            <Field label="Email">
              <input
                type="email"
                required
                value={staff.email}
                onChange={(event) =>
                  setStaff((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                className="input-base"
                placeholder="staff@business.com"
              />
            </Field>
            <Field label="Temporary password" hint="Optional. Generated if blank.">
              <input
                type="text"
                minLength={8}
                value={staff.password}
                onChange={(event) =>
                  setStaff((current) => ({
                    ...current,
                    password: event.target.value,
                  }))
                }
                className="input-base"
                placeholder="Optional"
              />
            </Field>
            <Button
              type="submit"
              className="w-full"
              loading={busy === "staff"}
            >
              <Users className="h-4 w-4" />
              Add staff member
            </Button>
          </form>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="text-sm font-semibold">Team</h3>
          <div className="mt-3 space-y-2">
            {(merchant.members || []).map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2.5"
              >
                <div>
                  <p className="text-sm font-medium">{member.user?.name}</p>
                  <p className="text-[11px] text-ink-muted">
                    {member.user?.email}
                  </p>
                </div>
                <Badge tone="neutral">{member.role}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold">Payment links</h3>
          <div className="mt-3 space-y-2">
            {merchant.paymentLinks?.length ? (
              merchant.paymentLinks.slice(0, 6).map((link) => (
                <div
                  key={link.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {link.title || "Payment link"}
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      {formatAmount(link.amountUsdc)} USDC · {link.status}
                    </p>
                  </div>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink-muted hover:text-ink"
                    aria-label="Open link"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                </div>
              ))
            ) : (
              <p className="rounded-xl bg-ink/[0.03] px-4 py-6 text-center text-xs text-ink-muted">
                No payment links yet.
              </p>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <h3 className="text-sm font-semibold">Recent payments</h3>
        {merchant.payments?.length ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                  <th className="pb-2 font-semibold">Reference</th>
                  <th className="pb-2 font-semibold">Link</th>
                  <th className="pb-2 text-right font-semibold">Amount</th>
                  <th className="pb-2 font-semibold">Status</th>
                  <th className="pb-2 text-right font-semibold">When</th>
                </tr>
              </thead>
              <tbody>
                {merchant.payments.slice(0, 10).map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-b border-line/70 last:border-0"
                  >
                    <td className="py-3">
                      <p className="font-medium">{payment.reference}</p>
                      <p className="text-[11px] text-ink-muted">
                        {shortenAddress(payment.txHash, 6) || "No tx hash"}
                      </p>
                    </td>
                    <td className="py-3 text-ink-muted">
                      {payment.link?.title || "—"}
                    </td>
                    <td className="py-3 text-right font-medium">
                      {formatAmount(payment.amountUsdc)} USDC
                    </td>
                    <td className="py-3">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                    <td className="py-3 text-right text-xs text-ink-muted">
                      {payment.txHash ? (
                        <a
                          href={explorerTxUrl(payment.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:text-ink"
                        >
                          {timeAgo(payment.createdAt)}
                        </a>
                      ) : (
                        timeAgo(payment.createdAt)
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-3 rounded-xl bg-ink/[0.03] px-4 py-6 text-center text-xs text-ink-muted">
            No payments yet.
          </p>
        )}
      </Card>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
