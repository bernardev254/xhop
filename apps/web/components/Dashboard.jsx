"use client";

import { useCallback, useEffect, useState } from "react";
import Logo from "./Logo";
import BalanceCard from "./BalanceCard";
import FundingPanel from "./FundingPanel";
import PaymentLinkCard from "./PaymentLinkCard";
import ActivityFeed from "./ActivityFeed";
import RelayerCard from "./RelayerCard";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Modal,
  Toast,
} from "./ui";
import {
  Activity,
  ArrowUpRight,
  Eye,
  EyeOff,
  LinkIcon,
  Lock,
  Refresh,
  Sparkles,
  Wallet,
} from "./icons";
import { config } from "@/lib/config";
import {
  addUsdcTrustline,
  fetchBalances,
  fundWithFriendbot,
  getUsdcSac,
  protocolFee,
  removeUsdcTrustline,
  settleUsdcPaymentOnChain,
  simulateTxHash,
  stellarErrorMessage,
} from "@/lib/stellar";
import {
  addActivity,
  clearActivity,
  loadActivity,
  loadDemoCustomer,
  loadPaymentLinks,
  saveDemoCustomer,
  savePaymentLink,
  updateActivity,
} from "@/lib/store";
import {
  createId,
  explorerAccountUrl,
  formatAmount,
  shortenAddress,
} from "@/lib/format";

function StatCard({ icon: Icon, label, value, unit, note }) {
  return (
    <Card padded={false} className="p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-paper">
          <Icon className="h-4 w-4" />
        </span>
        <ArrowUpRight className="h-4 w-4 text-ink-muted/40" />
      </div>
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
        {label}
      </p>
      <div className="mt-1 flex items-baseline gap-1.5">
        <p className="text-2xl font-semibold tracking-[-0.03em]">{value}</p>
        {unit ? (
          <span className="text-[11px] font-semibold text-ink-muted">
            {unit}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-[11px] text-ink-muted">{note}</p>
    </Card>
  );
}

export default function Dashboard({ business, onSignOut }) {
  const [balances, setBalances] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState("");
  const [activity, setActivity] = useState([]);
  const [links, setLinks] = useState([]);
  const [relayer, setRelayer] = useState(null);
  const [action, setAction] = useState(null);
  const [settling, setSettling] = useState(false);
  const [settleStage, setSettleStage] = useState("");
  const [toast, setToast] = useState(null);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [phraseRevealed, setPhraseRevealed] = useState(false);

  const firstName = business.ownerName?.split(" ")[0] || "there";
  const treasury = config.treasury || "";
  const words = business.mnemonic ? business.mnemonic.split(" ") : [];

  const notify = useCallback((message, tone = "success") => {
    setToast({ message, tone, id: Date.now() });
  }, []);

  const refreshBalances = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setBalanceLoading(true);
      setBalanceError("");
      try {
        const data = await fetchBalances(business.publicKey);
        setBalances(data);
      } catch (error) {
        setBalanceError(stellarErrorMessage(error));
      } finally {
        setBalanceLoading(false);
      }
    },
    [business.publicKey],
  );

  useEffect(() => {
    refreshBalances();
    const interval = window.setInterval(
      () => refreshBalances({ silent: true }),
      30_000,
    );
    const onFocus = () => refreshBalances({ silent: true });
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshBalances]);

  useEffect(() => {
    let active = true;
    fetch("/api/relay", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        if (active) setRelayer(data);
      })
      .catch(() => {
        if (active) setRelayer({ configured: false });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setActivity(loadActivity(business.publicKey));
    setLinks(loadPaymentLinks(business.publicKey));

    const sync = () => {
      setActivity(loadActivity(business.publicKey));
      setLinks(loadPaymentLinks(business.publicKey));
    };
    const onStorage = (event) => {
      if (!event.key || event.key.includes(business.publicKey)) sync();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("xhop:activity", sync);
    window.addEventListener("focus", sync);
    const interval = window.setInterval(sync, 10_000);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("xhop:activity", sync);
      window.removeEventListener("focus", sync);
      window.clearInterval(interval);
    };
  }, [business.publicKey]);

  function pushActivity(entry) {
    const next = addActivity(business.publicKey, entry);
    setActivity(next);
  }

  async function handleAddTrustline() {
    setAction("trustline-add");
    try {
      const result = await addUsdcTrustline(business.mnemonic);
      pushActivity({
        id: createId(),
        type: "trustline",
        title: "USDC trustline added",
        description: `${config.usdcCode} issued by ${shortenAddress(config.usdcIssuer, 6)}`,
        asset: config.usdcCode,
        status: "settled",
        sponsored: false,
        txHash: result.hash,
        mode: "onchain",
        createdAt: new Date().toISOString(),
      });
      notify("USDC trustline added to your business wallet.");
      await refreshBalances({ silent: true });
    } catch (error) {
      notify(stellarErrorMessage(error), "error");
    } finally {
      setAction(null);
    }
  }

  async function handleRemoveTrustline() {
    setAction("trustline-remove");
    try {
      const result = await removeUsdcTrustline(business.mnemonic);
      pushActivity({
        id: createId(),
        type: "trustline",
        title: "USDC trustline removed",
        description: `Zero balance confirmed for ${config.usdcCode}`,
        asset: config.usdcCode,
        status: "settled",
        sponsored: false,
        txHash: result.hash,
        mode: "onchain",
        createdAt: new Date().toISOString(),
      });
      notify("USDC trustline removed.");
      await refreshBalances({ silent: true });
    } catch (error) {
      notify(stellarErrorMessage(error), "error");
    } finally {
      setAction(null);
    }
  }

  async function handleFund() {
    setAction("fund");
    try {
      const result = await fundWithFriendbot(business.publicKey);
      pushActivity({
        id: createId(),
        type: "funding",
        title: balances?.exists ? "Friendbot top-up" : "Account created",
        description: "Testnet XLM from Friendbot",
        asset: "XLM",
        status: "settled",
        sponsored: false,
        txHash: result?.hash || null,
        mode: "onchain",
        createdAt: new Date().toISOString(),
      });
      notify(
        balances?.exists
          ? "Friendbot top-up submitted."
          : "Business account created on Stellar testnet.",
      );
      await refreshBalances({ silent: true });
    } catch (error) {
      const message = stellarErrorMessage(error);
      if (/already|funded|exists/i.test(message)) {
        notify(
          "This testnet account is already funded. Friendbot only tops up new accounts.",
          "info",
        );
        await refreshBalances({ silent: true });
      } else {
        notify(message, "error");
      }
    } finally {
      setAction(null);
    }
  }

  async function handleWithdraw({ amount, anchor, destination, rate }) {
    const available = Number(balances?.usdc?.balance || 0);
    if (!available) {
      notify("Add a USDC trustline and receive USDC before withdrawing.", "error");
      return false;
    }
    if (Number(amount) > available) {
      notify("Amount exceeds your available USDC balance.", "error");
      return false;
    }

    const id = createId();
    pushActivity({
      id,
      type: "withdrawal",
      title: `Off-ramp to ${anchor}`,
      description: destination,
      amount,
      asset: config.usdcCode,
      status: "processing",
      sponsored: false,
      txHash: null,
      mode: "simulated",
      createdAt: new Date().toISOString(),
      meta: { rate },
    });
    window.setTimeout(() => {
      const next = updateActivity(business.publicKey, id, {
        status: "settled",
        description: `${destination} · anchor payout simulated`,
      });
      setActivity(next);
    }, 3800);
    notify(`Off-ramp request to ${anchor} simulated.`, "success");
    return true;
  }

  function handleGenerateLink(link) {
    const next = savePaymentLink(business.publicKey, link);
    setLinks(next);
    notify("Payment link ready to share.");
  }

  async function handleSettle(link) {
    setSettling(true);
    setSettleStage("Checking relayer");
    try {
      let sponsor = relayer;
      if (!sponsor) {
        try {
          sponsor = await fetch("/api/relay", { cache: "no-store" }).then(
            (response) => response.json(),
          );
          setRelayer(sponsor);
        } catch {
          sponsor = { configured: false };
        }
      }

      const sponsorTreasury = config.treasury || "";
      let onchainError = null;

      if (config.contractId && sponsor?.configured && sponsorTreasury) {
        try {
          const demoCustomer = loadDemoCustomer(business.publicKey);
          const result = await settleUsdcPaymentOnChain({
            merchantMnemonic: business.mnemonic,
            customerMnemonic: demoCustomer?.mnemonic,
            amountUsdc: link.amount,
            treasury: sponsorTreasury,
            contractId: config.contractId,
            usdcSac: getUsdcSac(),
            onStage: (stage) => setSettleStage(stage),
            onCustomerMnemonic: (mnemonic) => {
              saveDemoCustomer(business.publicKey, {
                mnemonic,
                createdAt: new Date().toISOString(),
              });
            },
          });

          const onchainStatus =
            result.status === "pending" ? "pending" : "settled";
          pushActivity({
            id: createId(),
            type: "payment",
            title: "Payment received",
            description: link.memo,
            amount: link.amount,
            asset: config.usdcCode,
            status: onchainStatus,
            sponsored: true,
            txHash: result.hash,
            mode: "onchain",
            createdAt: new Date().toISOString(),
            meta: {
              fee: protocolFee(link.amount),
              linkId: link.id,
              feeSource: result.feeSource,
            },
          });
          notify(
            onchainStatus === "pending"
              ? "Payment submitted on Stellar. Waiting for confirmation."
              : "Payment settled on Stellar. The relayer sponsored the fee.",
            onchainStatus === "pending" ? "info" : "success",
          );
          await refreshBalances({ silent: true });
          return;
        } catch (error) {
          onchainError = stellarErrorMessage(error);
        }
      }

      setSettleStage("Recording simulated settlement");
      const txHash = simulateTxHash();
      pushActivity({
        id: createId(),
        type: "payment",
        title: "Payment received",
        description: link.memo,
        amount: link.amount,
        asset: config.usdcCode,
        status: "simulated",
        sponsored: false,
        txHash,
        mode: "simulated",
        createdAt: new Date().toISOString(),
        meta: {
          fee: protocolFee(link.amount),
          linkId: link.id,
          reason: onchainError,
        },
      });

      notify(
        onchainError
          ? `On-chain demo unavailable: ${onchainError} Recorded a simulated settlement.`
          : "Customer payment simulated and added to the activity log.",
        onchainError ? "info" : "success",
      );
      await refreshBalances({ silent: true });
    } finally {
      setSettling(false);
      setSettleStage("");
    }
  }

  function handleClearActivity() {
    clearActivity(business.publicKey);
    setActivity([]);
    notify("Activity log cleared.", "info");
  }

  const sponsoredCount = activity.filter((entry) => entry.sponsored).length;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Logo />
            <span className="hidden h-6 w-px bg-line sm:block" />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-xs font-semibold">{business.name}</p>
              <p className="truncate font-mono text-[10px] text-ink-muted">
                {shortenAddress(business.publicKey, 6)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Badge tone="neutral" className="hidden sm:inline-flex">
              {config.network}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRecoveryOpen(true)}
              aria-label="Open business wallet"
            >
              <Lock className="h-4 w-4" />
              <span className="hidden sm:inline">Wallet</span>
            </Button>
            <Button variant="secondary" size="sm" onClick={onSignOut}>
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <Badge tone="lime">Testnet workspace</Badge>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Welcome back, {firstName}.
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {business.name} · {business.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => refreshBalances()}
              loading={balanceLoading}
            >
              <Refresh className="h-4 w-4" />
              Refresh
            </Button>
            <a
              href={explorerAccountUrl(business.publicKey)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink-soft"
            >
              Explorer
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={Wallet}
            label="USDC available"
            value={formatAmount(balances?.usdc?.balance || 0, 7)}
            unit={config.usdcCode}
            note={balances?.usdc ? "Trustline active" : "No trustline yet"}
          />
          <StatCard
            icon={Activity}
            label="XLM balance"
            value={formatAmount(balances?.native?.balance || 0)}
            unit="XLM"
            note="Fees and reserves"
          />
          <StatCard
            icon={Sparkles}
            label="Sponsored"
            value={sponsoredCount}
            note="Soroban fee receipts"
          />
          <StatCard
            icon={LinkIcon}
            label="Payment links"
            value={links.length}
            note="Shareable checkouts"
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <BalanceCard
              balances={balances}
              loading={balanceLoading}
              error={balanceError}
              onRefresh={refreshBalances}
              onAddTrustline={handleAddTrustline}
              onRemoveTrustline={handleRemoveTrustline}
              onFund={handleFund}
              action={action}
              usdcCode={config.usdcCode}
              usdcIssuer={config.usdcIssuer}
            />
            <PaymentLinkCard
              links={links}
              businessName={business.name}
              publicKey={business.publicKey}
              onGenerate={handleGenerateLink}
              onSettle={handleSettle}
              settling={settling}
              stage={settleStage}
              usdcCode={config.usdcCode}
            />
          </div>

          <div className="space-y-4 lg:col-span-5">
            <FundingPanel
              usdcBalance={balances?.usdc?.balance || 0}
              xlmBalance={balances?.native?.balance || 0}
              onFund={handleFund}
              onWithdraw={handleWithdraw}
              funding={action === "fund"}
              accountExists={Boolean(balances?.exists)}
            />
            <RelayerCard
              relayer={relayer}
              contractId={config.contractId}
              treasury={treasury}
              network={config.network}
            />
            <Card className="bg-lime">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-ink text-lime">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Fee-free for customers</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink/70">
                    The relayer wraps eligible checkout transactions in a fee
                    bump. Your customer only needs USDC, not XLM.
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:col-span-12">
            <ActivityFeed activity={activity} onClear={handleClearActivity} />
          </div>
        </div>

        <footer className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-line pt-5 text-[11px] text-ink-muted sm:flex-row">
          <p>
            {business.name} · Xhop merchant workspace
          </p>
          <p>Stellar {config.network} · USDC · Soroban</p>
        </footer>
      </main>

      <Modal
        open={recoveryOpen}
        onClose={() => {
          setRecoveryOpen(false);
          setPhraseRevealed(false);
        }}
        title="Business wallet"
      >
        <div className="space-y-3">
          <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Public key
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="truncate font-mono text-[11px]">
                {business.publicKey}
              </p>
              <CopyButton value={business.publicKey} />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <p className="text-ink-muted">Business</p>
                <p className="mt-0.5 font-semibold">{business.name}</p>
              </div>
              <div>
                <p className="text-ink-muted">Owner</p>
                <p className="mt-0.5 font-semibold">{business.ownerName}</p>
              </div>
              <div>
                <p className="text-ink-muted">Network</p>
                <p className="mt-0.5 font-semibold">{config.network}</p>
              </div>
              <div>
                <p className="text-ink-muted">Email</p>
                <p className="mt-0.5 truncate font-semibold">{business.email}</p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5">
            <p className="text-[11px] leading-relaxed text-amber-900">
              Keep this phrase offline. Xhop stores it in this browser and cannot
              recover it for you.
            </p>
          </div>

          <div className="relative rounded-2xl border border-line bg-ink p-4 text-white">
            <div
              className={`grid grid-cols-3 gap-x-3 gap-y-2 font-mono text-[11px] leading-6 transition sm:grid-cols-4 ${
                phraseRevealed ? "blur-0" : "select-none blur-[5px]"
              }`}
            >
              {words.map((word, index) => (
                <div key={`${word}-${index}`} className="flex gap-1.5">
                  <span className="w-4 shrink-0 text-right text-white/30">
                    {index + 1}
                  </span>
                  <span>{word}</span>
                </div>
              ))}
            </div>
            {!phraseRevealed ? (
              <div className="absolute inset-0 grid place-items-center rounded-2xl bg-ink/30">
                <Button
                  type="button"
                  variant="lime"
                  size="sm"
                  onClick={() => setPhraseRevealed(true)}
                >
                  <Eye className="h-4 w-4" />
                  Reveal phrase
                </Button>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPhraseRevealed((value) => !value)}
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-ink"
            >
              {phraseRevealed ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {phraseRevealed ? "Hide phrase" : "Show phrase"}
            </button>
            <CopyButton value={business.mnemonic} label="Copy phrase" />
          </div>

          <Button
            variant="danger"
            className="w-full"
            onClick={() => {
              setRecoveryOpen(false);
              onSignOut();
            }}
          >
            Sign out and remove wallet
          </Button>
        </div>
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
