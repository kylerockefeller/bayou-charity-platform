import { isRealDate } from '@/lib/jpeg-metadata';
import { MAX_GALLERY_PIN_BYTES, acceptedPublicImage, publicGalleryAttachment } from '@/lib/pin-gallery';
import { lightShareJpeg } from '@/lib/share/light';
import { publicGalleryObjectUrl } from '@/lib/share/public-image';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Body = {
  submissionId?: unknown;
  lat?: unknown;
  lng?: unknown;
  caption?: unknown;
  species?: unknown;
  locationName?: unknown;
  catchDate?: unknown;
};

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return Response.json({ error: 'Send the pin as JSON.' }, { status: 415 });
  }
  if (!sameOrigin(request)) {
    return Response.json({ error: 'Open the map and try again.' }, { status: 403 });
  }

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Could not read the request.' }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    return Response.json({ error: 'Pin copying is not configured on the server.' }, { status: 500 });
  }

  const submissionId = typeof body.submissionId === 'string' ? body.submissionId : '';
  const caption = typeof body.caption === 'string' ? body.caption.trim() : '';
  const species = typeof body.species === 'string' ? body.species.trim() : '';
  const locationName = typeof body.locationName === 'string' ? body.locationName.trim() : '';
  const catchDate = typeof body.catchDate === 'string' ? body.catchDate : '';
  const lat = typeof body.lat === 'number' ? body.lat : Number.NaN;
  const lng = typeof body.lng === 'number' ? body.lng : Number.NaN;
  if (!UUID.test(submissionId) || !caption || caption.length > 280) {
    return Response.json({ error: 'Choose an approved gallery photo and a caption.' }, { status: 400 });
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return Response.json({ error: 'Drop the pin on the map first.' }, { status: 400 });
  }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());
  if (!isRealDate(catchDate)) {
    return Response.json({ error: 'Catch date is not a real date.' }, { status: 400 });
  }
  if (catchDate > today) {
    return Response.json({ error: 'Catch date cannot be in the future.' }, { status: 400 });
  }

  let copiedPath: string | null = null;
  let pinId = '';
  try {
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
      return Response.json({ error: 'Only an admin can pin a gallery photo.' }, { status: 403 });
    }

    const guard = await rpc(url, serviceKey, 'pin_source_guard_ready', {});
    const publicGuard = await rpc(url, serviceKey, 'pin_public_gallery_guard_ready', {});
    if (guard !== true || publicGuard !== true) {
      return Response.json({ error: 'Pin credit protection is not ready.' }, { status: 503 });
    }

    const submissionResponse = await fetch(
      `${url}/rest/v1/gallery_submissions?id=eq.${encodeURIComponent(submissionId)}&select=id,status,storage_path,member_id`,
      { headers: serviceHeaders(serviceKey) },
    );
    const submissions = await submissionResponse.json().catch(() => null);
    const submission = Array.isArray(submissions) ? submissions[0] : null;
    const attachment = submissionResponse.ok ? publicGalleryAttachment(submission) : null;
    const sourceUrl = attachment ? publicGalleryObjectUrl(url, attachment.storagePath) : null;
    if (!attachment || !sourceUrl) {
      return Response.json({ error: 'That gallery photo is not in the public gallery.' }, { status: 400 });
    }

    const allowed = await rpc(url, serviceKey, 'consume_pin_gallery_attempt', { actor: adminId });
    if (allowed !== true) {
      return Response.json({ error: 'Too many gallery pins. Try again in a few minutes.' }, { status: 429 });
    }

    const source = await fetch(sourceUrl, { redirect: 'manual', headers: { Accept: 'image/*' } });
    const declared = Number(source.headers.get('content-length'));
    if (
      source.status !== 200
      || (Number.isFinite(declared) && (declared <= 0 || declared > MAX_GALLERY_PIN_BYTES))
    ) {
      void source.body?.cancel().catch(() => undefined);
      return Response.json({ error: 'That photo is not in the public gallery.' }, { status: 400 });
    }
    const bytes = new Uint8Array(await source.arrayBuffer());
    if (!acceptedPublicImage({
      status: source.status,
      contentType: source.headers.get('content-type'),
      byteLength: bytes.byteLength,
    })) {
      return Response.json({ error: 'That gallery photo cannot be copied.' }, { status: 400 });
    }
    const cleaned = await lightShareJpeg(bytes, 'square');
    if (!isJpeg(cleaned)) {
      return Response.json({ error: 'That gallery photo cannot be copied.' }, { status: 400 });
    }

    const destPath = `${adminId}/${crypto.randomUUID()}.jpg`;
    copiedPath = destPath;
    const uploaded = await fetch(`${url}/storage/v1/object/pin-photos/${encodePath(destPath)}`, {
      method: 'POST',
      headers: {
        ...serviceHeaders(serviceKey),
        'Content-Type': 'image/jpeg',
        'x-upsert': 'false',
      },
      body: Buffer.from(cleaned),
    });
    if (!uploaded.ok) {
      copiedPath = null;
      return Response.json({ error: 'Could not copy the gallery photo.' }, { status: 500 });
    }

    const pinResponse = await fetch(`${url}/rest/v1/pins`, {
      method: 'POST',
      headers: {
        ...serviceHeaders(serviceKey),
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        user_id: adminId,
        caption,
        species: species.slice(0, 80) || null,
        location_name: locationName.slice(0, 120) || null,
        catch_date: catchDate,
        lat,
        lng,
        photo_url: destPath,
        flagged: false,
        source_submission_id: submissionId,
        source_member_id: attachment.memberId,
      }),
    });
    const pins = await pinResponse.json().catch(() => null);
    const saved = Array.isArray(pins) ? pins[0] : null;
    pinId = typeof saved?.id === 'string' ? saved.id : '';
    const creditedMember = typeof saved?.source_member_id === 'string' ? saved.source_member_id : attachment.memberId;
    if (!pinResponse.ok || !UUID.test(pinId)) {
      await removeObject(url, serviceKey, destPath);
      copiedPath = null;
      pinId = '';
      return Response.json({ error: 'Could not save the pin.' }, { status: 500 });
    }

    const auditResponse = await fetch(`${url}/rest/v1/pin_gallery_audit`, {
      method: 'POST',
      headers: {
        ...serviceHeaders(serviceKey),
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        admin_id: adminId,
        source_submission_id: submissionId,
        source_member_id: creditedMember,
        pin_id: pinId,
      }),
    });
    if (!auditResponse.ok) {
      await fetch(`${url}/rest/v1/pins?id=eq.${encodeURIComponent(pinId)}`, {
        method: 'DELETE',
        headers: serviceHeaders(serviceKey),
      });
      await removeObject(url, serviceKey, destPath);
      copiedPath = null;
      pinId = '';
      return Response.json({ error: 'Could not record the pin.' }, { status: 500 });
    }

    copiedPath = null;
    pinId = '';
    return Response.json({ ok: true, pinId: pins[0].id });
  } catch {
    if (pinId) {
      await fetch(`${url}/rest/v1/pins?id=eq.${encodeURIComponent(pinId)}`, {
        method: 'DELETE',
        headers: serviceHeaders(serviceKey),
      }).catch(() => undefined);
    }
    if (copiedPath) await removeObject(url, serviceKey, copiedPath);
    return Response.json({ error: 'Could not pin that gallery photo.' }, { status: 500 });
  }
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

async function rpc(url: string, serviceKey: string, fn: string, body: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { ...serviceHeaders(serviceKey), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) return null;
  return response.json().catch(() => null);
}

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8;
}

function serviceHeaders(serviceKey: string): Record<string, string> {
  return { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` };
}

function encodePath(storagePath: string): string {
  return storagePath.split('/').map((part) => encodeURIComponent(part)).join('/');
}

async function removeObject(url: string, serviceKey: string, storagePath: string): Promise<void> {
  await fetch(`${url}/storage/v1/object/pin-photos/${encodePath(storagePath)}`, {
    method: 'DELETE',
    headers: serviceHeaders(serviceKey),
  }).catch(() => undefined);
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
  const direct = pairs.find((cookie) => cookie.name === key)?.value;
  let raw = direct ?? '';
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
