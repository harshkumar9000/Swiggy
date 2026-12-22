const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '₹0';
  return inrFormatter.format(Math.round(numeric));
}

/**
 * Returns an integer discount percentage only when both prices are positive
 * and the LastCall price is strictly below the reference menu price.
 */
export function calculateDiscountPercent(originalPrice, lastCallPrice) {
  const orig = Number(originalPrice);
  const lc = Number(lastCallPrice);
  if (!Number.isFinite(orig) || !Number.isFinite(lc)) return null;
  if (orig <= 0 || lc <= 0 || lc >= orig) return null;
  const pct = Math.round(((orig - lc) / orig) * 100);
  return pct > 0 ? pct : null;
}
