import { displayCrop, jpegSize } from '@/lib/pin-crop';
import { lightShareJpeg, shareFrame } from '@/lib/share/light';
import { loadShareRecord, type ShareKind } from '@/lib/share/load';

export const dynamic = 'force-dynamic';

const KINDS = new Set<ShareKind>(['pin', 'gallery', 'avatar']);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const kind = url.searchParams.get('kind');
  const id = url.searchParams.get('id') ?? '';
  const variant = url.searchParams.get('variant') === 'og' ? 'og' : 'square';
  if (!kind || !KINDS.has(kind as ShareKind)) {
    return new Response('Unknown photo.', { status: 404 });
  }

  const download = url.searchParams.get('download') === '1';
  const cacheUrl = new URL(url.origin + url.pathname);
  cacheUrl.searchParams.set('kind', kind);
  cacheUrl.searchParams.set('id', id);
  cacheUrl.searchParams.set('variant', variant);
  if (download) cacheUrl.searchParams.set('download', '1');
  const cacheKey = new Request(cacheUrl.toString(), { method: 'GET' });
  const cache = (caches as { default?: Cache }).default;
  const cached = cache ? await cache.match(cacheKey).catch(() => undefined) : undefined;
  if (cached) {
    const hit = new Response(cached.body, { status: cached.status, headers: cached.headers });
    hit.headers.set('X-Share-Cache', 'hit');
    return hit;
  }

  try {
    const record = await loadShareRecord(kind as ShareKind, id);
    if (!record) return new Response('Photo not available.', { status: 404 });
    const imageSize = jpegSize(record.bytes);
    const frame = shareFrame(variant);
    const crop = imageSize
      ? displayCrop(record.crop ? {
        photo_crop_x: record.crop.x,
        photo_crop_y: record.crop.y,
        photo_crop_zoom: record.crop.zoom,
      } : null, frame, imageSize)
      : record.crop;
    const jpeg = await lightShareJpeg(record.bytes, variant, crop);
    if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) {
      return new Response('Photo not available.', { status: 404 });
    }
    const response = new Response(Buffer.from(jpeg), {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
        'X-Share-Cache': 'miss',
        'Content-Disposition': `${download ? 'attachment' : 'inline'}; filename="bayou-charity-catch.jpg"`,
      },
    });
    if (cache) await cache.put(cacheKey, response.clone()).catch(() => undefined);
    return response;
  } catch {
    return new Response('Could not prepare the photo.', { status: 500 });
  }
}
