// Refresh the homepage YouTube strip from the public Atom feed.
// Runs from apps/web `npm run build` (OpenNext's staging deploy calls that).
// A failed fetch leaves the committed snapshot in place and exits 0 so the build continues.
//
//   node apps/web/scripts/fetch-youtube-strip.mjs
//   npm run fetch-youtube-strip --workspace=apps/web

import { readFile, writeFile } from 'node:fs/promises';
import { parsePublicStrip } from '../lib/youtube/public-strip.mjs';

const CHANNEL_ID = 'UCGqTLBiSs3fUwi6x_d4gzCw';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const SNAPSHOT = new URL('../lib/youtube/recent-public.json', import.meta.url);
const MAX_FEED_XML = 500_000;

async function readSnapshot() {
  try {
    return JSON.parse(await readFile(SNAPSHOT, 'utf8'));
  } catch {
    return null;
  }
}

function sameVideos(left, right) {
  return JSON.stringify(left ?? null) === JSON.stringify(right ?? null);
}

async function main() {
  try {
    const response = await fetch(FEED_URL, {
      headers: {
        Accept: 'application/atom+xml, application/xml, text/xml',
        'User-Agent': 'Mozilla/5.0 (compatible; BayouCharityHomepage/1.0; +https://bayoucharity.org)',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`YouTube feed status ${response.status}`);
    const xml = await response.text();
    if (xml.length > MAX_FEED_XML) throw new Error('YouTube feed was too large');
    const videos = parsePublicStrip(xml);
    if (!videos || videos.length === 0) throw new Error('YouTube feed had no usable public videos');
    const current = await readSnapshot();
    if (current && sameVideos(current.videos, videos)) {
      console.log(`YouTube strip unchanged (${videos.length} videos); keeping snapshot.`);
      return;
    }
    const body = `${JSON.stringify({ source: FEED_URL, fetchedAt: new Date().toISOString(), videos }, null, 2)}\n`;
    await writeFile(SNAPSHOT, body);
    console.log(`YouTube strip snapshot updated (${videos.length} videos).`);
  } catch (error) {
    console.warn(
      'YouTube strip fetch failed; committed snapshot will be used.',
      error instanceof Error ? error.message : error,
    );
  }
}

await main();
