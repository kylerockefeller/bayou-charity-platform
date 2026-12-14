const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PUBLIC_PREFIX = '/storage/v1/object/public/gallery-public/';
const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9._-]{0,120}$/;

export const MAX_GALLERY_PIN_BYTES = 8_000_000;

function httpsOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function safeStoragePath(storagePath: string): string | null {
  if (!storagePath || storagePath.length > 400) return null;
  if (storagePath.includes('..') || storagePath.includes('\\') || storagePath.includes('://')) return null;
  if (storagePath.startsWith('/') || storagePath.startsWith('.')) return null;
  const parts = storagePath.split('/');
  if (parts.length < 1 || parts.length > 6) return null;
  if (!parts.every((part) => SAFE_SEGMENT.test(part))) return null;
  return storagePath;
}

// Public object URL only. The copy must not use the service role to read a
// private bucket, and it must not follow a redirect off this host.
export function publicGalleryObjectUrl(supabaseUrl: string, storagePath: string): string | null {
  const origin = httpsOrigin(supabaseUrl);
  const path = safeStoragePath(storagePath);
  if (!origin || !path) return null;
  const encoded = path.split('/').map((part) => encodeURIComponent(part)).join('/');
  const target = new URL(`${PUBLIC_PREFIX}${encoded}`, origin);
  if (target.origin !== origin || target.search || target.hash) return null;
  if (target.pathname !== `${PUBLIC_PREFIX}${encoded}`) return null;
  return target.toString();
}

// A pin may copy only an approved gallery row whose storage path is safe to
// request from the public gallery bucket. Pending, rejected, and private
// objects never qualify. member_id is taken from that row, never from the client.
export function publicGalleryAttachment(row: {
  status?: unknown;
  storage_path?: unknown;
  member_id?: unknown;
} | null): { storagePath: string; memberId: string | null } | null {
  if (!row || row.status !== 'approved') return null;
  if (typeof row.storage_path !== 'string') return null;
  const storagePath = safeStoragePath(row.storage_path);
  if (!storagePath) return null;
  if (row.member_id == null) return { storagePath, memberId: null };
  if (typeof row.member_id !== 'string' || !UUID.test(row.member_id)) return null;
  return { storagePath, memberId: row.member_id };
}

export function acceptedPublicImage(input: {
  status: number;
  contentType: string | null;
  byteLength: number;
}): boolean {
  if (input.status !== 200) return false;
  if (input.byteLength <= 0 || input.byteLength > MAX_GALLERY_PIN_BYTES) return false;
  const type = (input.contentType ?? '').split(';')[0]?.trim().toLowerCase() ?? '';
  if (!type || type.startsWith('image/') || type === 'application/octet-stream') return true;
  return false;
}
