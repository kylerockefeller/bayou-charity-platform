// Share previews are public. The only photo they may use is an approved
// gallery object in the public gallery bucket, fetched from a URL this
// module builds. Profile pictures, pin photos, and pending gallery photos
// are not share images.

export const PUBLIC_GALLERY_BUCKET = 'gallery-public';

const PUBLIC_PREFIX = `/storage/v1/object/public/${PUBLIC_GALLERY_BUCKET}/`;
const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

export type ShareImagePlan =
  | { source: 'public'; url: string }
  | { source: 'default' };

export function httpsOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function safeStoragePath(storagePath: string): string | null {
  if (!storagePath || storagePath.length > 400) return null;
  if (storagePath.includes('..') || storagePath.includes('\\') || storagePath.includes('://')) return null;
  if (storagePath.startsWith('/') || storagePath.startsWith('.')) return null;
  const parts = storagePath.split('/');
  if (parts.length < 1 || parts.length > 6) return null;
  if (!parts.every((part) => SAFE_SEGMENT.test(part))) return null;
  return storagePath;
}

export function publicGalleryObjectUrl(supabaseUrl: string, storagePath: string): string | null {
  const origin = httpsOrigin(supabaseUrl);
  const path = safeStoragePath(storagePath);
  if (!origin || !path) return null;
  const encoded = path.split('/').map((part) => encodeURIComponent(part)).join('/');
  const target = new URL(`${PUBLIC_PREFIX}${encoded}`, origin);
  if (!isAllowedPublicGalleryUrl(origin, target.toString())) return null;
  return target.toString();
}

// Origin is compared with URL.origin. A string prefix would treat
// https://<project>.supabase.co.evil.example as the project host and would
// also accept private object paths on the real host.
export function isAllowedPublicGalleryUrl(supabaseUrl: string, candidate: string): boolean {
  const origin = httpsOrigin(supabaseUrl);
  if (!origin) return false;
  let target: URL;
  try {
    target = new URL(candidate);
  } catch {
    return false;
  }
  if (target.origin !== origin) return false;
  if (target.protocol !== 'https:' || target.username || target.password) return false;
  if (target.search || target.hash) return false;
  if (!target.pathname.startsWith(PUBLIC_PREFIX)) return false;
  const rest = target.pathname.slice(PUBLIC_PREFIX.length);
  let decoded: string;
  try {
    decoded = rest.split('/').map((part) => decodeURIComponent(part)).join('/');
  } catch {
    return false;
  }
  if (safeStoragePath(decoded) !== decoded) return false;
  const encoded = decoded.split('/').map((part) => encodeURIComponent(part)).join('/');
  return target.pathname === `${PUBLIC_PREFIX}${encoded}`;
}

export function planShareImage(input: {
  kind: 'pin' | 'gallery' | 'avatar';
  supabaseUrl: string;
  galleryStatus?: unknown;
  galleryPath?: unknown;
}): ShareImagePlan {
  if (input.kind === 'avatar') return { source: 'default' };
  if (input.galleryStatus !== 'approved' || typeof input.galleryPath !== 'string') {
    return { source: 'default' };
  }
  const url = publicGalleryObjectUrl(input.supabaseUrl, input.galleryPath);
  if (!url) return { source: 'default' };
  return { source: 'public', url };
}
