import 'server-only';
import { createClient } from '@/lib/supabase/server';

export const MODULE_KEYS = {
  SWIPE_ENABLED: 'SWIPE_ENABLED',
  AI_MATCH_ENABLED: 'AI_MATCH_ENABLED',
  CHAT_ENABLED: 'CHAT_ENABLED',
  VIDEO_CALLS_ENABLED: 'VIDEO_CALLS_ENABLED',
  SHOWCASE_DIRECTORY_ENABLED: 'SHOWCASE_DIRECTORY_ENABLED',
  VIDEO_UPLOAD_ENABLED: 'VIDEO_UPLOAD_ENABLED',
  PAID_BOOST_ENABLED: 'PAID_BOOST_ENABLED',
  REFERRAL_BOOST_ENABLED: 'REFERRAL_BOOST_ENABLED',
} as const;

export type ModuleKey = keyof typeof MODULE_KEYS;

// V1.0 opens with the basic showcase only. Everything else stays OFF until
// it passes its own production acceptance.
const DEFAULT_ENABLED: Record<ModuleKey, boolean> = {
  SWIPE_ENABLED: false,
  AI_MATCH_ENABLED: false,
  CHAT_ENABLED: false,
  VIDEO_CALLS_ENABLED: false,
  SHOWCASE_DIRECTORY_ENABLED: true,
  VIDEO_UPLOAD_ENABLED: false,
  PAID_BOOST_ENABLED: false,
  REFERRAL_BOOST_ENABLED: false,
};

export function moduleDefaultEnabled(key: ModuleKey): boolean {
  return DEFAULT_ENABLED[key];
}

/**
 * Server-side module gate. Deny-by-default: when the database flag does not
 * exist or cannot be read, the module resolves to false, so no endpoint can
 * be called just because the UI was changed.
 */
export async function isModuleEnabled(key: ModuleKey): Promise<boolean> {
  const envKey = `CF_MODULE_${key}`;
  const override = process.env[envKey];
  if (override === 'true') return true;
  if (override === 'false') return false;
  try {
    const supabase = await createClient();
    const { data } = await supabase.rpc('get_module_toggle', { p_key: key });
    if (typeof data === 'boolean') return data;
  } catch {
    // RPC missing: fall through to deny-by-default
  }
  return moduleDefaultEnabled(key);
}

export async function getModuleStates(): Promise<Record<ModuleKey, boolean>> {
  const keys = Object.keys(MODULE_KEYS) as ModuleKey[];
  const entries = await Promise.all(keys.map(async (key) => [key, await isModuleEnabled(key)] as const));
  return Object.fromEntries(entries) as Record<ModuleKey, boolean>;
}

/** Throws-free gate used by API routes: returns the enabled state. */
export async function moduleEnabled(key: ModuleKey): Promise<boolean> {
  return isModuleEnabled(key);
}

/** API helper: respond 503 when a module is disabled. */
export async function requireModuleEnabled(key: ModuleKey): Promise<{ ok: true } | { ok: false; response: Response }> {
  const enabled = await isModuleEnabled(key);
  if (enabled) return { ok: true };
  return {
    ok: false,
    response: new Response(JSON.stringify({ error: 'module_disabled', module: key }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    }),
  };
}
