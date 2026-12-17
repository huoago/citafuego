import { complaintsUrl } from './complaints.ts';
import { isLaunchSku } from './launch-catalog.ts';

export type Channel = 'yape' | 'mercadopago' | 'paypal';
export type Acceptance = {
  channel: Channel;
  sku: string;
  currency: 'PEN' | 'USD';
  amountMinor: number;
  // SHA-256 of restricted review artifacts. Never commit customer records or receipts.
  rights: string;
  liveSettlement: string;
  verifiedDownload: string;
  refundAndRevocation: string;
};

// A reviewer adds one row only after reconciling the evidence in PAYMENT_ACCEPTANCE_REPORT.md.
// Empty by design. This reduces the existing provider allowlists and never grants ownership.
export const accepted: readonly Acceptance[] = [];

export function matchesAcceptance(row: Acceptance, channel: Channel, sku: string, amountMinor: number) {
  const hashes = [row.rights, row.liveSettlement, row.verifiedDownload, row.refundAndRevocation];
  return isLaunchSku(sku) && row.channel === channel && row.sku === sku &&
    row.currency === (channel === 'paypal' ? 'USD' : 'PEN') &&
    Number.isSafeInteger(amountMinor) && amountMinor > 0 && row.amountMinor === amountMinor &&
    new Set(hashes).size === hashes.length && hashes.every(h => /^[a-f0-9]{64}$/.test(h) && !/^0+$/.test(h));
}

export function liveOfferApproved(channel: Channel, sku: string, amountMinor: number) {
  // Only issued reports have a server-owned, hash-verifiable delivery today.
  return Boolean(complaintsUrl()) && process.env.VERCEL_ENV === 'production' && sku.startsWith('ASTRO_') &&
    accepted.some(row => matchesAcceptance(row, channel, sku, amountMinor));
}
