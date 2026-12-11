// The worker cache key is only kind, id, variant, and download=1.
// The id is lowercased so a mixed-case UUID cannot mint a second entry.

export function shareCacheUrl(requestUrl: string): string {
  const url = new URL(requestUrl);
  const cacheUrl = new URL(url.origin + url.pathname);
  const kind = url.searchParams.get('kind');
  const id = (url.searchParams.get('id') ?? '').toLowerCase();
  const variant = url.searchParams.get('variant') === 'og' ? 'og' : 'square';
  if (kind) cacheUrl.searchParams.set('kind', kind);
  cacheUrl.searchParams.set('id', id);
  cacheUrl.searchParams.set('variant', variant);
  if (url.searchParams.get('download') === '1') cacheUrl.searchParams.set('download', '1');
  return cacheUrl.toString();
}
