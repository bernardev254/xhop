"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import { Button, Card, Field } from "@/components/ui";
import { homeForRole, useAuth } from "@/components/auth/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(homeForRole(user.role));
    }
  }, [loading, user, router]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const nextUser = await login(email.trim(), password);
      router.replace(homeForRole(nextUser.role));
    } catch (err) {
      setError(err.message || "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink p-10 text-white lg:flex">
        <Link href="/">
          <Logo inverted />
        </Link>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">
            Xhop workspace
          </p>
          <h1 className="mt-4 max-w-md text-4xl font-semibold leading-tight tracking-[-0.04em]">
            Your payments, links, and settlement in one place.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/60">
            Admins onboard merchants. Merchants collect USDC. Personal users
            keep their own keys with Freighter.
          </p>
        </div>
        <p className="text-xs text-white/40">
          Stellar testnet · USDC settlement · Sponsored fees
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
            <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Use the account created by your platform admin, or your personal
              Xhop account.
            </p>
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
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
              <Field label="Password">
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="input-base"
                  placeholder="Your password"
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
                Sign in
              </Button>
            </form>
            <p className="mt-5 text-center text-xs text-ink-muted">
              New to Xhop?{" "}
              <Link href="/register" className="font-semibold text-ink">
                Create a personal account
              </Link>
            </p>
          </Card>
          <p className="mt-5 text-center text-xs text-ink-muted">
            Merchant accounts are created by the platform admin.
          </p>
        </div>
      </div>
    </div>
  );
}
