export const UNITS_PER_POINT = 1024;
export const REWARDS_PER_EPOCH = 1024;
export const FIRST_REWARD = 64 * UNITS_PER_POINT;
export const EPOCHS = 11;
export const REWARD_SLOTS = REWARDS_PER_EPOCH * EPOCHS;
export const SUPPLY_CAP_POINTS = 131_008;
export const PALETTE_PRICE = 8;
export const BONUS_COLORS = [
  {color:'#1494ac', name:'Glaciar'}, {color:'#ef9054', name:'Ámbar'},
  {color:'#387245', name:'Bosque'}, {color:'#a83bcc', name:'Orquídea'},
] as const;

export type IssuanceReceipt = {serial:number;units:number;commitment:string;hash:string};
export const GENESIS_HASH = '0'.repeat(64);

export function rewardUnits(serial: number) {
  if (!Number.isSafeInteger(serial) || serial < 1 || serial > REWARD_SLOTS) return 0;
  return FIRST_REWARD / (2 ** Math.floor((serial - 1) / REWARDS_PER_EPOCH));
}

export async function nextIssuanceHash(previous: string, serial: number, units: number, commitment: string) {
  const encoded = new TextEncoder().encode(`${previous}:${serial}:${units}:${commitment}`);
  const hash = await crypto.subtle.digest('SHA-256',encoded);
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
}
