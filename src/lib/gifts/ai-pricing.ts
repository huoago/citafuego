const basis = 10_000;

type CostBreakdown = {
  modelMinor: number;
  operatingMinor: number;
  reserveMinor: number;
  fixedFeeMinor: number;
  paymentFeeBps: number;
  marginBps: number;
};

export function estimateAiPrice(cost: CostBreakdown) {
  const amounts = [cost.modelMinor, cost.operatingMinor, cost.reserveMinor, cost.fixedFeeMinor];
  const rates = [cost.paymentFeeBps, cost.marginBps];
  if ([...amounts, ...rates].some((value) => !Number.isSafeInteger(value) || value < 0)) return null;
  if (cost.modelMinor === 0) return null;
  const denominator = basis - cost.paymentFeeBps - cost.marginBps;
  if (denominator <= 0) return null;
  const costs = amounts.reduce((total, value) => total + BigInt(value), 0n);
  const estimated = (costs * BigInt(basis) + BigInt(denominator - 1)) / BigInt(denominator);
  return estimated <= BigInt(Number.MAX_SAFE_INTEGER) ? { amountMinor: Number(estimated), currency: 'PEN' as const } : null;
}
