"use client";

import { Card, CopyButton } from "@/components/ui";
import { config } from "@/lib/config";
import { useAuth } from "@/components/auth/AuthProvider";
import { shortenAddress } from "@/lib/format";
import PageHeader from "@/components/dashboard/PageHeader";
import { Shield, Wallet } from "@/components/icons";

export default function AdminSettingsPage() {
  const { user } = useAuth();

  const rows = [
    ["Signed in as", `${user?.name} · ${user?.email}`],
    ["Role", user?.role],
    ["Network", config.network],
    ["USDC issuer", config.usdcIssuer],
    ["USDC SAC", config.usdcSac],
    ["Contract", config.contractId],
    ["Treasury", config.treasury],
    ["Horizon", config.horizonUrl],
    ["Soroban RPC", config.sorobanRpcUrl],
  ];

  return (
    <div>
      <PageHeader
        title="Platform settings"
        description="Environment and contract configuration for this deployment."
      />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Deployment configuration</h3>
          </div>
          <div className="mt-4 divide-y divide-line">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <span className="text-xs text-ink-muted">{label}</span>
                <span className="flex min-w-0 items-center gap-1 font-mono text-xs">
                  <span className="truncate">
                    {value && value.length > 42
                      ? shortenAddress(value, 10)
                      : value || "Not configured"}
                  </span>
                  {value ? <CopyButton value={value} label="" /> : null}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Custody model</h3>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Merchant wallets are custodial and encrypted server-side. Personal
            accounts use Freighter self-custody; only public keys are stored.
          </p>
          <div className="mt-4 rounded-xl bg-ink/[0.03] p-3 text-xs leading-relaxed text-ink-muted">
            Wallet secrets use AES-256-GCM with{" "}
            <span className="font-mono">WALLET_ENCRYPTION_KEY</span>. Rotate the
            key only with a planned re-encryption migration.
          </div>
        </Card>
      </div>
    </div>
  );
}
