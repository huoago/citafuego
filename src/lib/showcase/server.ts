import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';

/**
 * The production storage schema has no storage.create_signed_url SQL function,
 * so the directory RPCs return raw storage paths and this module signs them
 * through the storage API with the viewer's own credentials (anon or the
 * current session). Anonymous visitors can only sign approved/eligible photos
 * (or approved videos) of active, publicly visible, directory-approved
 * profiles via the profile_photos_anon_select_approved /
 * profile_videos_anon_select_approved storage policies.
 */
export async function signMediaPaths(
  paths: Array<string | null | undefined>,
  bucket: 'profile-photos' | 'profile-videos',
): Promise<Map<string, string | null>> {
  const map = new Map<string, string | null>();
  const unique = Array.from(new Set(paths.map((p) => (p ?? '').trim()).filter(Boolean)));
  if (!unique.length) return map;
  try {
    const supabase = await createClient();
    const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 600);
    for (const item of data ?? []) {
      if (item.path) map.set(item.path, item.signedUrl ?? null);
    }
  } catch {
    // keep nulls: the card renders a placeholder instead of a broken URL
  }
  return map;
}

export type ShowcaseCard = {
  id: string;
  handle: string;
  displayName: string;
  city: string | null;
  district: string | null;
  bio: string;
  age: number | null;
  interests: string[];
  hasPhoto: boolean;
  photoUrl: string | null;
  photoCount: number;
  verified: boolean;
  isBoosted: boolean;
  updatedAt: string | null;
};

export type ShowcaseProfile = {
  visible: boolean;
  id?: string;
  handle?: string;
  displayName?: string;
  bio?: string;
  city?: string | null;
  district?: string | null;
  age?: number | null;
  verified?: boolean;
  occupation?: string | null;
  languages?: string[];
  updatedAt?: string | null;
  isBoosted?: boolean;
  interests?: string[];
  photos?: { id: string; position: number; primary: boolean; url: string | null }[];
  videos?: { id: string; url: string | null }[];
  followers?: number;
  favorites?: number;
};

export type CityCount = { city: string; district: string; count: number };

export async function resolveProfileHandle(handleOrId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc('resolve_profile_handle', { p_handle: handleOrId });
  return (data as string | null) ?? null;
}

export async function getProfileHandleFor(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc('profile_handle_for', { p_user: userId });
  return (data as string | null) ?? null;
}

export async function getDirectoryAvailability(): Promise<'ready' | 'unavailable'> {
  if (!(await hasAgeDeclaration())) return 'ready';
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc('get_public_profiles_page', {
      p_city: null,
      p_district: null,
      p_query: null,
      p_verified: false,
      p_has_photo: false,
      p_sort: 'recommended',
      p_offset: 0,
      p_limit: 1,
      p_age_min: null,
      p_age_max: null,
      p_language: null,
      p_has_video: false,
    });
    if (error) return 'unavailable';
    return 'ready';
  } catch {
    return 'unavailable';
  }
}

export async function getPublicProfilesPage(params: {
  city?: string;
  district?: string;
  query?: string;
  verified?: boolean;
  hasPhoto?: boolean;
  sort?: string;
  offset?: number;
  limit?: number;
  ageMin?: number;
  ageMax?: number;
  language?: string;
  hasVideo?: boolean;
}): Promise<ShowcaseCard[]> {
  if (!(await hasAgeDeclaration())) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('get_public_profiles_page', {
      p_city: params.city ?? null,
      p_district: params.district ?? null,
      p_query: params.query ?? null,
      p_verified: params.verified ?? false,
      p_has_photo: params.hasPhoto ?? false,
      p_sort: params.sort ?? 'recommended',
      p_offset: params.offset ?? 0,
      p_limit: params.limit ?? 24,
      p_age_min: params.ageMin ?? null,
      p_age_max: params.ageMax ?? null,
      p_language: params.language ?? null,
      p_has_video: params.hasVideo ?? false,
    });
    if (error) return [];
    const rows = ((data as Record<string, unknown>[]) ?? []).map((row) => ({
      id: String(row.id ?? ''),
      handle: String(row.handle ?? ''),
      displayName: String(row.display_name ?? ''),
      city: (row.city as string | null) ?? null,
      district: (row.district as string | null) ?? null,
      bio: String(row.bio ?? ''),
      age: row.age == null ? null : Number(row.age),
      interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
      hasPhoto: Boolean(row.has_photo),
      photoPath: typeof row.photo_url === 'string' ? String(row.photo_url) : null,
      photoCount: Number(row.photo_count ?? 0),
      verified: Boolean(row.verified),
      isBoosted: Boolean(row.is_boosted),
      updatedAt: (row.updated_at as string | null) ?? null,
    }));
    const signed = await signMediaPaths(rows.map((r) => r.photoPath), 'profile-photos');
    return rows.map(({ photoPath, ...rest }) => ({
      ...rest,
      photoUrl: photoPath ? (signed.get(photoPath) ?? null) : null,
    })) as ShowcaseCard[];
  } catch {
    return [];
  }
}

export async function getPublicProfileShowcase(handle: string): Promise<ShowcaseProfile | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('get_public_profile_showcase', { p_handle: handle });
    if (error || !data) return null;
    const row = data as Record<string, unknown>;
    const photos = Array.isArray(row.photos)
      ? (row.photos as Record<string, unknown>[]).map((photo) => ({
          id: String(photo.id ?? ''),
          position: Number(photo.position ?? 0),
          primary: Boolean(photo.primary),
          url: String(photo.url ?? ''),
        }))
      : [];
    const videos = Array.isArray(row.videos)
      ? (row.videos as Record<string, unknown>[]).map((video) => ({ id: String(video.id ?? ''), url: String(video.url ?? '') }))
      : [];
    const [photoSigned, videoSigned] = await Promise.all([
      signMediaPaths(photos.map((p) => p.url), 'profile-photos'),
      signMediaPaths(videos.map((v) => v.url), 'profile-videos'),
    ]);
    return {
      visible: Boolean(row.visible),
      id: row.id ? String(row.id) : undefined,
      handle: row.handle ? String(row.handle) : undefined,
      displayName: row.displayName ? String(row.displayName) : undefined,
      bio: row.bio ? String(row.bio) : undefined,
      city: (row.city as string | null) ?? null,
      district: (row.district as string | null) ?? null,
      age: row.age == null ? null : Number(row.age),
      verified: Boolean(row.verified),
      occupation: row.occupation ? String(row.occupation) : null,
      languages: Array.isArray(row.languages) ? row.languages.map(String) : [],
      updatedAt: (row.updatedAt as string | null) ?? null,
      isBoosted: Boolean(row.isBoosted),
      interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
      photos: photos.map((photo) => ({ ...photo, url: photo.url ? (photoSigned.get(photo.url) ?? null) : (null as string | null) })),
      videos: videos.map((video) => ({ ...video, url: video.url ? (videoSigned.get(video.url) ?? null) : (null as string | null) })),
      followers: Number(row.followers ?? 0),
      favorites: Number(row.favorites ?? 0),
    };
  } catch {
    return null;
  }
}

export async function getPublicProfileCountsByCity(): Promise<CityCount[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc('public_profile_counts_by_city');
    if (error || !Array.isArray(data)) return [];
    return data.map((row) => ({
      city: String((row as Record<string, unknown>).city ?? ''),
      district: String((row as Record<string, unknown>).district ?? ''),
      count: Number((row as Record<string, unknown>).count ?? 0),
    }));
  } catch {
    return [];
  }
}
