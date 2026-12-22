// USD. Sum whole cents before displaying either proposal or computing a ratio.
function cents(value) {
  if (!Number.isFinite(value) || Math.abs(value) > 999999999.99) return null;
  const rounded = Math.round(value * 100);
  return rounded / 100 === value ? rounded : null;
}

export function proposalCost(setup, management, media, other) {
  const amounts = [setup, management, media, other].map(cents);
  if (amounts.some(value => value === null || value < 0)) return null;
  const [once, fee, spend, extras] = amounts;
  const monthly = fee + spend + extras;
  return { monthly: monthly / 100, quarter: (once + 3 * monthly) / 100 };
}

export function marketingReturn(revenue, directCost, marketing) {
  const [sales, expenses, spend] = [revenue, directCost, marketing].map(cents);
  if (sales === null || expenses === null || spend === null || sales < 0 || expenses < 0 || spend <= 0) return null;
  const profit = sales - expenses;
  const net = profit - spend;
  return { profit: profit / 100, net: net / 100, roi: net / spend };
}
