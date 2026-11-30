export type BoostEligibility = {
  eligible: boolean;
  reason: string;
  activeCandidates: number;
  threshold: number;
  priceMinor: number;
  currency: string;
  durationHours: number;
  currentWeight: number;
  activeEntitlement: { id: string; status: string; type: string; endsAt: string | null } | null;
};

export type BoostEntitlementView = {
  id: string;
  type: 'paid_7d' | 'referral_3d' | 'admin_grant';
  sourceType: 'payment' | 'referral' | 'admin';
  status: 'pending' | 'queued' | 'active' | 'paused' | 'expired' | 'revoked';
  startAt: string | null;
  expiresAt: string | null;
  remainingSeconds: number;
  priorityWeight: number;
  durationHours: number;
  queuedAt?: string;
  createdAt?: string;
  revokedAt?: string | null;
};

export type BoostDashboard = {
  ok: boolean;
  active: BoostEntitlementView | null;
  next: { id: string; type: string; status: string; queuedAt: string; remainingSeconds: number } | null;
  queued: number;
  weight: number;
  history: BoostEntitlementView[];
  stats: {
    periodStart: string;
    periodEnd: string;
    todayImpressions: number;
    impressions: number;
    uniqueViewers: number;
    profileVisits: number;
    likes: number;
    matches: number;
    previousPeriodImpressions: number;
    enoughData: boolean;
    daily: Array<{ date: string; impressions: number; uniqueViewers: number }>;
  };
  purchase: BoostEligibility;
};

export type ReferralDashboard = {
  code: string;
  link: string;
  monthKey: string;
  monthlyUsed: number;
  monthlyCap: number;
  remainingThisMonth: number;
  totalReferrals: number;
  pending: number;
  qualified: number;
  rejected: number;
  fraud: number;
  capped: number;
  rewardHours: number;
  rewardDays: number;
  rewards: Array<{ id: string; duration_hours: number; status: string; granted_at: string }>;
  referrals: Array<{ id: string; status: string; riskScore: number; observationEndsAt: string; qualifiedAt: string | null; createdAt: string }>;
  rules: { observationHours: number; durationHours: number; activationWindowDays: number };
};
