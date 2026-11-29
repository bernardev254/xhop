"use client";

import { useState } from "react";
import Logo from "./Logo";
import { Badge, Button, Card, CopyButton, Field } from "./ui";
import {
  ArrowRight,
  Check,
  Download,
  Eye,
  EyeOff,
  Lock,
  Shield,
  Sparkles,
} from "./icons";
import { generateBusinessWallet } from "@/lib/stellar";
import { shortenAddress } from "@/lib/format";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Onboarding({ onBack, onComplete }) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name: "", ownerName: "", email: "" });
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [saved, setSaved] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleDetailsSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.name.trim() || !form.ownerName.trim() || !form.email.trim()) {
      setError("Fill in all three fields to continue.");
      return;
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const generated = await generateBusinessWallet();
      setWallet(generated);
      setSaved(false);
      setRevealed(false);
      setStep(2);
    } catch (err) {
      setError(err.message || "Could not generate a wallet.");
    } finally {
      setLoading(false);
    }
  }

  function handleFinish() {
    if (!wallet || !saved) return;
    onComplete({
      name: form.name.trim(),
      ownerName: form.ownerName.trim(),
      email: form.email.trim().toLowerCase(),
      mnemonic: wallet.mnemonic,
      publicKey: wallet.publicKey,
      createdAt: new Date().toISOString(),
      network: "testnet",
    });
  }

  function downloadRecoveryPhrase() {
    if (!wallet) return;
    const contents = [
      "Xhop business wallet recovery phrase",
      "",
      `Business: ${form.name}`,
      `Owner: ${form.ownerName}`,
      `Email: ${form.email}`,
      `Public key: ${wallet.publicKey}`,
      "",
      "Recovery phrase (keep offline):",
      wallet.mnemonic,
      "",
      "Anyone with this phrase can control the wallet.",
    ].join("\n");
    const blob = new Blob([contents], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "xhop-recovery-phrase.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  const words = wallet?.mnemonic ? wallet.mnemonic.split(" ") : [];

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <Button variant="ghost" size="sm" onClick={onBack}>
          Back to home
        </Button>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-5 pb-16 pt-4 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10 lg:pt-10">
        <div className="relative overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-9">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lime/20 blur-3xl" />
          <div className="relative">
            <Badge tone="lime">Merchant onboarding</Badge>
            <h1 className="mt-8 max-w-md text-4xl font-semibold leading-[1.02] tracking-[-0.045em] sm:text-5xl">
              Your business wallet, generated in the browser.
            </h1>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-white/60">
              Xhop derives a Stellar keypair from a BIP-39 recovery phrase using
              the standard m/44&apos;/148&apos;/0&apos; path. No server ever
              sees your keys.
            </p>

            <div className="mt-10 space-y-4">
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5">
                  <Lock className="h-4 w-4 text-lime" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Local key custody</p>
                  <p className="text-xs text-white/50">
                    Stored in this browser only
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5">
                  <Sparkles className="h-4 w-4 text-lime" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Sponsored checkout</p>
                  <p className="text-xs text-white/50">
                    Relayer pays customer network fees
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5">
                  <Shield className="h-4 w-4 text-lime" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Testnet first</p>
                  <p className="text-xs text-white/50">
                    Experiment safely with free XLM
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <Card className="bg-white">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                  step === 1 ? "bg-ink text-white" : "bg-lime text-ink"
                }`}
              >
                {step > 1 ? <Check className="h-4 w-4" /> : "1"}
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Business
              </span>
            </div>
            <div className="h-px flex-1 bg-line" />
            <div className="flex items-center gap-2">
              <span
                className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                  step === 2 ? "bg-ink text-white" : "bg-ink/5 text-ink-muted"
                }`}
              >
                2
              </span>
              <span className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                Wallet
              </span>
            </div>
          </div>

          {step === 1 ? (
            <form onSubmit={handleDetailsSubmit} className="animate-fade-up">
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">
                Tell us about the business
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                This name appears across your dashboard and on customer payment
                links.
              </p>

              <div className="mt-6 space-y-4">
                <Field label="Business name">
                  <input
                    className="input-base"
                    placeholder="Kofi's Kitchen"
                    value={form.name}
                    onChange={(event) => update("name", event.target.value)}
                    autoComplete="organization"
                    maxLength={80}
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Owner name">
                    <input
                      className="input-base"
                      placeholder="Kofi Mensah"
                      value={form.ownerName}
                      onChange={(event) =>
                        update("ownerName", event.target.value)
                      }
                      autoComplete="name"
                      maxLength={80}
                    />
                  </Field>
                  <Field label="Email">
                    <input
                      className="input-base"
                      type="email"
                      placeholder="kofi@kitchen.co"
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                      autoComplete="email"
                      maxLength={120}
                    />
                  </Field>
                </div>
              </div>

              {error ? (
                <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </p>
              ) : null}

              <Button
                type="submit"
                size="lg"
                className="mt-6 w-full"
                loading={loading}
              >
                {loading ? "Generating wallet" : "Continue"}
                {!loading ? <ArrowRight className="h-4 w-4" /> : null}
              </Button>
              <p className="mt-3 text-center text-[11px] leading-relaxed text-ink-muted">
                A new Stellar wallet is generated locally when you continue.
              </p>
            </form>
          ) : (
            <div className="animate-fade-up">
              <h2 className="text-2xl font-semibold tracking-[-0.03em]">
                Save your recovery phrase
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                This is the only way to restore{" "}
                <span className="font-semibold text-ink">{form.name}</span>.
                Store it offline. Anyone with these words can move your funds.
              </p>

              <div className="mt-5 flex items-center justify-between rounded-xl border border-line bg-paper px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Public key
                  </p>
                  <p className="truncate font-mono text-xs text-ink">
                    {wallet?.publicKey}
                  </p>
                </div>
                <CopyButton value={wallet?.publicKey || ""} />
              </div>

              <div className="relative mt-4 rounded-2xl border border-line bg-ink p-4 text-white">
                <div
                  className={`grid grid-cols-3 gap-x-3 gap-y-2 font-mono text-[11px] leading-6 transition sm:grid-cols-4 ${
                    revealed ? "blur-0" : "select-none blur-[5px]"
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
                {!revealed ? (
                  <div className="absolute inset-0 grid place-items-center rounded-2xl bg-ink/30">
                    <Button
                      type="button"
                      variant="lime"
                      size="sm"
                      onClick={() => setRevealed(true)}
                    >
                      <Eye className="h-4 w-4" />
                      Reveal phrase
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setRevealed((value) => !value)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-ink"
                >
                  {revealed ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                  {revealed ? "Hide phrase" : "Show phrase"}
                </button>
                <div className="flex items-center gap-1">
                  <CopyButton value={wallet?.mnemonic || ""} label="Copy phrase" />
                  <button
                    type="button"
                    onClick={downloadRecoveryPhrase}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold text-ink-muted transition hover:bg-ink/5 hover:text-ink"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>

              <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-paper p-3.5">
                <input
                  type="checkbox"
                  checked={saved}
                  onChange={(event) => setSaved(event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-ink"
                />
                <span className="text-xs leading-relaxed text-ink-muted">
                  I have saved my recovery phrase somewhere safe. I understand
                  Xhop cannot recover it for me.
                </span>
              </label>

              {error ? (
                <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </p>
              ) : null}

              <div className="mt-5 flex gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    setStep(1);
                    setError("");
                  }}
                >
                  Back
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="flex-1"
                  disabled={!saved}
                  onClick={handleFinish}
                >
                  Enter dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </Card>
      </main>

      <footer className="mx-auto max-w-7xl px-5 pb-10 text-center text-[11px] leading-relaxed text-ink-muted sm:px-8">
        Demo environment on Stellar testnet. Business details and keys are kept
        in this browser&apos;s local storage. Do not use with real funds.
      </footer>
    </div>
  );
}
