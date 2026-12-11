import { photoCreditLine } from '@/lib/photo-credit';
import { ID_PATTERN, ogTitle, publicSpecies } from './copy';
import { sanitizeCrop, type PinCrop } from '@/lib/pin-crop';
import { readBundledAsset } from './assets';
import { isAllowedPublicGalleryUrl, planShareImage, type ShareImagePlan } from './public-image';

export type ShareKind = 'pin' | 'gallery' | 'avatar';
export type ShareImageSource = ShareImagePlan['source'];

export type ShareMeta = {
  title: string;
  species: string | null;
  credit: string | null;
};

export type ShareRecord = ShareMeta & {
  crop: PinCrop | null;
  bytes: Uint8Array;
  source: ShareImageSource;
};

type SupabaseEnv = { url: string; serviceKey: string };

const MAX_IMAGE_BYTES = 8_000_000;

function env(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

function headers(serviceKey: string): HeadersInit {
  return { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
}

async function rest(env: SupabaseEnv, path: string): Promise<unknown> {
  let origin: string;
  try {
    const base = new URL(env.url);
    if (base.protocol !== 'https:' || base.username || base.password) return null;
    origin = base.origin;
  } catch {
    return null;
  }
  const response = await fetch(`${origin}/rest/v1/${path}`, { headers: headers(env.serviceKey) });
  if (!response.ok) return null;
  return response.json();
}

function firstRow(data: unknown): Record<string, unknown> | null {
  if (!Array.isArray(data) || !data[0] || typeof data[0] !== 'object') return null;
  return data[0] as Record<string, unknown>;
}

function displayName(row: Record<string, unknown>): string | null {
  const profiles = row.profiles;
  const profile = Array.isArray(profiles) ? profiles[0] : profiles;
  if (!profile || typeof profile !== 'object' || !('display_name' in profile)) return null;
  const name = (profile as { display_name?: unknown }).display_name;
  return typeof name === 'string' ? name : null;
}

function cropFrom(row: Record<string, unknown>): PinCrop | null {
  const x = row.photo_crop_x;
  const y = row.photo_crop_y;
  const zoom = row.photo_crop_zoom;
  if (typeof x !== 'number' && typeof y !== 'number' && typeof zoom !== 'number') return null;
  return sanitizeCrop({
    x: typeof x === 'number' ? x : 50,
    y: typeof y === 'number' ? y : 50,
    zoom: typeof zoom === 'number' ? zoom : 1,
  });
}

async function readLimited(response: Response): Promise<Uint8Array | null> {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && (declared <= 0 || declared > MAX_IMAGE_BYTES)) return null;
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_IMAGE_BYTES) {
      void reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.byteLength > 0 ? bytes : null;
}

// No service-role header. Redirects are not followed: a public object must
// itself be the image, not a bounce to some other host.
async function downloadPublicGallery(supabaseUrl: string, target: string): Promise<Uint8Array | null> {
  if (!isAllowedPublicGalleryUrl(supabaseUrl, target)) return null;
  let response: Response;
  try {
    response = await fetch(target, { redirect: 'manual', headers: { Accept: 'image/*' } });
  } catch {
    return null;
  }
  // Do not await cancel(): under Next's patched fetch it never settles for a
  // redirect, error, or non-image body, and the request hangs.
  if (response.status < 200 || response.status >= 300) {
    void response.body?.cancel().catch(() => {});
    return null;
  }
  const type = response.headers.get('content-type') ?? '';
  if (!type.startsWith('image/')) {
    void response.body?.cancel().catch(() => {});
    return null;
  }
  return readLimited(response);
}

async function pinRow(env: SupabaseEnv, id: string): Promise<Record<string, unknown> | null> {
  const encoded = encodeURIComponent(id);
  const withSource = await rest(
    env,
    `pins?id=eq.${encoded}&select=species,source_submission_id,profiles!pins_user_id_fkey(display_name)`,
  );
  if (Array.isArray(withSource)) return firstRow(withSource);
  const legacy = await rest(env, `pins?id=eq.${encoded}&select=species,profiles!pins_user_id_fkey(display_name)`);
  return firstRow(legacy);
}

async function galleryRow(env: SupabaseEnv, id: string): Promise<Record<string, unknown> | null> {
  const encoded = encodeURIComponent(id);
  const withCrop = await rest(
    env,
    `gallery_submissions?id=eq.${encoded}&select=status,storage_path,photo_crop_x,photo_crop_y,photo_crop_zoom,profiles!member_id(display_name)`,
  );
  if (Array.isArray(withCrop)) return firstRow(withCrop);
  const plain = await rest(
    env,
    `gallery_submissions?id=eq.${encoded}&select=status,storage_path,profiles!member_id(display_name)`,
  );
  return firstRow(plain);
}

type Located = {
  title: string;
  species: string | null;
  credit: string | null;
  crop: PinCrop | null;
  source: ShareImageSource;
  fetchBytes: () => Promise<Uint8Array | null>;
};

function defaultImage(): Located {
  return {
    title: ogTitle(null),
    species: null,
    credit: null,
    crop: null,
    source: 'default',
    fetchBytes: () => readBundledAsset('marsh'),
  };
}

function publicImage(
  supabaseUrl: string,
  row: Record<string, unknown>,
  plan: Extract<ShareImagePlan, { source: 'public' }>,
  species: string | null,
  credit: string | null,
): Located {
  return {
    title: ogTitle(displayName(row)),
    species,
    credit,
    crop: cropFrom(row),
    source: 'public',
    fetchBytes: () => downloadPublicGallery(supabaseUrl, plan.url),
  };
}

async function locate(kind: ShareKind, id: string): Promise<Located | null> {
  if (!ID_PATTERN.test(id)) return null;
  const supabase = env();
  if (!supabase) return null;

  if (kind === 'pin') {
    const row = await pinRow(supabase, id);
    if (!row) return null;
    const sourceId = typeof row.source_submission_id === 'string' ? row.source_submission_id : '';
    const gallery = sourceId && ID_PATTERN.test(sourceId) ? await galleryRow(supabase, sourceId) : null;
    const plan = planShareImage({
      kind: 'pin',
      supabaseUrl: supabase.url,
      galleryStatus: gallery?.status,
      galleryPath: gallery?.storage_path,
    });
    if (plan.source === 'public' && gallery) {
      return publicImage(
        supabase.url,
        gallery,
        plan,
        publicSpecies(typeof row.species === 'string' ? row.species : null),
        photoCreditLine(displayName(gallery)),
      );
    }
    return defaultImage();
  }

  if (kind === 'gallery') {
    const row = await galleryRow(supabase, id);
    if (!row) return null;
    const plan = planShareImage({
      kind: 'gallery',
      supabaseUrl: supabase.url,
      galleryStatus: row.status,
      galleryPath: row.storage_path,
    });
    if (plan.source === 'public') return publicImage(supabase.url, row, plan, null, null);
    return defaultImage();
  }

  // avatar_url is member-editable and is never a share image.
  const profile = firstRow(await rest(supabase, `profiles?id=eq.${encodeURIComponent(id)}&select=id`));
  if (!profile) return null;
  return defaultImage();
}

export async function loadShareMeta(kind: ShareKind, id: string): Promise<ShareMeta | null> {
  const located = await locate(kind, id);
  if (!located) return null;
  return { title: located.title, species: located.species, credit: located.credit };
}

export async function loadShareRecord(kind: ShareKind, id: string): Promise<ShareRecord | null> {
  const located = await locate(kind, id);
  if (!located) return null;
  const bytes = await located.fetchBytes();
  if (located.source === 'public' && bytes) {
    return {
      title: located.title,
      species: located.species,
      credit: located.credit,
      crop: located.crop,
      bytes,
      source: 'public',
    };
  }
  try {
    const fallback = located.source === 'default' && bytes ? bytes : await readBundledAsset('marsh');
    return {
      title: ogTitle(null),
      species: null,
      credit: null,
      crop: null,
      bytes: fallback,
      source: 'default',
    };
  } catch {
    return null;
  }
}
