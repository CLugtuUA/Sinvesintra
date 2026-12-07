export function formatPriceCents(priceCents: number, currency = "USD"): string {
  const amount = priceCents / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function centsToPayPalDecimal(priceCents: number): string {
  return (priceCents / 100).toFixed(2);
}
