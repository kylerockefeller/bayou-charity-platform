// The worker cache key is kind, id, variant, download=1, and the image
// version. The id is lowercased so a mixed-case UUID cannot mint a second
// entry. The version keeps a previously cached private photo from being
// reused after the public-image rule changed. Client cache-buster params
// are not part of the key.

export const SHARE_IMAGE_VERSION = '2';

export function shareImageQuery(kind: string, id: string, variant: 'square' | 'og'): string {
  return new URLSearchParams({
    kind,
    id,
    variant,
    v: SHARE_IMAGE_VERSION,
  }).toString();
}

export function shareCacheUrl(requestUrl: string): string {
  const url = new URL(requestUrl);
  const cacheUrl = new URL(url.origin + url.pathname);
  const kind = url.searchParams.get('kind');
  const id = (url.searchParams.get('id') ?? '').toLowerCase();
  const variant = url.searchParams.get('variant') === 'og' ? 'og' : 'square';
  if (kind) cacheUrl.searchParams.set('kind', kind);
  cacheUrl.searchParams.set('id', id);
  cacheUrl.searchParams.set('variant', variant);
  cacheUrl.searchParams.set('v', SHARE_IMAGE_VERSION);
  if (url.searchParams.get('download') === '1') cacheUrl.searchParams.set('download', '1');
  return cacheUrl.toString();
}
