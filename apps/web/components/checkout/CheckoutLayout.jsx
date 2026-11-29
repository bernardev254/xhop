import Logo from "@/components/Logo";
import { ExternalLink, LinkIcon, Lock } from "@/components/icons";
import { config } from "@/lib/config";

export default function CheckoutLayout({ children }) {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5 sm:px-8">
        <Logo />
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
          <Lock className="h-3.5 w-3.5" />
          Secure checkout
        </span>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-16 pt-4 sm:px-8">
        {children}

        <div className="mx-auto mt-6 flex max-w-md items-center justify-center gap-2 text-[11px] text-ink-muted">
          <LinkIcon className="h-3.5 w-3.5" />
          <span>Powered by Xhop · Stellar {config.network}</span>
        </div>
      </main>

      <footer className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 border-t border-line px-5 py-6 text-[11px] text-ink-muted sm:flex-row sm:px-8">
        <p>USDC on Stellar · fee abstraction by Soroban</p>
        <a
          href={config.explorerUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 transition hover:text-ink"
        >
          Stellar testnet explorer
          <ExternalLink className="h-3 w-3" />
        </a>
      </footer>
    </div>
  );
}
