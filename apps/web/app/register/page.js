"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import { Button, Card, Field } from "@/components/ui";
import { Wallet } from "@/components/icons";
import { shortenAddress } from "@/lib/format";
import { config } from "@/lib/config";
import { homeForRole, useAuth } from "@/components/auth/AuthProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { user, loading, register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [walletError, setWalletError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(homeForRole(user.role));
    }
  }, [loading, user, router]);

  async function connectFreighter() {
    setWalletError("");
    try {
      const freighter = await import("@stellar/freighter-api");
      const connection = await freighter.isConnected();
      if (!connection.isConnected) {
        throw new Error(
          "Freighter is not installed. Install it from freighter.app and refresh.",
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
      if (
        network.networkPassphrase &&
        network.networkPassphrase !== config.networkPassphrase
      ) {
        throw new Error(`Switch Freighter to ${config.network} and try again.`);
      }
      setPublicKey(access.address);
    } catch (err) {
      setWalletError(err.message || "Could not connect Freighter.");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const nextUser = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        stellarPublicKey: publicKey || undefined,
      });
      router.replace(homeForRole(nextUser.role));
    } catch (err) {
      setError(err.message || "Could not create your account.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-cream p-10 lg:flex">
        <Link href="/">
          <Logo />
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Personal account
          </p>
          <h1 className="mt-4 max-w-md text-4xl font-semibold leading-tight tracking-[-0.04em]">
            Keep your keys. Move USDC with a familiar checkout.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
            Connect Freighter now or later. Xhop never stores your personal
            secret key.
          </p>
          <div className="mt-8 space-y-3">
            {[
              "Send USDC to any Stellar address",
              "Receive with a SEP-0007 QR code",
              "Keep a private payment history",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                {item}
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-ink-muted">
          Merchant accounts are created by the platform admin.
        </p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <Logo />
            </Link>
          </div>
          <Card className="bg-white">
            <h2 className="text-2xl font-semibold tracking-tight">
              Create your account
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Personal accounts use self-custody. You can attach Freighter now
              or from your wallet page.
            </p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <Field label="Full name">
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="input-base"
                  placeholder="Amina Otieno"
                />
              </Field>
              <Field label="Email address">
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input-base"
                  placeholder="you@example.com"
                />
              </Field>
              <Field label="Password" hint="At least 8 characters.">
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-base"
                  placeholder="Create a password"
                />
              </Field>

              <div className="rounded-xl border border-line bg-paper/60 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold">Freighter wallet</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {publicKey
                        ? shortenAddress(publicKey, 6)
                        : "Optional. Attach now or later."}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={connectFreighter}
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    {publicKey ? "Reconnect" : "Connect"}
                  </Button>
                </div>
                {walletError ? (
                  <p className="mt-2 text-[11px] text-red-700">{walletError}</p>
                ) : null}
              </div>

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
                Create account
              </Button>
            </form>
            <p className="mt-5 text-center text-xs text-ink-muted">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-ink">
                Sign in
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
