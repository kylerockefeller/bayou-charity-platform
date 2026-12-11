import { safeStoragePath } from './share/public-image.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MAX_GALLERY_PIN_BYTES = 8_000_000;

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
