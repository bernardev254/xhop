"use client";

import Link from "next/link";
import Logo from "@/components/Logo";
import { Badge, Button, Card } from "@/components/ui";
import {
  ArrowUpRight,
  Bank,
  LinkIcon,
  Send,
  Shield,
  Sparkles,
  Store,
  Wallet,
} from "@/components/icons";
import { homeForRole, useAuth } from "@/components/auth/AuthProvider";

const ROLE_CARDS = [
  {
    title: "Platform admin",
    description:
      "Onboard merchants, create custodial wallets, fund accounts, and monitor every payment rail from one console.",
    icon: Shield,
    href: "/login",
    cta: "Admin console",
  },
  {
    title: "Merchant",
    description:
      "Create payment links, accept USDC, track settlement, invite staff, and export growth reports.",
    icon: Store,
    href: "/login",
    cta: "Merchant dashboard",
  },
  {
    title: "Personal",
    description:
      "Connect Freighter, send USDC to any Stellar address, receive with a QR code, and keep a clean activity log.",
    icon: Wallet,
    href: "/register",
    cta: "Create personal account",
  },
];

const FEATURES = [
  {
    icon: LinkIcon,
    title: "Payment links",
    description:
      "Share a link. Customers pay in USDC with a sponsored Stellar fee.",
  },
  {
    icon: Bank,
    title: "Local pricing",
    description:
      "Show indicative KES amounts while settling in USDC on Stellar testnet.",
  },
  {
    icon: Send,
    title: "Hybrid custody",
    description:
      "Merchant funds stay in encrypted custodial wallets. Personal users keep their own keys.",
  },
];

export default function Landing() {
  const { user, loading } = useAuth();
  const destination = user ? homeForRole(user.role) : "/register";

  return (
    <div className="min-h-screen bg-paper">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          {!loading && user ? (
            <Link href={homeForRole(user.role)}>
              <Button size="sm">Open dashboard</Button>
            </Link>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Get started</Button>
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <Badge tone="lime">
                <Sparkles className="h-3.5 w-3.5" />
                Stablecoin payments on Stellar
              </Badge>
              <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-[-0.04em] sm:text-6xl">
                One payments platform.
                <span className="block text-ink-muted">
                  Three ways to move money.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted">
                Xhop gives admins, merchants, and individuals a shared USDC
                rail with sponsored fees, payment links, and a local-currency
                checkout experience.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href={destination}>
                  <Button size="lg">
                    {user ? "Go to dashboard" : "Create an account"}
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/pay">
                  <Button variant="secondary" size="lg">
                    Preview checkout
                  </Button>
                </Link>
              </div>
              <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
                {[
                  ["0.5%", "Platform fee"],
                  ["USDC", "Settlement asset"],
                  ["Sponsored", "Network fees"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <p className="text-lg font-semibold tracking-tight">
                      {value}
                    </p>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-ink-muted">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <Card className="relative overflow-hidden bg-cream">
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-lime/60 blur-2xl" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <Badge tone="dark">Payment link</Badge>
                  <span className="text-[11px] text-ink-muted">Live preview</span>
                </div>
                <p className="mt-5 text-sm text-ink-muted">Amount due</p>
                <p className="mt-1 text-4xl font-semibold tracking-tight">
                  1,250.00 <span className="text-lg text-ink-muted">USDC</span>
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  ≈ KSh 161,875.00
                </p>
                <div className="mt-6 space-y-2.5 rounded-2xl border border-line bg-white p-4">
                  {[
                    ["Merchant", "Kilimani Coffee Co."],
                    ["Reference", "XHOP-8F2A1C"],
                    ["Network", "Stellar testnet"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <span className="text-ink-muted">{label}</span>
                      <span className="font-medium">{value}</span>
                    </div>
                  ))}
                </div>
                <Button className="mt-4 w-full" variant="lime">
                  Pay with USDC
                </Button>
                <p className="mt-3 text-center text-[11px] text-ink-muted">
                  Powered by Soroban sponsored fees
                </p>
              </div>
            </Card>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="grid gap-4 md:grid-cols-3">
            {ROLE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.title} className="flex flex-col">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-ink text-lime">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold tracking-tight">
                    {card.title}
                  </h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                    {card.description}
                  </p>
                  <Link
                    href={card.href}
                    className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition hover:gap-2.5"
                  >
                    {card.cta}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="border-y border-line bg-cream">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 sm:px-6 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="flex gap-3">
                  <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-ink ring-1 ring-line">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{feature.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {feature.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo markClassName="h-7 w-7 rounded-lg" textClassName="text-base" />
        <p>Built on Stellar testnet. USDC settlement, local pricing.</p>
      </footer>
    </div>
  );
}
