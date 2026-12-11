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

export type IssuanceReceipt = {serial:number;units:number;commitment:string;hash:string;pool?:RewardPool|null;epoch?:number|null};
export const GENESIS_HASH = '0'.repeat(64);

export function rewardUnits(serial: number) {
  if (!Number.isSafeInteger(serial) || serial < 1 || serial > REWARD_SLOTS) return 0;
  return FIRST_REWARD / (2 ** Math.floor((serial - 1) / REWARDS_PER_EPOCH));
}

export async function nextIssuanceHash(previous: string, serial: number, units: number, commitment: string, pool?:RewardPool|null, epoch?:number|null) {
  const base = `${previous}:${serial}:${units}:${commitment}`;
  const encoded = new TextEncoder().encode(pool == null ? base : `${base}:${pool}:${epoch}`);
  const hash = await crypto.subtle.digest('SHA-256',encoded);
  return Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('');
}

export const POINTS_V2_CAP = 1_000_000_000;
export const POINTS_POOL_CAP = POINTS_V2_CAP / 5;
export const MAX_RECEIPT_SERIAL = 4 * POINTS_POOL_CAP * UNITS_PER_POINT;
export const RETIREMENT_TRANCHES = 4;

export const REWARD_POOLS = {
  signup: {name:'Registros', initial:2},
  referral: {name:'Invitaciones', initial:4},
  conquest: {name:'Conquistas', initial:64},
} as const;
export type RewardPool = keyof typeof REWARD_POOLS;
export type PointsPool = RewardPool | 'reserve' | 'retirement';

export function timeRewardUnits(pool: RewardPool, epoch:number) {
  if (!Number.isSafeInteger(epoch) || epoch < 0 || epoch > 16) return 0;
  return Math.floor(REWARD_POOLS[pool].initial * UNITS_PER_POINT / 2 ** epoch);
}

export function retiredUnits(epoch:number) {
  return Math.min(Math.max(Math.floor(epoch),0),RETIREMENT_TRANCHES)
    * POINTS_POOL_CAP * UNITS_PER_POINT / RETIREMENT_TRANCHES;
}
