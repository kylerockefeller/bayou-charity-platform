const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

// A relocated pin photo lives at {owner}/r/{file}. Re-runs skip that shape.
const RELOCATED_PATH = new RegExp(`^${UUID}/r/${UUID}\\.(jpg|jpeg|png|webp|gif)$`, 'i');

export const ORPHAN_MIN_AGE_MS = 60 * 60 * 1000;

export function isRelocatedPinPath(path: string): boolean {
  return RELOCATED_PATH.test(path);
}

/** Unreferenced objects are deleted only when the body says so. */
export function relocateShouldSweep(body: unknown): boolean {
  return !!body && typeof body === 'object' && (body as { sweep?: unknown }).sweep === true;
}

export function orphanIsDeletable(createdAt: string | null, now: number, minAgeMs = ORPHAN_MIN_AGE_MS): boolean {
  if (!createdAt) return false;
  const created = Date.parse(createdAt);
  if (Number.isNaN(created)) return false;
  return now - created > minAgeMs;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const source = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const digest = await crypto.subtle.digest('SHA-256', source);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function copyBytesMatch(source: Uint8Array, copy: Uint8Array): Promise<boolean> {
  if (source.byteLength === 0 || copy.byteLength === 0) return false;
  return (await sha256Hex(source)) === (await sha256Hex(copy));
}
