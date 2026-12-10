import type { SupabaseClient } from '@supabase/supabase-js';

const BUCKET = 'pin-photos';
const SIGNED_URL_SECONDS = 60 * 60;

export function pinPhotoPath(photoUrl: string | null | undefined): string | null {
  if (!photoUrl) return null;
  const trimmed = photoUrl.trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    if (trimmed.includes('..') || trimmed.startsWith('/')) return null;
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    const marker = `/${BUCKET}/`;
    const idx = url.pathname.indexOf(marker);
    if (idx === -1) return null;
    return decodeURIComponent(url.pathname.slice(idx + marker.length).split('?')[0]);
  } catch {
    return null;
  }
}

export async function signedPinPhotoUrl(
  supabase: SupabaseClient,
  photoUrl: string | null | undefined,
): Promise<string | null> {
  const path = pinPhotoPath(photoUrl);
  if (!path) return null;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, SIGNED_URL_SECONDS);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function withSignedPinPhotos<T extends { photo_url: string | null }>(
  supabase: SupabaseClient,
  rows: T[],
): Promise<T[]> {
  const paths = [...new Set(rows.map((row) => pinPhotoPath(row.photo_url)).filter((path): path is string => Boolean(path)))];
  if (paths.length === 0) return rows;
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  const signed = new Map<string, string>();
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) signed.set(item.path, item.signedUrl);
  }
  return rows.map((row) => {
    const path = pinPhotoPath(row.photo_url);
    const url = path ? signed.get(path) : null;
    return url ? { ...row, photo_url: url } : row;
  });
}

export async function uploadPinPhoto(
  supabase: SupabaseClient,
  userId: string,
  file: File,
): Promise<{ path: string } | { error: string }> {
  const ext = file.type === 'image/jpeg' ? 'jpg' : (file.name.split('.').pop() ?? 'jpg');
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false });
  if (error) return { error: error.message };
  return { path };
}

export async function removeUploadedPinPhoto(
  supabase: SupabaseClient,
  path: string,
): Promise<void> {
  await supabase.storage.from(BUCKET).remove([path]);
}

export async function removePinPhotoByUrl(
  supabase: SupabaseClient,
  photoUrl: string | null,
): Promise<string | null> {
  const path = pinPhotoPath(photoUrl);
  if (!path) return null;
  const { error } = await supabase.storage.from(BUCKET).remove([path]);
  if (error && !/not found|does not exist/i.test(error.message)) return error.message;
  return null;
}
