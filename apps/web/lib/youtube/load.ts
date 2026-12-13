import { BAYOU_CHANNEL_ID, channelIdFromHandlePage, collectUploads, type BayouVideo } from './feed';

const HANDLE_PAGE = 'https://www.youtube.com/@bayoucharity';
const USER_AGENT = 'Mozilla/5.0 (compatible; BayouCharityHomepage/1.0; +https://bayoucharity.org)';

// The handle's channel id is stable. Uploads change, so the Atom feed
// refreshes sooner than the handle page. Next's data cache stores both
// server-side; the browser never calls YouTube for the feed.
const HANDLE_REVALIDATE_SECONDS = 60 * 60 * 24;
const FEED_REVALIDATE_SECONDS = 60 * 30;
const MAX_HANDLE_HTML = 2_000_000;
const MAX_FEED_XML = 500_000;

function feedUrl(channelId: string): string {
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`;
}

async function fetchText(url: string, accept: string, revalidate: number, maxLength: number): Promise<string> {
  const response = await fetch(url, {
    headers: {
      Accept: accept,
      'Accept-Language': 'en-US,en;q=0.9',
      'User-Agent': USER_AGENT,
    },
    next: { revalidate },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`YouTube request failed (${response.status})`);
  }
  const text = await response.text();
  if (text.length > maxLength) {
    throw new Error('YouTube response was too large');
  }
  return text;
}

/** Latest public uploads, or null when the handle check or feed is unavailable. */
export async function loadBayouUploads(): Promise<BayouVideo[] | null> {
  try {
    const html = await fetchText(
      HANDLE_PAGE,
      'text/html',
      HANDLE_REVALIDATE_SECONDS,
      MAX_HANDLE_HTML,
    );
    const channelId = channelIdFromHandlePage(html);
    if (channelId !== BAYOU_CHANNEL_ID) return null;
    const xml = await fetchText(
      feedUrl(channelId),
      'application/atom+xml, application/xml, text/xml',
      FEED_REVALIDATE_SECONDS,
      MAX_FEED_XML,
    );
    return collectUploads(html, xml);
  } catch (error) {
    console.error(
      'Latest from the bayou feed unavailable:',
      error instanceof Error ? error.message : 'unknown error',
    );
    return null;
  }
}
