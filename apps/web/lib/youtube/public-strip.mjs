// Public YouTube strip for the homepage. Titles and links come from the
// channel Atom feed only. No API key, no iframe, no tracking parameters.
// Video id 6IcpNFHIC-s is a safety denylist and is never returned.

import {
  BAYOU_CHANNEL_ID,
  isAllowedChannelUrl,
  isAllowedThumbnailUrl,
  isYouTubeVideoId,
  plainText,
  thumbnailUrlFor,
} from './feed.ts';

export const EXCLUDED_PUBLIC_VIDEO_IDS = Object.freeze(['6IcpNFHIC-s']);
export const PUBLIC_STRIP_LIMIT = 3;
const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const PUBLISHED = /^\d{4}-\d{2}-\d{2}T[0-9:.+-]+$/;

function isExcluded(id) {
  return EXCLUDED_PUBLIC_VIDEO_IDS.includes(id);
}

function feedChannelId(xml) {
  const href = xml.match(
    /<link\b[^>]*\brel=["']alternate["'][^>]*\bhref=["'](https:\/\/www\.youtube\.com\/channel\/UC[A-Za-z0-9_-]{22})["']/i,
  )?.[1]
    ?? xml.match(
      /<link\b[^>]*\bhref=["'](https:\/\/www\.youtube\.com\/channel\/UC[A-Za-z0-9_-]{22})["'][^>]*\brel=["']alternate["']/i,
    )?.[1];
  if (!href || !isAllowedChannelUrl(href)) return null;
  const id = new URL(href).pathname.slice('/channel/'.length);
  return CHANNEL_ID.test(id) ? id : null;
}

function entryTitle(entry) {
  const raw = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return plainText(cdata?.[1] ?? raw);
}

function entryPublished(entry) {
  const value = entry.match(/<published>([^<]*)<\/published>/)?.[1]?.trim() ?? '';
  return PUBLISHED.test(value) ? value : '';
}

/** watch or shorts, taken from the feed link. Extra query params are rejected. */
export function publicVideoKind(entry, id) {
  if (!isYouTubeVideoId(id)) return null;
  let watch = false;
  const hrefs = entry.match(/href="https:\/\/www\.youtube\.com\/[^"]+"/g) ?? [];
  for (const token of hrefs) {
    const href = token.slice('href="'.length, -1);
    let parsed;
    try {
      parsed = new URL(href);
    } catch {
      continue;
    }
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'www.youtube.com') continue;
    if (parsed.username || parsed.password || parsed.port || parsed.hash) continue;
    if (parsed.pathname === `/shorts/${id}` && !parsed.search) return 'shorts';
    const v = parsed.searchParams.get('v');
    if (
      parsed.pathname === '/watch'
      && v === id
      && [...parsed.searchParams.keys()].length === 1
    ) {
      watch = true;
    }
  }
  return watch ? 'watch' : null;
}

export function publicVideoUrl(id, kind) {
  if (!isYouTubeVideoId(id)) return null;
  if (kind === 'shorts') return `https://www.youtube.com/shorts/${id}`;
  if (kind === 'watch') return `https://www.youtube.com/watch?v=${id}`;
  return null;
}

function newestFirst(videos) {
  return [...videos].sort((a, b) => {
    if (a.publishedAt === b.publishedAt) return 0;
    if (!a.publishedAt) return 1;
    if (!b.publishedAt) return -1;
    return a.publishedAt < b.publishedAt ? 1 : -1;
  });
}

function toStripVideo(id, title, publishedAt, kind) {
  if (!isYouTubeVideoId(id) || isExcluded(id)) return null;
  const safeTitle = plainText(title);
  if (!safeTitle) return null;
  const url = publicVideoUrl(id, kind);
  const thumbnailUrl = thumbnailUrlFor(id);
  if (!url || !thumbnailUrl || !isAllowedThumbnailUrl(thumbnailUrl, id)) return null;
  if (publicVideoKind(`href="${url}"`, id) !== kind) return null;
  return {
    id,
    title: safeTitle,
    publishedAt: PUBLISHED.test(publishedAt) ? publishedAt : '',
    kind,
    thumbnailUrl,
    url,
  };
}

/**
 * Newest-first public videos for the Bayou channel.
 * Null when the feed is not that channel. The denylist is applied before the limit.
 */
export function parsePublicStrip(xml) {
  if (typeof xml !== 'string' || feedChannelId(xml) !== BAYOU_CHANNEL_ID) return null;
  const videos = [];
  const seen = new Set();
  for (const entry of xml.match(/<entry\b[\s\S]*?<\/entry>/g) ?? []) {
    const id = entry.match(/<yt:videoId>\s*([A-Za-z0-9_-]{11})\s*<\/yt:videoId>/)?.[1];
    if (!id || !isYouTubeVideoId(id) || seen.has(id) || isExcluded(id)) continue;
    const entryChannel = entry.match(/<yt:channelId>\s*(UC[A-Za-z0-9_-]{22})\s*<\/yt:channelId>/)?.[1];
    if (entryChannel !== BAYOU_CHANNEL_ID) continue;
    const kind = publicVideoKind(entry, id);
    const video = kind ? toStripVideo(id, entryTitle(entry), entryPublished(entry), kind) : null;
    if (!video) continue;
    seen.add(id);
    videos.push(video);
  }
  return newestFirst(videos).slice(0, PUBLIC_STRIP_LIMIT);
}

/** Drop denied, malformed, or tracking-parameter links from a snapshot or a feed parse. */
export function sanitizePublicStrip(value) {
  const list = Array.isArray(value) ? value : value?.videos;
  if (!Array.isArray(list)) return [];
  const videos = [];
  const seen = new Set();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id : '';
    if (!isYouTubeVideoId(id) || seen.has(id) || isExcluded(id)) continue;
    const kind = item.kind === 'shorts' || item.kind === 'watch' ? item.kind : null;
    const publishedAt = typeof item.publishedAt === 'string' ? item.publishedAt : '';
    const video = kind ? toStripVideo(id, typeof item.title === 'string' ? item.title : '', publishedAt, kind) : null;
    if (!video) continue;
    seen.add(id);
    videos.push(video);
  }
  return newestFirst(videos).slice(0, PUBLIC_STRIP_LIMIT);
}
