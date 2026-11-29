import { Badge, Card, CopyButton } from "./ui";
import { Check, Lock, Sparkles } from "./icons";
import { shortenAddress } from "@/lib/format";

export default function RelayerCard({
  relayer,
  contractId,
  treasury,
  network,
}) {
  const relayerReady = Boolean(relayer?.configured);
  const contractReady = Boolean(contractId);
  const treasuryReady = Boolean(treasury);
  const fullyReady = relayerReady && contractReady && treasuryReady;

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.02em]">
            Fee sponsorship
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            Soroban relayer + payment contract
          </p>
        </div>
        <Badge tone={fullyReady ? "green" : "amber"}>
          {fullyReady ? "Live" : "Simulation mode"}
        </Badge>
      </div>

      <div className="mt-4 space-y-2">
        <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Relayer
            </span>
            {relayerReady ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                Configured
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                <Lock className="h-3.5 w-3.5" />
                Missing secret
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-1">
            <p className="truncate font-mono text-[11px] text-ink-muted">
              {relayer?.publicKey
                ? shortenAddress(relayer.publicKey, 8)
                : "Set SOROBAN_RELAYER_SECRET_KEY"}
            </p>
            {relayer?.publicKey ? (
              <CopyButton value={relayer.publicKey} />
            ) : null}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Contract
            </span>
            <span className="text-[11px] font-semibold">
              {contractReady ? "Connected" : "Not deployed"}
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-ink-muted">
            {contractId ? shortenAddress(contractId, 8) : "custom-payment-rail"}
          </p>
        </div>

        <div className="rounded-xl border border-line bg-white px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Treasury
            </span>
            <span className="text-[11px] font-semibold">
              {treasury ? "Set" : "Not set"}
            </span>
          </div>
          <p className="mt-1 truncate font-mono text-[11px] text-ink-muted">
            {treasury
              ? shortenAddress(treasury, 8)
              : "Set NEXT_PUBLIC_TREASURY_PUBKEY"}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl bg-paper px-3.5 py-2.5">
        <Sparkles className="h-4 w-4 shrink-0" />
        <p className="text-[11px] leading-relaxed text-ink-muted">
          0.5% protocol fee · 1,000 USDC cap · customer fee paid by the relayer
          on {network || "testnet"}.
        </p>
      </div>
    </Card>
  );
}
