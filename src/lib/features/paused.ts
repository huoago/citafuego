// Leave order history, privately owned files, account management and provider callbacks intact.
const retired = /^\/(?:fitness|ai|github-projects|estudio|marca|experiencias|random-connect|match-intelligence|gifts\/(?:ai-music|ai-video)|shop\/(?:cancion-suno|video-seedance)\/?$)(?:\/|$)/;
const writes = /^\/api\/(?:fitness|boost|random|social|stories|blog|chat|messages|recommendations|dates|interactions|discovery|rewind|presence|creators\/apply)(?:\/|$)/;
export const legacyEnabled = process.env.NEXT_PUBLIC_LEGACY_MODULES_ENABLED === 'true';

export function pausedModule(path: string) {
  return !legacyEnabled && retired.test(path.replace(/^\/(?:es|pt|en|zh)(?=\/)/,''));
}

export function pausedApi(path: string, method: string) {
  if (legacyEnabled || method === 'OPTIONS') return false;
  // Keep reads and erasure available for prior users. Pause new entries and public listings.
  return /^\/api\/(?:fitness|random|recommendations)(?:\/|$)/.test(path) ||
    (writes.test(path) && ['POST','PUT','PATCH'].includes(method) &&
      !/\/(?:remove|delete|report|block|export|hide|privacy)(?:\/|$)/.test(path));
}
