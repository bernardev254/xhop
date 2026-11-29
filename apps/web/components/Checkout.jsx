"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import QRCode from "react-qr-code";
import { StrKey } from "@stellar/stellar-sdk";
import { Badge, Button, Card, CopyButton, Modal, Spinner, cn } from "./ui";
import {
  ArrowRight,
  Calendar,
  Check,
  Coins,
  CreditCard,
  ExternalLink,
  Fox,
  Lock,
  Phone,
  QrCode,
  Refresh,
  Shield,
  Sparkles,
  Wallet,
} from "./icons";
import { apiFetch } from "@/lib/api";
import { config } from "@/lib/config";
import {
  formatLocal,
  formatRate,
  localCurrency,
  usdcToLocal,
} from "@/lib/currency";
import {
  buildContractPaymentXdrForWallet,
  buildUsdcPaymentXdrForWallet,
  fetchBalances,
  findIncomingUsdcPayment,
  getUsdcSac,
  protocolFee,
  relayTransaction,
  stellarErrorMessage,
  toStroops,
} from "@/lib/stellar";
import { addActivity } from "@/lib/store";
import {
  createId,
  explorerTxUrl,
  formatAmount,
  formatDate,
  normalizeAmount,
  shortenAddress,
} from "@/lib/format";

const MAX_STROOPS = 10000000000n;

const PAYMENT_METHODS = [
  {
    id: "crypto",
    title: "Pay with crypto",
    subtitle: "USDC on Stellar · instant settlement",
    icon: Coins,
    badge: "Instant",
    available: true,
  },
  {
    id: "card",
    title: "Card",
    subtitle: "Visa · Mastercard",
    icon: CreditCard,
    badge: "Soon",
    available: false,
  },
  {
    id: "mpesa",
    title: "M-Pesa",
    subtitle: "Safaricom mobile money",
    icon: Phone,
    badge: "Soon",
    available: false,
  },
];

function truncateMemo(value, maxBytes = 28) {
  const text = String(value || "Xhop payment");
  if (typeof TextEncoder === "undefined") return text.slice(0, maxBytes);
  const encoder = new TextEncoder();
  let output = "";
  for (const char of text) {
    if (encoder.encode(output + char).length > maxBytes) break;
    output += char;
  }
  return output || "Xhop payment";
}

function paymentRequestUri({ to, amount, memo }) {
  const params = new URLSearchParams({
    destination: to,
    amount: normalizeAmount(amount),
    asset_code: config.usdcCode,
    asset_issuer: config.usdcIssuer,
    memo: truncateMemo(memo),
    memo_type: "MEMO_TEXT",
  });
  return `web+stellar:pay?${params.toString()}`;
}

function MethodOption({ method, selected, onSelect }) {
  const Icon = method.icon;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => onSelect(method.id)}
      className={cn(
        "flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition",
        selected
          ? "border-ink bg-paper shadow-sm"
          : "border-line bg-white hover:border-ink/30",
      )}
    >
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
          selected ? "bg-ink text-white" : "bg-paper text-ink",
        )}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold">{method.title}</span>
          <Badge tone={method.available ? "lime" : "neutral"}>
            {method.badge}
          </Badge>
        </span>
        <span className="mt-0.5 block text-[11px] text-ink-muted">
          {method.subtitle}
        </span>
      </span>
      <span
        className={cn(
          "grid h-5 w-5 shrink-0 place-items-center rounded-full border",
          selected
            ? "border-ink bg-ink text-white"
            : "border-line text-transparent",
        )}
      >
        <Check className="h-3 w-3" />
      </span>
    </button>
  );
}

function SummaryRow({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 text-xs">
      <span className="text-white/50">{label}</span>
      <span className="text-right font-semibold text-white/90">{children}</span>
    </div>
  );
}

function SummaryPanel({ businessName, to, localAmount, value, dueDate, dueValid, expired, memo }) {
  const initial = businessName.trim().charAt(0).toUpperCase() || "X";

  return (
    <section className="relative overflow-hidden bg-ink p-6 text-white sm:p-8">
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-lime/10 blur-3xl" />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-lime text-lg font-bold text-ink">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
                Paying
              </p>
              <h1 className="truncate text-lg font-semibold tracking-[-0.02em]">
                {businessName}
              </h1>
            </div>
          </div>
          <Badge tone="lime">
            <Lock className="h-3 w-3" />
            Testnet
          </Badge>
        </div>

        <div className="mt-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">
            Amount due
          </p>
          <p className="mt-2 text-4xl font-semibold tracking-[-0.04em] sm:text-5xl">
            {formatLocal(localAmount)}
          </p>
          <p className="mt-2 text-sm text-white/60">
            {formatAmount(value, 7)} {config.usdcCode} · settles in USDC
          </p>
        </div>

        <div className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <SummaryRow label="Conversion">
            <span className="text-white/90">{formatRate()}</span>
          </SummaryRow>
          <SummaryRow label="Due date">
            <span
              className={cn(
                "inline-flex items-center gap-1.5",
                expired ? "text-red-300" : "text-white/90",
              )}
            >
              <Calendar className="h-3.5 w-3.5" />
              {dueValid ? formatDate(dueDate) : "No due date"}
            </span>
          </SummaryRow>
          <SummaryRow label="Merchant">
            <span className="font-mono text-[10px] text-white/80">
              {shortenAddress(to, 6)}
            </span>
          </SummaryRow>
          {memo ? (
            <div className="flex items-start justify-between gap-4 border-t border-white/10 pt-3 text-xs">
              <span className="shrink-0 text-white/50">Reference</span>
              <span className="max-w-[62%] truncate text-right font-medium text-white/80">
                {memo}
              </span>
            </div>
          ) : null}
        </div>

        <p className="mt-3 text-[10px] leading-relaxed text-white/40">
          Indicative {localCurrency.code} rate. The customer pays in USDC and the
          merchant receives USDC on Stellar.
        </p>

        <div className="mt-8 flex items-center gap-2 text-[11px] text-white/40">
          <Shield className="h-3.5 w-3.5" />
          Secured by Stellar · {config.network}
        </div>
      </div>
    </section>
  );
}

export default function Checkout({ paymentLink = null }) {
  const params = useSearchParams();
  const to =
    paymentLink?.merchant?.wallet?.publicKey || params.get("to") || "";
  const amount = paymentLink
    ? String(paymentLink.amountUsdc)
    : params.get("amount") || "";
  const memo = paymentLink?.memo || params.get("memo") || "Xhop payment";
  const businessName =
    paymentLink?.merchant?.name || params.get("b") || "Xhop merchant";
  const linkId = paymentLink?.publicId || params.get("id") || "";
  const dueParam = paymentLink?.dueDate
    ? String(paymentLink.dueDate).slice(0, 10)
    : params.get("due") || "";

  const dueDate = useMemo(() => {
    if (!dueParam) return null;
    const parsed = new Date(`${dueParam}T23:59:59`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [dueParam]);
  const dueValid = Boolean(dueDate);
  const expired = Boolean(dueDate && dueDate.getTime() < Date.now());

  const merchantError = !to
    ? "This checkout link is missing a merchant address."
    : !StrKey.isValidEd25519PublicKey(to)
      ? "This checkout link has an invalid merchant address."
      : "";

  let amountError = "";
  if (!amount) {
    amountError = "This checkout link is missing a USDC amount.";
  } else {
    try {
      const stroops = toStroops(amount);
      if (stroops <= 0n) {
        amountError = "The payment amount must be greater than zero.";
      } else if (stroops > MAX_STROOPS) {
        amountError = "This checkout amount exceeds the 1,000 USDC limit.";
      }
    } catch {
      amountError = "This checkout link has an invalid USDC amount.";
    }
  }

  const dueError =
    dueParam && !dueValid ? "This checkout link has an invalid due date." : "";
  const linkStatusError =
    paymentLink?.status === "PAID"
      ? "This payment link has already been paid."
      : paymentLink?.status === "CANCELLED"
        ? "This payment link has been cancelled."
        : paymentLink?.status === "EXPIRED"
          ? "This payment link has expired."
          : "";
  const linkError =
    merchantError ||
    amountError ||
    dueError ||
    linkStatusError ||
    (expired ? `This payment link expired on ${formatDate(dueDate)}.` : "");
  const validMerchant = !merchantError;
  const validAmount = !amountError;
  const value = validAmount ? Number(amount) : 0;
  const fee = validAmount ? protocolFee(amount) : 0;
  const contractRail = Boolean(config.contractId && config.treasury);
  const net = contractRail ? Math.max(0, value - fee) : value;
  const localAmount = usdcToLocal(value);

  const [method, setMethod] = useState("crypto");
  const [status, setStatus] = useState("idle");
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [wallet, setWallet] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletView, setWalletView] = useState("connect");
  const [walletError, setWalletError] = useState("");
  const [metaMaskAddress, setMetaMaskAddress] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [qrStartedAt, setQrStartedAt] = useState(0);
  const [qrChecking, setQrChecking] = useState(false);
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentRecordError, setPaymentRecordError] = useState("");
  const paidRef = useRef(false);
  const pendingRef = useRef(false);
  const walletAddress = wallet?.address;

  const paymentUri = useMemo(
    () =>
      validMerchant && validAmount
        ? paymentRequestUri({ to, amount, memo })
        : "",
    [validMerchant, validAmount, to, amount, memo],
  );

  useEffect(() => {
    if (!walletAddress) {
      setWalletBalance(null);
      return undefined;
    }

    let active = true;
    setWalletBalance({ loading: true });
    fetchBalances(walletAddress)
      .then((data) => {
        if (active) setWalletBalance({ ...data, loading: false });
      })
      .catch((err) => {
        if (active) {
          setWalletBalance({
            loading: false,
            error: stellarErrorMessage(err),
          });
        }
      });

    return () => {
      active = false;
    };
  }, [walletAddress]);

  const ensurePendingPayment = useCallback(
    async (payerAddress = "") => {
      if (!paymentLink?.publicId) return "";
      if (paymentReference) return paymentReference;
      if (pendingRef.current) return "";
      pendingRef.current = true;
      try {
        const payment = await apiFetch(
          `/api/public/payment-links/${paymentLink.publicId}/payments`,
          {
            method: "POST",
            body: {
              method: "FREIGHTER",
              rail: contractRail ? "SOROBAN" : "CLASSIC",
              payerAddress: payerAddress || undefined,
            },
          },
        );
        setPaymentReference(payment.reference);
        setPaymentRecordError("");
        return payment.reference;
      } catch (err) {
        pendingRef.current = false;
        setPaymentRecordError(err.message);
        return "";
      }
    },
    [paymentLink?.publicId, paymentReference, contractRail],
  );

  const finishPayment = useCallback(
    async ({
      hash,
      ledger = null,
      sponsored = false,
      mode = "wallet",
      fee: paidFee = 0,
      net: netAmount = value,
      walletAddress: walletUsed = "",
      pending = false,
    }) => {
      if (paidRef.current) return;
      paidRef.current = true;

      const nextReceipt = {
        hash,
        ledger,
        sponsored,
        mode,
        fee: paidFee,
        net: netAmount,
        wallet: walletUsed,
        pending,
        amount: value,
        createdAt: new Date().toISOString(),
      };
      setReceipt(nextReceipt);
      setStatus("success");
      setWalletOpen(false);
      setStage("");
      setError("");
      try {
        addActivity(to, {
          id: createId(),
          type: "payment",
          title: "Payment received",
          description: memo,
          amount: normalizeAmount(amount),
          asset: config.usdcCode,
          status: pending ? "pending" : "settled",
          sponsored,
          txHash: hash,
          mode: "onchain",
          createdAt: nextReceipt.createdAt,
          meta: {
            fee: paidFee,
            linkId,
            source: "checkout",
            wallet: walletUsed,
          },
        });
      } catch {
        // Local history is best-effort; the server record is authoritative.
      }

      if (paymentLink?.publicId) {
        const reference = await ensurePendingPayment(walletUsed);
        if (reference) {
          try {
            await apiFetch(`/api/public/payments/${reference}/confirm`, {
              method: "POST",
              body: {
                txHash: hash,
                rail: contractRail ? "SOROBAN" : "CLASSIC",
                method: "FREIGHTER",
                sponsored,
                payerAddress: walletUsed || undefined,
              },
            });
            setPaymentRecordError("");
          } catch (err) {
            setPaymentRecordError(err.message);
          }
        }
      }
    },
    [
      to,
      memo,
      amount,
      linkId,
      value,
      paymentLink?.publicId,
      ensurePendingPayment,
      contractRail,
    ],
  );

  useEffect(() => {
    if (
      !walletOpen ||
      walletView !== "qr" ||
      status === "success" ||
      !validMerchant ||
      !validAmount
    ) {
      return undefined;
    }

    let cancelled = false;
    let attempts = 0;
    const started = qrStartedAt || Date.now();

    async function check() {
      if (cancelled) return;
      const payment = await findIncomingUsdcPayment({
        destination: to,
        amount: normalizeAmount(amount),
        since: started,
        memo: truncateMemo(memo),
      }).catch(() => null);
      if (payment && !cancelled) {
        finishPayment({
          hash: payment.transaction_hash,
          sponsored: false,
          mode: "qr",
          fee: 0,
          net: value,
          walletAddress: payment.from,
        });
      }
    }

    check();
    const interval = window.setInterval(() => {
      attempts += 1;
      if (attempts > 20) {
        window.clearInterval(interval);
        return;
      }
      check();
    }, 6000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [
    walletOpen,
    walletView,
    status,
    validMerchant,
    validAmount,
    qrStartedAt,
    to,
    amount,
    memo,
    value,
    finishPayment,
  ]);

  function openWalletConnect() {
    setWalletView("connect");
    setWalletOpen(true);
    setWalletError("");
    setMetaMaskAddress("");
  }

  function openQr() {
    setWalletView("qr");
    setWalletOpen(true);
    setQrStartedAt(Date.now());
    setWalletError("");
    setMetaMaskAddress("");
  }

  async function connectFreighter() {
    setWalletError("");
    try {
      const freighter = await import("@stellar/freighter-api");
      const connection = await freighter.isConnected();
      if (!connection.isConnected) {
        throw new Error(
          "Freighter is not installed. Install the extension from freighter.app and refresh.",
        );
      }

      const access = await freighter.requestAccess();
      if (access.error) {
        throw new Error(access.error.message || "Freighter denied access.");
      }
      if (!access.address) {
        throw new Error("Freighter did not return a wallet address.");
      }

      const network = await freighter.getNetworkDetails();
      if (network.error) {
        throw new Error(
          network.error.message || "Could not read the Freighter network.",
        );
      }
      if (
        network.networkPassphrase &&
        network.networkPassphrase !== config.networkPassphrase
      ) {
        throw new Error(
          `Switch Freighter to ${config.network} and try again.`,
        );
      }

      setWallet({ type: "freighter", address: access.address });
      setWalletOpen(false);
      setWalletError("");
    } catch (err) {
      setWalletError(err.message || "Could not connect Freighter.");
    }
  }

  async function connectMetaMask() {
    setWalletError("");
    setMetaMaskAddress("");

    if (typeof window === "undefined" || !window.ethereum) {
      setWalletError(
        "MetaMask is not installed. Install it from metamask.io and refresh.",
      );
      return;
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const address = accounts?.[0] || "";
      if (!address) {
        throw new Error("MetaMask did not return an account.");
      }
      setMetaMaskAddress(address);
      setWalletError(
        "MetaMask connected, but it signs Ethereum transactions. Xhop payments settle on Stellar. Use Freighter or scan the QR code.",
      );
    } catch (err) {
      setWalletError(err.message || "MetaMask connection was cancelled.");
    }
  }

  async function handlePay() {
    if (!validMerchant || !validAmount || expired) return;
    if (!wallet?.address) {
      openWalletConnect();
      return;
    }

    setStatus("processing");
    setError("");
    setStage("Checking wallet");

    try {
      const balances = await fetchBalances(wallet.address);
      if (!balances.exists) {
        throw new Error(
          "This wallet is not funded on Stellar testnet. Add testnet XLM to it first.",
        );
      }
      if (!balances.usdc) {
        throw new Error(
          "This wallet has no USDC trustline. Add USDC in your wallet, then try again.",
        );
      }
      if (toStroops(balances.usdc.balance) < toStroops(amount)) {
        throw new Error(
          `This wallet needs at least ${formatAmount(value, 7)} ${config.usdcCode} to pay.`,
        );
      }

      setStage("Preparing payment");
      let xdr;
      let rail = "wallet";

      if (contractRail) {
        xdr = await buildContractPaymentXdrForWallet({
          senderPublicKey: wallet.address,
          recipient: to,
          amountUsdc: normalizeAmount(amount),
          treasury: config.treasury,
          contractId: config.contractId,
          usdcSac: getUsdcSac(),
        });
      } else {
        rail = "classic";
        xdr = await buildUsdcPaymentXdrForWallet({
          senderPublicKey: wallet.address,
          destination: to,
          amount: normalizeAmount(amount),
        });
      }

      setStage("Waiting for wallet signature");
      const freighter = await import("@stellar/freighter-api");
      const signed = await freighter.signTransaction(xdr, {
        networkPassphrase: config.networkPassphrase,
        address: wallet.address,
      });
      if (signed.error) {
        throw new Error(
          signed.error.message || "The wallet did not sign the payment.",
        );
      }
      if (!signed.signedTxXdr) {
        throw new Error("The wallet returned an empty signature.");
      }

      setStage("Submitting to Stellar");
      const relay = await relayTransaction({ xdr: signed.signedTxXdr });
      const paidFee = contractRail ? fee : 0;

      finishPayment({
        hash: relay.hash,
        ledger: relay.ledger,
        sponsored: relay.sponsored !== false,
        mode: rail,
        fee: paidFee,
        net: Math.max(0, value - paidFee),
        walletAddress: wallet.address,
        pending: relay.status === "pending",
      });
    } catch (err) {
      setStatus("idle");
      setStage("");
      setError(
        stellarErrorMessage(err) ||
          err.message ||
          "The payment could not be completed.",
      );
    }
  }

  async function handleCheckNow() {
    if (!validMerchant || !validAmount) return;
    setQrChecking(true);
    setWalletError("");
    try {
      const payment = await findIncomingUsdcPayment({
        destination: to,
        amount: normalizeAmount(amount),
        since: qrStartedAt || Date.now(),
        memo: truncateMemo(memo),
      });
      if (payment) {
        finishPayment({
          hash: payment.transaction_hash,
          sponsored: false,
          mode: "qr",
          fee: 0,
          net: value,
          walletAddress: payment.from,
        });
      } else {
        setWalletError(
          "No matching USDC payment has arrived yet. Wait a few seconds and try again.",
        );
      }
    } catch (err) {
      setWalletError(stellarErrorMessage(err));
    } finally {
      setQrChecking(false);
    }
  }

  function handleMethodSelect(id) {
    setMethod(id);
    setError("");
  }

  let walletWarning = "";
  let walletShort = false;
  if (validAmount && walletBalance?.usdc) {
    try {
      walletShort = toStroops(walletBalance.usdc.balance) < toStroops(amount);
    } catch {
      walletShort = false;
    }
  }
  if (walletBalance?.error) {
    walletWarning = walletBalance.error;
  } else if (walletBalance?.exists === false) {
    walletWarning = "This wallet is not funded on Stellar testnet yet.";
  } else if (walletBalance?.exists && !walletBalance.usdc) {
    walletWarning = "Add a USDC trustline in your wallet before paying.";
  } else if (walletShort) {
    walletWarning = `This wallet needs at least ${formatAmount(value, 7)} ${config.usdcCode}.`;
  }
  const displayError = linkError || error;

  if (status === "success" && receipt) {
    const paidLocal = usdcToLocal(receipt.amount);
    return (
      <Card className="mx-auto w-full max-w-lg bg-white">
        <div className="text-center">
          <div
            className={cn(
              "mx-auto grid h-16 w-16 place-items-center rounded-full",
              receipt.pending ? "bg-amber-100 text-amber-700" : "bg-lime",
            )}
          >
            {receipt.pending ? (
              <Refresh className="h-8 w-8 animate-spin" />
            ) : (
              <Check className="h-8 w-8" />
            )}
          </div>
          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
            {receipt.pending ? "Payment submitted" : "Payment complete"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em]">
            {formatLocal(paidLocal)}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {formatAmount(receipt.amount, 7)} {config.usdcCode} paid to{" "}
            {businessName}
          </p>
        </div>

        <div className="mt-6 space-y-2 rounded-2xl bg-paper p-4 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">Method</span>
            <span className="font-semibold">
              {receipt.mode === "qr" ? "Stellar wallet · QR" : "Freighter"}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">Network fee</span>
            {receipt.sponsored ? (
              <Badge tone="lime">
                <Sparkles className="h-3 w-3" />
                Sponsored by Xhop
              </Badge>
            ) : (
              <span className="font-semibold">Paid by wallet</span>
            )}
          </div>
          {receipt.fee > 0 ? (
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted">Protocol fee</span>
              <span className="font-semibold">
                {formatAmount(receipt.fee, 7)} {config.usdcCode}
              </span>
            </div>
          ) : null}
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">Merchant receives</span>
            <span className="font-semibold">
              {formatAmount(receipt.net, 7)} {config.usdcCode}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-ink-muted">Status</span>
            <Badge tone={receipt.pending ? "amber" : "green"}>
              {receipt.pending ? "Confirming" : "Settled"}
            </Badge>
          </div>
          {receipt.hash ? (
            <div className="flex items-center justify-between border-t border-line pt-2 text-xs">
              <span className="text-ink-muted">Transaction</span>
              <a
                href={explorerTxUrl(receipt.hash)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-ink transition hover:text-ink-muted"
              >
                {shortenAddress(receipt.hash, 6)}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : null}
          {paymentReference ? (
            <div className="flex items-center justify-between border-t border-line pt-2 text-xs">
              <span className="text-ink-muted">Reference</span>
              <span className="font-mono text-[10px] font-semibold">
                {paymentReference}
              </span>
            </div>
          ) : null}
        </div>

        {paymentRecordError ? (
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
            The transaction settled, but the merchant record could not be
            confirmed: {paymentRecordError}
          </p>
        ) : null}

        <p className="mt-4 text-[11px] leading-relaxed text-ink-muted">
          The merchant&apos;s Stellar balance updates automatically. Keep the
          transaction hash for your records.
        </p>

        <Link
          href="/"
          className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink text-sm font-semibold text-white transition hover:bg-ink-soft"
        >
          Back to Xhop
          <ArrowRight className="h-4 w-4" />
        </Link>
      </Card>
    );
  }

  return (
    <>
      <div className="mx-auto w-full max-w-5xl overflow-hidden rounded-[2rem] border border-line bg-white shadow-lift lg:grid lg:grid-cols-[1.02fr_0.98fr]">
        <SummaryPanel
          businessName={businessName}
          to={to}
          localAmount={localAmount}
          value={value}
          dueDate={dueDate}
          dueValid={dueValid}
          expired={expired}
          memo={memo}
        />

        <section className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.02em]">
                Choose payment method
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                Complete this payment in a few seconds.
              </p>
            </div>
            <Badge tone="neutral">
              <Lock className="h-3 w-3" />
              Secure
            </Badge>
          </div>

          <div
            className="mt-5 space-y-2.5"
            role="radiogroup"
            aria-label="Payment method"
          >
            {PAYMENT_METHODS.map((item) => (
              <MethodOption
                key={item.id}
                method={item}
                selected={method === item.id}
                onSelect={handleMethodSelect}
              />
            ))}
          </div>

          <div className="mt-5">
            {method === "crypto" ? (
              wallet ? (
                <div className="animate-fade-up rounded-2xl border border-line bg-paper p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white">
                        <Wallet className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold">
                          Freighter connected
                        </p>
                        <p className="font-mono text-[11px] text-ink-muted">
                          {shortenAddress(wallet.address, 6)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={openWalletConnect}
                      className="text-[11px] font-semibold text-ink-muted transition hover:text-ink"
                    >
                      Change
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-xl border border-line bg-white px-3 py-2">
                      <p className="text-ink-muted">USDC balance</p>
                      <p className="mt-0.5 font-semibold">
                        {walletBalance?.loading
                          ? "Loading..."
                          : walletBalance?.usdc
                            ? `${formatAmount(walletBalance.usdc.balance, 7)} ${config.usdcCode}`
                            : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-white px-3 py-2">
                      <p className="text-ink-muted">Network</p>
                      <p className="mt-0.5 font-semibold">
                        Stellar {config.network}
                      </p>
                    </div>
                  </div>

                  {walletWarning ? (
                    <p className="mt-2 text-[11px] font-medium text-amber-700">
                      {walletWarning}
                    </p>
                  ) : null}

                  <Button
                    className="mt-4 w-full"
                    size="lg"
                    onClick={handlePay}
                    loading={status === "processing"}
                    disabled={!validMerchant || !validAmount || expired}
                  >
                    {status === "processing"
                      ? stage || "Processing payment"
                      : `Pay ${formatLocal(localAmount)}`}
                    {status === "processing" ? null : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </Button>

                  {contractRail ? (
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded-xl border border-line bg-white px-3 py-2">
                        <p className="text-ink-muted">Protocol fee (0.5%)</p>
                        <p className="mt-0.5 font-semibold">
                          {formatAmount(fee, 7)} {config.usdcCode}
                        </p>
                      </div>
                      <div className="rounded-xl border border-line bg-white px-3 py-2">
                        <p className="text-ink-muted">Merchant receives</p>
                        <p className="mt-0.5 font-semibold">
                          {formatAmount(net, 7)} {config.usdcCode}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 rounded-xl border border-line bg-white px-3 py-2 text-[11px]">
                      <p className="text-ink-muted">Merchant receives</p>
                      <p className="mt-0.5 font-semibold">
                        {formatAmount(net, 7)} {config.usdcCode}
                      </p>
                    </div>
                  )}

                  <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10px] text-ink-muted">
                    <Sparkles className="h-3 w-3" />
                    Network fee sponsored by Xhop · {formatRate()}
                  </p>
                </div>
              ) : (
                <div className="animate-fade-up rounded-2xl border border-line bg-paper p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white">
                      <Wallet className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">
                        Pay with USDC on Stellar
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">
                        Connect Freighter for a sponsored network fee, or scan
                        with any Stellar wallet.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <Button
                      size="lg"
                      onClick={openWalletConnect}
                      disabled={!validMerchant || !validAmount || expired}
                    >
                      <Wallet className="h-4 w-4" />
                      Connect wallet
                    </Button>
                    <Button
                      variant="secondary"
                      size="lg"
                      onClick={openQr}
                      disabled={!validMerchant || !validAmount || expired}
                    >
                      <QrCode className="h-4 w-4" />
                      Scan QR code
                    </Button>
                  </div>

                  <div className="mt-3 flex items-center justify-center gap-3 text-[10px] font-semibold text-ink-muted">
                    <span>Freighter</span>
                    <span className="h-1 w-1 rounded-full bg-line" />
                    <span>Any Stellar wallet</span>
                  </div>
                </div>
              )
            ) : (
              <div className="animate-fade-up rounded-2xl border border-dashed border-line bg-paper p-5 text-center">
                <div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-white">
                  {method === "card" ? (
                    <CreditCard className="h-5 w-5" />
                  ) : (
                    <Phone className="h-5 w-5" />
                  )}
                </div>
                <p className="mt-3 text-sm font-semibold">
                  {method === "card"
                    ? "Card payments are coming soon"
                    : "M-Pesa is coming soon"}
                </p>
                <p className="mx-auto mt-1 max-w-xs text-[11px] leading-relaxed text-ink-muted">
                  Use crypto for instant settlement on Stellar. Card and mobile
                  money rails will be added next.
                </p>
                <Button
                  variant="lime"
                  className="mt-4"
                  onClick={() => handleMethodSelect("crypto")}
                >
                  Pay with crypto
                </Button>
              </div>
            )}
          </div>

          {displayError ? (
            <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {displayError}
            </p>
          ) : null}

          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10px] leading-relaxed text-ink-muted">
            <Shield className="h-3.5 w-3.5" />
            Non-custodial checkout. Funds move directly to the merchant on
            Stellar.
          </p>
        </section>
      </div>

      <Modal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        title={walletView === "qr" ? "Scan to pay" : "Connect a wallet"}
      >
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-paper p-1">
          <button
            type="button"
            onClick={() => setWalletView("connect")}
            className={cn(
              "h-9 rounded-lg text-xs font-semibold transition",
              walletView === "connect"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-muted hover:text-ink",
            )}
          >
            Wallet
          </button>
          <button
            type="button"
            onClick={() => {
              setWalletView("qr");
              setQrStartedAt(Date.now());
            }}
            className={cn(
              "h-9 rounded-lg text-xs font-semibold transition",
              walletView === "qr"
                ? "bg-white text-ink shadow-sm"
                : "text-ink-muted hover:text-ink",
            )}
          >
            QR code
          </button>
        </div>

        {walletView === "connect" ? (
          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={connectFreighter}
              className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-left transition hover:border-ink/30 hover:bg-paper"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-lime">
                <Wallet className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  Freighter
                  <Badge tone="lime">Stellar</Badge>
                </span>
                <span className="text-[11px] text-ink-muted">
                  Browser wallet for Stellar
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-ink-muted" />
            </button>

            <button
              type="button"
              onClick={connectMetaMask}
              className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-left transition hover:border-ink/30 hover:bg-paper"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
                <Fox className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  MetaMask
                  <Badge tone="amber">EVM only</Badge>
                </span>
                <span className="text-[11px] text-ink-muted">
                  Ethereum wallet · not Stellar
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-ink-muted" />
            </button>

            <button
              type="button"
              onClick={() => {
                setWalletView("qr");
                setQrStartedAt(Date.now());
              }}
              className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-left transition hover:border-ink/30 hover:bg-paper"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-paper">
                <QrCode className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-sm font-semibold">Any Stellar wallet</span>
                <span className="block text-[11px] text-ink-muted">
                  Scan a QR payment request
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-ink-muted" />
            </button>

            {metaMaskAddress ? (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
                MetaMask connected as {shortenAddress(metaMaskAddress, 6)}.
                MetaMask cannot sign Stellar payments.
              </p>
            ) : null}

            {walletError ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                {walletError}
              </p>
            ) : null}

            <p className="pt-1 text-center text-[10px] leading-relaxed text-ink-muted">
              Freighter signs locally. Xhop never sees your secret key.
            </p>
          </div>
        ) : (
          <div className="mt-4">
            <div className="mx-auto grid w-full max-w-xs place-items-center rounded-3xl border border-line bg-white p-4">
              {paymentUri ? (
                <QRCode
                  value={paymentUri}
                  size={208}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#0B0D0C"
                />
              ) : (
                <Spinner className="h-6 w-6 text-ink-muted" />
              )}
            </div>

            <div className="mt-4 text-center">
              <p className="text-sm font-semibold">
                Scan with any Stellar wallet
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {formatLocal(localAmount)} · {formatAmount(value, 7)}{" "}
                {config.usdcCode}
              </p>
              <p className="text-[11px] text-ink-muted">to {businessName}</p>
            </div>

            <div className="mt-4 rounded-2xl border border-line bg-white p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Payment request
              </p>
              <p className="mt-1 break-all font-mono text-[10px] leading-relaxed text-ink-muted">
                {paymentUri}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <CopyButton value={paymentUri} label="Copy request" />
                <a
                  href={paymentUri}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted transition hover:text-ink"
                >
                  Open wallet
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {walletError ? (
              <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700">
                {walletError}
              </p>
            ) : null}

            <Button
              className="mt-4 w-full"
              variant="secondary"
              onClick={handleCheckNow}
              loading={qrChecking}
            >
              <Refresh className="h-4 w-4" />
              Check payment
            </Button>

            <p className="mt-3 text-center text-[10px] leading-relaxed text-ink-muted">
              Keep this window open. We check Stellar every few seconds and
              confirm automatically.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
