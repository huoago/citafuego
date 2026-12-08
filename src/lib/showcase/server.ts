import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { hasAgeDeclaration } from '@/lib/age-declaration.server';

type ProfileMediaBucket = 'profile-photos' | 'profile-videos';

async function getDirectoryClient() {
  if (!(await hasAgeDeclaration())) return null;
  return createServiceClient();
}

async function signPaths(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: Array<string | null | undefined>,
  bucket: ProfileMediaBucket,
): Promise<Map<string, string | null>> {
  const urls = new Map<string, string | null>();
  const unique = Array.from(new Set(paths.filter((path): path is string => Boolean(path))));
  if (!unique.length) return urls;
  try {
    const { data } = await supabase.storage.from(bucket).createSignedUrls(unique, 600);
    for (const item of data ?? []) {
      if (item.path) urls.set(item.path, item.signedUrl ?? null);
    }
  } catch {
    // Omit media when Storage is unavailable.
  }
  return urls;
}

// Favorites and other member surfaces keep their existing viewer-scoped Storage permissions.
export async function signMediaPaths(
  paths: Array<string | null | undefined>,
  bucket: ProfileMediaBucket,
): Promise<Map<string, string | null>> {
  if (!paths.some(Boolean)) return new Map();
  try {
    return await signPaths(await createClient(), paths, bucket);
  } catch {
    return new Map();
  }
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
  const supabase = await getDirectoryClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc('resolve_profile_handle', { p_handle: handleOrId });
  return (data as string | null) ?? null;
}

export async function getProfileHandleFor(userId: string): Promise<string | null> {
  const supabase = await getDirectoryClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc('profile_handle_for', { p_user: userId });
  return (data as string | null) ?? null;
}

export async function getDirectoryAvailability(): Promise<'ready' | 'unavailable'> {
  try {
    const supabase = await getDirectoryClient();
    if (!supabase) return 'ready';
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

type DirectoryQuery = {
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
};

// Only storage paths selected by the moderated directory RPC can be signed here.
export async function getPublicDirectoryRows(params: DirectoryQuery): Promise<Record<string, unknown>[] | null> {
  try {
    const supabase = await getDirectoryClient();
    if (!supabase) return null;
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
    if (error || !Array.isArray(data)) return null;
    const rows = data as Record<string, unknown>[];
    const paths = rows.map((row) => typeof row.photo_url === 'string' ? row.photo_url : null);
    const signed = await signPaths(supabase, paths, 'profile-photos');
    return rows.map((row, index) => ({ ...row, photo_url: signed.get(paths[index] ?? '') ?? null }));
  } catch {
    return null;
  }
}

export async function getPublicProfilesPage(params: DirectoryQuery): Promise<ShowcaseCard[]> {
  const rows = await getPublicDirectoryRows(params);
  return (rows ?? []).map((row) => ({
    id: String(row.id ?? ''),
    handle: String(row.handle ?? ''),
    displayName: String(row.display_name ?? ''),
    city: (row.city as string | null) ?? null,
    district: (row.district as string | null) ?? null,
    bio: String(row.bio ?? ''),
    age: row.age == null ? null : Number(row.age),
    interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
    hasPhoto: Boolean(row.has_photo),
    photoUrl: typeof row.photo_url === 'string' ? row.photo_url : null,
    photoCount: Number(row.photo_count ?? 0),
    verified: Boolean(row.verified),
    isBoosted: Boolean(row.is_boosted),
    updatedAt: (row.updated_at as string | null) ?? null,
  }));
}

export async function getPublicProfileShowcase(handle: string): Promise<ShowcaseProfile | null> {
  try {
    const supabase = await getDirectoryClient();
    if (!supabase) return null;
    const { data, error } = await supabase.rpc('get_public_profile_showcase', { p_handle: handle });
    if (error || !data) return null;
    const row = data as Record<string, unknown>;
    if (row.visible !== true) return null;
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
      signPaths(supabase, photos.map((p) => p.url), 'profile-photos'),
      signPaths(supabase, videos.map((v) => v.url), 'profile-videos'),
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
