export function numberValue(value: unknown): number {
  if (value === null || value === undefined) return 0;
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function dateValue(value: unknown): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function publicUser(user: any) {
  if (!user) return null;
  const merchant =
    user.ownedMerchant ||
    user.merchantMemberships?.[0]?.merchant ||
    user.merchant ||
    null;
  const wallet =
    merchant?.wallets?.[0] ||
    user.wallets?.[0] ||
    user.merchantMemberships?.[0]?.merchant?.wallets?.[0] ||
    null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    merchantId: merchant?.id || null,
    merchant: merchant
      ? {
          id: merchant.id,
          name: merchant.name,
          slug: merchant.slug,
          status: merchant.status,
          wallet: wallet ? publicWallet(wallet) : null,
        }
      : null,
    wallet: wallet ? publicWallet(wallet) : null,
    createdAt: dateValue(user.createdAt),
  };
}

export function publicWallet(wallet: any) {
  if (!wallet) return null;
  return {
    id: wallet.id,
    publicKey: wallet.publicKey,
    custody: wallet.custody,
    network: wallet.network,
    trustlineStatus: wallet.trustlineStatus,
    onboardingError: wallet.onboardingError || null,
    fundedAt: dateValue(wallet.fundedAt),
    trustlineAddedAt: dateValue(wallet.trustlineAddedAt),
    createdAt: dateValue(wallet.createdAt),
  };
}
