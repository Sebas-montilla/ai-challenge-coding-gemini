import type { CurrencyCode, MoneyCents } from "@/common/lib/types/shared.types";

export function formatCurrencyCents(
  amountCents: MoneyCents,
  currency: CurrencyCode = "USD"
): string {
  const isNegative = amountCents < 0;
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amountCents) / 100);

  return isNegative ? `-${formatted}` : formatted;
}
