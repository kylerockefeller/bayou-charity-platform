import { pinPhotoPath } from '@/lib/pin-photo';
import { copyBytesMatch, isRelocatedPinPath, orphanIsDeletable, relocateShouldSweep } from '@/lib/pin-relocate';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

// One-time deploy step. Copies every pin photo to a new object path, points
// pins.photo_url at that path, verifies the copy, then deletes the old object
// so a previously public URL no longer exists at the origin.

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return Response.json({ error: 'Send the request as JSON.' }, { status: 415 });
  }
  if (!sameOrigin(request)) {
    return Response.json({ error: 'Open the site and try again.' }, { status: 403 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    return Response.json({ error: 'Photo relocation is not configured on the server.' }, { status: 500 });
  }

  const accessToken = accessTokenFromCookie(request.headers.get('cookie'));
  if (!accessToken) return Response.json({ error: 'You must be signed in.' }, { status: 401 });
  const userResponse = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` },
  });
  const user = await userResponse.json().catch(() => null);
  const adminId = user && typeof user === 'object' && 'id' in user ? String(user.id) : '';
  if (!userResponse.ok || !UUID.test(adminId)) {
    return Response.json({ error: 'You must be signed in.' }, { status: 401 });
  }
  const profileResponse = await fetch(
    `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(adminId)}&select=role,status`,
    { headers: { apikey: anonKey, Authorization: `Bearer ${accessToken}` } },
  );
  const profiles = await profileResponse.json().catch(() => null);
  const profile = Array.isArray(profiles) ? profiles[0] : null;
  if (profile?.role !== 'admin' || profile?.status !== 'approved') {
    return Response.json({ error: 'Only an admin can relocate pin photos.' }, { status: 403 });
  }

  let sweep = false;
  try {
    sweep = relocateShouldSweep(await request.json());
  } catch {
    return Response.json({ error: 'Could not read the request.' }, { status: 400 });
  }

  const started = await rpc(url, serviceKey, 'begin_pin_relocate', { actor: adminId });
  if (started !== true) {
    return Response.json({ error: 'A relocate is already running.' }, { status: 409 });
  }

  let moved = 0;
  let skipped = 0;
  let deleted = 0;
  try {
    const pins = await readPins(url, serviceKey);
    if (pins === 'incomplete') {
      return Response.json({ error: 'The pin list was incomplete, so nothing was deleted.' }, { status: 500 });
    }

    for (const pin of pins) {
      const oldPath = pinPhotoPath(typeof pin.photo_url === 'string' ? pin.photo_url : null);
      const owner = typeof pin.user_id === 'string' && UUID.test(pin.user_id) ? pin.user_id : adminId;
      if (!oldPath || typeof pin.id !== 'string') continue;
      if (isRelocatedPinPath(oldPath)) {
        if (pin.photo_url !== oldPath) {
          await pointPin(url, serviceKey, pin.id, oldPath);
        }
        skipped += 1;
        continue;
      }
      const ext = oldPath.split('.').pop()?.toLowerCase();
      const suffix = ext === 'png' || ext === 'webp' || ext === 'gif' ? ext : 'jpg';
      const newPath = `${owner}/r/${crypto.randomUUID()}.${suffix}`;
      const source = await fetch(`${url}/storage/v1/object/pin-photos/${encodePath(oldPath)}`, {
        headers: serviceHeaders(serviceKey),
      });
      if (!source.ok) continue;
      const bytes = new Uint8Array(await source.arrayBuffer());
      if (bytes.byteLength === 0) continue;
      const type = source.headers.get('content-type')?.split(';')[0] || 'image/jpeg';
      const uploaded = await fetch(`${url}/storage/v1/object/pin-photos/${encodePath(newPath)}`, {
        method: 'POST',
        headers: { ...serviceHeaders(serviceKey), 'Content-Type': type, 'x-upsert': 'false' },
        body: Buffer.from(bytes),
      });
      if (!uploaded.ok) {
        return Response.json({ error: 'Could not copy a pin photo.', moved, skipped, deleted }, { status: 500 });
      }
      const check = await fetch(`${url}/storage/v1/object/pin-photos/${encodePath(newPath)}`, {
        headers: serviceHeaders(serviceKey),
      });
      const copied = new Uint8Array(await check.arrayBuffer());
      if (!check.ok || !(await copyBytesMatch(bytes, copied))) {
        await removeObject(url, serviceKey, newPath);
        return Response.json({ error: 'The copied pin photo did not match.', moved, skipped, deleted }, { status: 500 });
      }
      const pointed = await pointPin(url, serviceKey, pin.id, newPath);
      if (!pointed) {
        await removeObject(url, serviceKey, newPath);
        return Response.json({ error: 'Could not point the pin at the new photo.', moved, skipped, deleted }, { status: 500 });
      }
      if (oldPath !== newPath) {
        const removed = await removeObject(url, serviceKey, oldPath);
        if (removed) deleted += 1;
      }
      moved += 1;
    }

    if (sweep) {
      const livePins = await readPins(url, serviceKey);
      if (livePins === 'incomplete') {
        return Response.json({ error: 'The pin list was incomplete, so unused photos were kept.', moved, skipped, deleted, swept: false }, { status: 500 });
      }
      const live = new Set<string>();
      for (const pin of livePins) {
        const path = pinPhotoPath(typeof pin.photo_url === 'string' ? pin.photo_url : null);
        if (path) live.add(path);
      }
      const leftovers = await listObjects(url, serviceKey, '');
      if (leftovers === 'incomplete') {
        return Response.json({ error: 'The photo list was incomplete, so unused photos were kept.', moved, skipped, deleted, swept: false }, { status: 500 });
      }
      const now = Date.now();
      for (const object of leftovers) {
        if (live.has(object.path) || !orphanIsDeletable(object.createdAt, now)) continue;
        const removed = await removeObject(url, serviceKey, object.path);
        if (removed) deleted += 1;
      }
    }

    return Response.json({ ok: true, moved, skipped, deleted, swept: sweep });
  } finally {
    await rpc(url, serviceKey, 'finish_pin_relocate', {});
  }
}

type PinRow = { id?: string; user_id?: string; photo_url?: string };
type StoredObject = { path: string; createdAt: string | null };

async function readPins(url: string, serviceKey: string): Promise<PinRow[] | 'incomplete'> {
  const pins: PinRow[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE;
    const response = await fetch(
      `${url}/rest/v1/pins?select=id,user_id,photo_url&order=id.asc`,
      {
        headers: {
          ...serviceHeaders(serviceKey),
          Range: `${from}-${from + PAGE_SIZE - 1}`,
          Prefer: 'count=exact',
        },
      },
    );
    const rows = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(rows)) return 'incomplete';
    pins.push(...rows);
    const total = totalFrom(response.headers.get('content-range'));
    if (rows.length < PAGE_SIZE) return total === null || pins.length === total ? pins : 'incomplete';
    if (page === MAX_PAGES - 1) return 'incomplete';
  }
  return 'incomplete';
}

function totalFrom(contentRange: string | null): number | null {
  const match = contentRange?.match(/\/(\d+)$/);
  if (!match) return null;
  return Number(match[1]);
}

async function pointPin(url: string, serviceKey: string, id: string, photoUrl: string): Promise<boolean> {
  const update = await fetch(`${url}/rest/v1/pins?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: {
      ...serviceHeaders(serviceKey),
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: JSON.stringify({ photo_url: photoUrl }),
  });
  const updated = await update.json().catch(() => null);
  return update.ok && Array.isArray(updated) && updated[0]?.photo_url === photoUrl;
}

async function removeObject(url: string, serviceKey: string, storagePath: string): Promise<boolean> {
  const removed = await fetch(`${url}/storage/v1/object/pin-photos/${encodePath(storagePath)}`, {
    method: 'DELETE',
    headers: serviceHeaders(serviceKey),
  }).catch(() => null);
  return removed !== null && (removed.ok || removed.status === 404);
}

async function rpc(url: string, serviceKey: string, fn: string, body: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { ...serviceHeaders(serviceKey), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

async function listObjects(url: string, serviceKey: string, prefix: string): Promise<StoredObject[] | 'incomplete'> {
  const objects: StoredObject[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const response = await fetch(`${url}/storage/v1/object/list/pin-photos`, {
      method: 'POST',
      headers: { ...serviceHeaders(serviceKey), 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix, limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    });
    const rows = await response.json().catch(() => null);
    if (!response.ok || !Array.isArray(rows)) return 'incomplete';
    for (const row of rows) {
      const name = typeof row?.name === 'string' ? row.name : '';
      if (!name) continue;
      const path = prefix ? `${prefix}${name}` : name;
      if (row.id == null) {
        const nested = await listObjects(url, serviceKey, `${path}/`);
        if (nested === 'incomplete') return 'incomplete';
        objects.push(...nested);
      } else {
        objects.push({
          path,
          createdAt: typeof row.created_at === 'string' ? row.created_at : null,
        });
      }
    }
    if (rows.length < PAGE_SIZE) return objects;
  }
  return 'incomplete';
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function serviceHeaders(serviceKey: string): Record<string, string> {
  return { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
}

function encodePath(storagePath: string): string {
  return storagePath.split('/').map((part) => encodeURIComponent(part)).join('/');
}

function accessTokenFromCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';').flatMap((part) => {
    const index = part.indexOf('=');
    if (index < 1) return [];
    const name = part.slice(0, index).trim();
    const value = decodeURIComponent(part.slice(index + 1).trim());
    return name ? [{ name, value }] : [];
  });
  const named = pairs.find((cookie) => cookie.name.startsWith('sb-') && cookie.name.includes('auth-token'));
  if (!named) return null;
  const key = named.name.replace(/\.\d+$/, '');
  let raw = pairs.find((cookie) => cookie.name === key)?.value ?? '';
  if (!raw) {
    const chunks: string[] = [];
    for (let i = 0; ; i += 1) {
      const chunk = pairs.find((cookie) => cookie.name === `${key}.${i}`);
      if (!chunk) break;
      chunks.push(chunk.value);
    }
    raw = chunks.join('');
  }
  if (raw.startsWith('base64-')) raw = decodeBase64Url(raw.slice('base64-'.length));
  try {
    const session = JSON.parse(raw) as { access_token?: unknown };
    return typeof session.access_token === 'string' ? session.access_token : null;
  } catch {
    return null;
  }
}

function decodeBase64Url(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
