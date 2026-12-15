// Public @bayoucharity uploads. Parsed from YouTube's Atom feed after the
// handle page's canonical channel URL is checked against the id verified
// on 2026-12-12 from https://www.youtube.com/@bayoucharity.
// No API key. Titles and descriptions are reduced to plain text before they leave this module.

export const BAYOU_HANDLE = 'bayoucharity';
export const BAYOU_CHANNEL_ID = 'UCGqTLBiSs3fUwi6x_d4gzCw';
export const BAYOU_CHANNEL_URL = 'https://www.youtube.com/@bayoucharity';
export const DEFAULT_VIDEO_CAPTION = 'Watch on our YouTube channel.';
export const PAUSE_TARGET_ORIGIN = 'https://www.youtube-nocookie.com';

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const MAX_TITLE = 200;
const MAX_CAPTION = 280;
const CAPTION_ELLIPSIS = '…';
const MAX_PLAYLIST = 4;
const MAX_PRECEDING = 3;

export type BayouVideo = {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
};

export type PlayerState = {
  activeId: string;
  playing: boolean;
};

export type PlayerAction =
  | { type: 'play' }
  | { type: 'swap'; id: string; ids: readonly string[] };

export type PlayerView = {
  active: BayouVideo | null;
  thumbnails: Array<BayouVideo & { active: boolean }>;
  embedUrl: string | null;
  caption: string;
  channelUrl: typeof BAYOU_CHANNEL_URL;
};

export function isYouTubeVideoId(value: string): boolean {
  return VIDEO_ID.test(value);
}

export function isAllowedThumbnailUrl(url: string, videoId: string): boolean {
  if (!isYouTubeVideoId(videoId)) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'i.ytimg.com') return false;
  if (parsed.port || parsed.username || parsed.password || parsed.search || parsed.hash) return false;
  return parsed.pathname === `/vi/${videoId}/hqdefault.jpg`;
}

export function isAllowedChannelUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'www.youtube.com') return false;
  if (parsed.port || parsed.username || parsed.password || parsed.search || parsed.hash) return false;
  if (parsed.pathname === '/@bayoucharity') return true;
  const channel = parsed.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})$/);
  return channel?.[1] === BAYOU_CHANNEL_ID;
}

export function thumbnailUrlFor(videoId: string): string | null {
  if (!isYouTubeVideoId(videoId)) return null;
  const url = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  return isAllowedThumbnailUrl(url, videoId) ? url : null;
}

function codePoint(value: number): string {
  if (!Number.isInteger(value) || value < 32 || value > 0x10ffff) return '';
  if (value >= 0xd800 && value <= 0xdfff) return '';
  return String.fromCodePoint(value);
}

function feedCodePoint(code: number, breaksAsSpace: boolean): string {
  if (breaksAsSpace && (code === 9 || code === 10 || code === 13)) return ' ';
  return codePoint(code);
}

/** Decode XML text and drop markup and control characters. No length cap. */
function sanitizeFeedText(value: string, breaksAsSpace = false): string {
  const point = (code: number) => feedCodePoint(code, breaksAsSpace);
  const decoded = value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => point(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => point(Number(dec)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
  const text = breaksAsSpace ? decoded.replace(/[\t\r\n]+/g, ' ') : decoded;
  return text
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Decode XML text and drop any markup so feed titles cannot carry HTML. */
export function plainText(value: string): string {
  return sanitizeFeedText(value).slice(0, MAX_TITLE);
}

function clipCaption(text: string): string {
  if (text.length <= MAX_CAPTION) return text;
  let end = MAX_CAPTION - CAPTION_ELLIPSIS.length;
  const tail = text.charCodeAt(end - 1);
  if (tail >= 0xd800 && tail <= 0xdbff) end -= 1;
  return `${text.slice(0, end).trimEnd()}${CAPTION_ELLIPSIS}`;
}

/**
 * Plain-text video description. Line breaks become spaces. Markup, entities,
 * and other control characters are removed the same way as titles. Blank
 * input stays blank so the player can show the default caption.
 */
export function videoDescription(value: string): string {
  return clipCaption(sanitizeFeedText(value, true));
}

function pageClaimsHandle(html: string): boolean {
  const needle = `@${BAYOU_HANDLE}`;
  const haystack = html.toLowerCase();
  let index = haystack.indexOf(needle);
  while (index !== -1) {
    const next = haystack[index + needle.length] ?? '';
    if (!/[a-z0-9_-]/.test(next)) return true;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return false;
}

/** Canonical channel id on the @bayoucharity handle page, or null. */
export function channelIdFromHandlePage(html: string): string | null {
  if (!pageClaimsHandle(html)) return null;
  const links = html.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of links) {
    if (!/\brel\s*=\s*["']canonical["']/i.test(tag)) continue;
    const href = tag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href || !isAllowedChannelUrl(href)) continue;
    try {
      const id = new URL(href).pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})$/)?.[1];
      if (id === BAYOU_CHANNEL_ID) return id;
    } catch {
      continue;
    }
  }
  return null;
}

function feedChannelId(xml: string): string | null {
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

function textContent(raw: string): string {
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return cdata?.[1] ?? raw;
}

function entryTitle(entry: string): string {
  const raw = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
  return plainText(textContent(raw));
}

function entryDescription(entry: string): string {
  const raw = entry.match(/<media:description\b[^>]*>([\s\S]*?)<\/media:description>/)?.[1] ?? '';
  return videoDescription(textContent(raw));
}

function entryPublished(entry: string): string {
  const value = entry.match(/<published>([^<]*)<\/published>/)?.[1]?.trim() ?? '';
  return /^\d{4}-\d{2}-\d{2}T[0-9:.+-]+$/.test(value) ? value : '';
}

/** Newest-first videos for one verified channel. Null when the feed is not that channel. */
export function parseUploadsFeed(xml: string, channelId: string): BayouVideo[] | null {
  if (channelId !== BAYOU_CHANNEL_ID || feedChannelId(xml) !== channelId) return null;
  const videos: BayouVideo[] = [];
  const seen = new Set<string>();
  for (const entry of xml.match(/<entry\b[\s\S]*?<\/entry>/g) ?? []) {
    const id = entry.match(/<yt:videoId>\s*([A-Za-z0-9_-]{11})\s*<\/yt:videoId>/)?.[1];
    if (!id || !isYouTubeVideoId(id) || seen.has(id)) continue;
    const entryChannel = entry.match(/<yt:channelId>\s*(UC[A-Za-z0-9_-]{22})\s*<\/yt:channelId>/)?.[1];
    if (entryChannel !== channelId) continue;
    const watchId = entry.match(
      /href="https:\/\/www\.youtube\.com\/(?:watch\?v=|shorts\/)([A-Za-z0-9_-]{11})"/,
    )?.[1];
    if (watchId && watchId !== id) continue;
    const title = entryTitle(entry);
    const thumbnailUrl = thumbnailUrlFor(id);
    if (!title || !thumbnailUrl) continue;
    seen.add(id);
    videos.push({
      id,
      title,
      description: entryDescription(entry),
      thumbnailUrl,
      publishedAt: entryPublished(entry),
    });
    if (videos.length === MAX_PLAYLIST) break;
  }
  return videos;
}

export function collectUploads(html: string, xml: string): BayouVideo[] | null {
  const channelId = channelIdFromHandlePage(html);
  if (!channelId) return null;
  const videos = parseUploadsFeed(xml, channelId);
  if (!videos || videos.length === 0) return null;
  return videos;
}

export function safePlaylist(videos: readonly BayouVideo[]): BayouVideo[] {
  const playlist: BayouVideo[] = [];
  const seen = new Set<string>();
  for (const video of videos) {
    if (!video || !isYouTubeVideoId(video.id) || seen.has(video.id)) continue;
    if (!isAllowedThumbnailUrl(video.thumbnailUrl, video.id)) continue;
    const title = plainText(video.title);
    if (!title) continue;
    const description = videoDescription(typeof video.description === 'string' ? video.description : '');
    seen.add(video.id);
    playlist.push({
      id: video.id,
      title,
      description,
      thumbnailUrl: video.thumbnailUrl,
      publishedAt: typeof video.publishedAt === 'string' ? video.publishedAt : '',
    });
    if (playlist.length === MAX_PLAYLIST) break;
  }
  return playlist;
}

export function reducePlayer(state: PlayerState, action: PlayerAction): PlayerState {
  if (action.type === 'play') return { ...state, playing: true };
  if (!isYouTubeVideoId(action.id) || !action.ids.includes(action.id)) return state;
  if (action.id === state.activeId) return state;
  return { activeId: action.id, playing: state.playing };
}

export function embedUrl(videoId: string, origin?: string): string | null {
  if (!isYouTubeVideoId(videoId)) return null;
  const params = new URLSearchParams({
    autoplay: '1',
    enablejsapi: '1',
    modestbranding: '1',
    playsinline: '1',
    rel: '0',
  });
  if (origin && /^https?:\/\/[A-Za-z0-9.-]+(?::\d+)?$/.test(origin)) {
    params.set('origin', origin);
  }
  const url = `${PAUSE_TARGET_ORIGIN}/embed/${videoId}?${params.toString()}`;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'www.youtube-nocookie.com') return null;
    if (parsed.pathname !== `/embed/${videoId}`) return null;
    return url;
  } catch {
    return null;
  }
}

/** Thumbnails under the player: the preceding uploads, with a way back to the latest. */
export function precedingThumbnails(videos: readonly BayouVideo[], activeId: string): BayouVideo[] {
  const list = safePlaylist(videos);
  if (list.length < 2) return [];
  const latest = list[0];
  const preceding = list.slice(1, 1 + MAX_PRECEDING);
  if (!preceding.some((video) => video.id === activeId)) return preceding;
  const active = preceding.find((video) => video.id === activeId);
  const others = preceding.filter((video) => video.id !== activeId);
  return [latest, ...(active ? [active] : []), ...others].slice(0, MAX_PRECEDING);
}

export function buildPlayerView(videos: readonly BayouVideo[], state: PlayerState, origin?: string): PlayerView {
  const list = safePlaylist(videos);
  const active = list.find((video) => video.id === state.activeId) ?? list[0] ?? null;
  const thumbnails = precedingThumbnails(list, active?.id ?? '').map((video) => ({
    ...video,
    active: video.id === active?.id,
  }));
  return {
    active,
    thumbnails,
    embedUrl: state.playing && active ? embedUrl(active.id, origin) : null,
    caption: active?.description || DEFAULT_VIDEO_CAPTION,
    channelUrl: BAYOU_CHANNEL_URL,
  };
}

export function shouldPausePlayback(isIntersecting: boolean): boolean {
  return isIntersecting === false;
}

export function pauseCommand(): { message: string; targetOrigin: typeof PAUSE_TARGET_ORIGIN } {
  return {
    message: JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }),
    targetOrigin: PAUSE_TARGET_ORIGIN,
  };
}
