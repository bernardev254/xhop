import Logo from "./Logo";
import { Badge, Button, Card } from "./ui";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bank,
  Check,
  LinkIcon,
  Shield,
  Sparkles,
  Store,
  Wallet,
} from "./icons";

const FEATURES = [
  {
    icon: Wallet,
    title: "USDC, straight to your wallet",
    body: "Receive dollar-backed stablecoins on Stellar with settlement in seconds and balances you control locally.",
    accent: "bg-lime/50",
  },
  {
    icon: Sparkles,
    title: "Fees, quietly handled",
    body: "A Soroban relayer wraps customer payments in a fee bump, so checkout stays gasless for the person paying.",
    accent: "bg-violet/10",
  },
  {
    icon: Shield,
    title: "Business-grade controls",
    body: "Add trustlines, enforce zero balances before removal, and keep a scannable audit trail of every payment.",
    accent: "bg-ink/5",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Create your business account",
    body: "Generate a local Stellar keypair in the browser. Your recovery phrase never leaves your device.",
  },
  {
    number: "02",
    title: "Add USDC and get funded",
    body: "Open a USDC trustline in one click, then top up with testnet XLM through Friendbot.",
  },
  {
    number: "03",
    title: "Share a payment link",
    body: "Create a checkout link for any amount. Customers pay USDC while the relayer sponsors the fee.",
  },
];

function MiniChart() {
  const bars = [38, 52, 44, 68, 60, 82, 74, 92, 70, 96, 88, 100];
  return (
    <div className="flex h-16 items-end gap-1.5">
      {bars.map((height, index) => (
        <div
          key={index}
          className={`flex-1 rounded-t-sm ${
            index > 8 ? "bg-ink" : "bg-ink/15"
          }`}
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
  );
}

export default function Landing({ onCreate }) {
  return (
    <div className="min-h-screen overflow-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-ink-muted md:flex">
          <a className="transition hover:text-ink" href="#product">
            Product
          </a>
          <a className="transition hover:text-ink" href="#how">
            How it works
          </a>
          <a className="transition hover:text-ink" href="#business">
            For business
          </a>
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted sm:inline-flex">
            Testnet
          </span>
          <Button size="sm" variant="primary" onClick={onCreate}>
            Create account
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-10 sm:px-8 lg:grid-cols-[1.04fr_0.96fr] lg:pb-28 lg:pt-16">
          <div className="relative z-10">
            <Badge tone="lime" className="mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-ink" />
              Built on Stellar · USDC · Soroban
            </Badge>
            <h1 className="max-w-2xl text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-ink sm:text-6xl lg:text-7xl">
              Get paid in
              <span className="relative mx-2 inline-block">
                <span className="relative z-10">stablecoins.</span>
                <span className="absolute inset-x-0 bottom-1 z-0 h-3 -rotate-1 rounded bg-lime sm:h-4" />
              </span>
              Keep every cent.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg">
              Xhop is a merchant payment rail for local business. Accept USDC,
              hand transaction fees to a Soroban relayer, and manage your
              business wallet without leaving the browser.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button size="lg" onClick={onCreate} className="group">
                Create Business Account
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </Button>
              <a
                href="#how"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white px-6 text-sm font-semibold text-ink transition hover:bg-cream"
              >
                See how it works
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-ink" />
                No seed phrase uploads
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-ink" />
                Fee sponsorship included
              </span>
              <span className="inline-flex items-center gap-2">
                <Check className="h-4 w-4 text-ink" />
                Live testnet balances
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg lg:max-w-none">
            <div className="dot-grid absolute -inset-8 rounded-[3rem] opacity-50" />
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lime/50 blur-3xl" />

            <div className="relative z-10">
              <Card className="bg-white p-5 sm:p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                      Kofi&apos;s Kitchen
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-ink-muted">
                      Available balance
                    </p>
                    <div className="mt-1 flex items-end gap-2">
                      <p className="text-4xl font-semibold tracking-[-0.04em]">
                        4,820.50
                      </p>
                      <span className="mb-1.5 text-sm font-semibold text-ink-muted">
                        USDC
                      </span>
                    </div>
                  </div>
                  <Badge tone="green">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    Live
                  </Badge>
                </div>

                <div className="mt-6 rounded-2xl bg-paper p-4">
                  <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    <span>This week</span>
                    <span className="text-ink">+18.4%</span>
                  </div>
                  <MiniChart />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-line p-3.5">
                    <div className="flex items-center gap-2 text-ink-muted">
                      <LinkIcon className="h-4 w-4" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                        Link
                      </span>
                    </div>
                    <p className="mt-2 truncate text-sm font-semibold">
                      xhop.app/pay/8f2a
                    </p>
                  </div>
                  <div className="rounded-2xl border border-line p-3.5">
                    <div className="flex items-center gap-2 text-ink-muted">
                      <Sparkles className="h-4 w-4" />
                      <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">
                        Fee
                      </span>
                    </div>
                    <p className="mt-2 text-sm font-semibold">Sponsored</p>
                  </div>
                </div>
              </Card>

              <div className="absolute -bottom-7 -left-3 hidden w-64 rotate-[-2deg] rounded-2xl border border-line bg-cream p-4 shadow-lift sm:block">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    Payment received
                  </span>
                  <Badge tone="lime">+ 48.00 USDC</Badge>
                </div>
                <p className="mt-2 text-sm font-medium text-ink-muted">
                  Table 12 · settled in 4.2s
                </p>
              </div>

              <div className="absolute -right-2 top-24 hidden rotate-[3deg] items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 shadow-card sm:flex">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-semibold">Fee sponsored</span>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-line bg-cream/60">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 px-5 py-6 text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted sm:flex-row sm:px-8">
            <span>USDC settlement</span>
            <span className="hidden h-1 w-1 rounded-full bg-ink/20 sm:block" />
            <span>Soroban fee abstraction</span>
            <span className="hidden h-1 w-1 rounded-full bg-ink/20 sm:block" />
            <span>Local key custody</span>
            <span className="hidden h-1 w-1 rounded-full bg-ink/20 sm:block" />
            <span>Instant checkout links</span>
          </div>
        </section>

        <section id="product" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              The payment layer
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Everything a local merchant needs. Nothing they don&apos;t.
            </h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card
                  key={feature.title}
                  className="group bg-white transition hover:-translate-y-1 hover:shadow-lift"
                >
                  <div
                    className={`grid h-11 w-11 place-items-center rounded-2xl ${feature.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 text-lg font-semibold tracking-[-0.02em]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {feature.body}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        <section id="how" className="bg-ink py-20 text-white lg:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
                  How it works
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                  From signup to settled in under a minute.
                </h2>
              </div>
              <Button variant="lime" onClick={onCreate} className="w-fit">
                Start on testnet
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="rounded-3xl border border-white/10 bg-white/[0.04] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-lime">
                      {step.number}
                    </span>
                    <span className="h-8 w-8 rounded-full border border-white/10" />
                  </div>
                  <h3 className="mt-8 text-lg font-semibold tracking-[-0.02em]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">
                    {step.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="business" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="flex flex-col justify-between bg-lime p-7 sm:p-9">
              <div>
                <Store className="h-8 w-8" />
                <h2 className="mt-8 max-w-lg text-3xl font-semibold leading-tight tracking-[-0.04em] sm:text-4xl">
                  A checkout that feels like cash, settles like crypto.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-relaxed text-ink/70">
                  Your customers don&apos;t need XLM for gas. The relayer signs
                  the fee bump, the contract enforces the rules, and your USDC
                  arrives net and on time.
                </p>
              </div>
              <Button onClick={onCreate} className="mt-10 w-fit">
                Create your account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Card>
            <div className="grid gap-4">
              <Card className="bg-white">
                <div className="flex items-start justify-between">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-paper">
                    <Bank className="h-5 w-5" />
                  </div>
                  <Badge tone="neutral">Off-ramp ready</Badge>
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-[-0.02em]">
                  Cash out to local rails
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Simulate M-PESA, bank, and anchor withdrawals from the same
                  dashboard when it&apos;s time to settle fiat.
                </p>
              </Card>
              <Card className="bg-white">
                <div className="flex items-start justify-between">
                  <div className="grid h-11 w-11 place-items-center rounded-2xl bg-paper">
                    <Activity className="h-5 w-5" />
                  </div>
                  <Badge tone="neutral">Audit trail</Badge>
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-[-0.02em]">
                  Every payment, accounted for
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Transfers, trustline changes, and fee sponsorship receipts
                  land in a clean activity feed with timestamps and tx hashes.
                </p>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-ink-muted sm:flex-row sm:px-8">
          <Logo markClassName="h-7 w-7 rounded-lg" textClassName="text-base" />
          <p>Stellar testnet demo · Built for local business</p>
          <p>USDC · Soroban · Horizon</p>
        </div>
      </footer>
    </div>
  );
}
