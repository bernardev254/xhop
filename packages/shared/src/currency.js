import { formatAmount } from "./format.js";

const parsedRate = Number(process.env.NEXT_PUBLIC_USDC_KES_RATE);
const kesRate = Number.isFinite(parsedRate) && parsedRate > 0 ? parsedRate : 129.5;

export const localCurrency = {
  code: "KES",
  symbol: "KSh",
  label: "Kenyan shilling",
  perUsdc: kesRate,
};

export function usdcToLocal(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return 0;
  return value * localCurrency.perUsdc;
}

export function formatLocal(amount, maximumFractionDigits = 2) {
  return `${localCurrency.symbol} ${formatAmount(amount, maximumFractionDigits)}`;
}

export function formatRate() {
  return `1 USDC = ${localCurrency.symbol} ${formatAmount(localCurrency.perUsdc, 2)}`;
}
