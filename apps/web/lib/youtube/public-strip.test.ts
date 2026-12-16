import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { BAYOU_CHANNEL_ID } from './feed.ts';
import {
  EXCLUDED_PUBLIC_VIDEO_IDS,
  parsePublicStrip,
  sanitizePublicStrip,
} from './public-strip.mjs';

const DENIED = '6IcpNFHIC-s';
const FIRST = 'aaa111bbb22';
const SECOND = 'ccc333ddd44';
const THIRD = 'eee555fff66';
const FOURTH = 'ggg777hhh88';

function entry(id: string, title: string, kind: 'watch' | 'shorts' = 'watch', published = '2026-12-11T12:04:26+00:00') {
  const href = kind === 'shorts'
    ? `https://www.youtube.com/shorts/${id}`
    : `https://www.youtube.com/watch?v=${id}`;
  return `<entry>
  <yt:videoId>${id}</yt:videoId>
  <yt:channelId>${BAYOU_CHANNEL_ID}</yt:channelId>
  <title>${title}</title>
  <link rel="alternate" href="${href}"/>
  <published>${published}</published>
  <media:group>
    <media:thumbnail url="https://i3.ytimg.com/vi/${id}/hqdefault.jpg" width="480" height="360"/>
    <media:description>Captain Someone</media:description>
  </media:group>
</entry>`;
}

function feed(entries: string, channelId = BAYOU_CHANNEL_ID) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
  <link rel="alternate" href="https://www.youtube.com/channel/${channelId}"/>
  ${entries}
</feed>`;
}

test('denylist constant is the safety id', () => {
  assert.deepEqual([...EXCLUDED_PUBLIC_VIDEO_IDS], [DENIED]);
});

test('takes the three newest public videos and skips the denylist', () => {
  const xml = feed([
    entry(DENIED, 'Do not show', 'shorts', '2026-12-15T04:00:00+00:00'),
    entry(FIRST, 'Newest allowed', 'shorts', '2026-12-15T03:00:00+00:00'),
    entry(SECOND, 'Second', 'watch', '2026-12-15T02:00:00+00:00'),
    entry(THIRD, 'Third', 'shorts', '2026-12-14T02:00:00+00:00'),
    entry(FOURTH, 'Fourth stays off the strip', 'watch', '2026-12-01T02:00:00+00:00'),
  ].join(''));
  const videos = parsePublicStrip(xml);
  assert.ok(videos);
  assert.deepEqual(videos.map((video) => video.id), [FIRST, SECOND, THIRD]);
  assert.equal(videos.some((video) => video.id === DENIED), false);
  assert.equal(videos[0]?.kind, 'shorts');
  assert.equal(videos[0]?.url, `https://www.youtube.com/shorts/${FIRST}`);
  assert.equal(videos[1]?.kind, 'watch');
  assert.equal(videos[1]?.url, `https://www.youtube.com/watch?v=${SECOND}`);
  assert.equal(videos[0]?.thumbnailUrl, `https://i.ytimg.com/vi/${FIRST}/hqdefault.jpg`);
  assert.equal(videos[0]?.url.includes('si='), false);
  assert.equal(videos[1]?.url.includes('&'), false);
});

test('sorts newest first when the feed is not already ordered', () => {
  const xml = feed([
    entry(THIRD, 'Older', 'watch', '2026-12-01T00:00:00+00:00'),
    entry(FIRST, 'Newer', 'shorts', '2026-12-15T00:00:00+00:00'),
  ].join(''));
  const videos = parsePublicStrip(xml);
  assert.deepEqual(videos?.map((video) => video.id), [FIRST, THIRD]);
});

test('rejects a feed for another channel', () => {
  const other = `UC${'d'.repeat(22)}`;
  assert.equal(parsePublicStrip(feed(entry(FIRST, 'Video'), other)), null);
});

test('drops tracking parameters and uses only the plain title', () => {
  const xml = feed(`<entry>
  <yt:videoId>${FIRST}</yt:videoId>
  <yt:channelId>${BAYOU_CHANNEL_ID}</yt:channelId>
  <title>Fog &amp; &#39;Bayou&#39; &lt;script&gt;</title>
  <link rel="alternate" href="https://www.youtube.com/watch?v=${FIRST}&amp;si=track"/>
  <link rel="alternate" href="https://www.youtube.com/shorts/${FIRST}"/>
  <published>2026-12-15T03:43:31+00:00</published>
</entry>`);
  const videos = parsePublicStrip(xml);
  assert.equal(videos?.[0]?.title, "Fog & 'Bayou'");
  assert.equal(videos?.[0]?.title.includes('<'), false);
  assert.equal(videos?.[0]?.kind, 'shorts');
  assert.equal(videos?.[0]?.url, `https://www.youtube.com/shorts/${FIRST}`);
});

test('sanitize rebuilds links and drops the denylist', () => {
  const videos = sanitizePublicStrip({
    videos: [
      {
        id: DENIED,
        title: 'Hidden',
        publishedAt: '2026-12-15T04:00:00+00:00',
        kind: 'watch',
        thumbnailUrl: `https://i.ytimg.com/vi/${DENIED}/hqdefault.jpg`,
        url: `https://www.youtube.com/watch?v=${DENIED}&feature=share`,
      },
      {
        id: FIRST,
        title: 'Keep <b>this</b>',
        publishedAt: '2026-12-15T03:00:00+00:00',
        kind: 'watch',
        thumbnailUrl: 'https://evil.example/thumb.jpg',
        url: `https://www.youtube.com/watch?v=${FIRST}&si=track`,
      },
      {
        id: 'not-an-id',
        title: 'Bad',
        publishedAt: '2026-12-15T03:00:00+00:00',
        kind: 'watch',
        url: 'https://www.youtube.com/watch?v=not-an-id',
      },
    ],
  });
  assert.equal(videos.length, 1);
  assert.equal(videos[0]?.id, FIRST);
  assert.equal(videos[0]?.title, 'Keep this');
  assert.equal(videos[0]?.url, `https://www.youtube.com/watch?v=${FIRST}`);
  assert.equal(videos[0]?.thumbnailUrl, `https://i.ytimg.com/vi/${FIRST}/hqdefault.jpg`);
});

test('committed snapshot stays inside the denylist and link rules', async () => {
  const raw = JSON.parse(await readFile(new URL('./recent-public.json', import.meta.url), 'utf8'));
  const videos = sanitizePublicStrip(raw);
  assert.equal(videos.length, 3);
  assert.equal(JSON.stringify(raw).includes(DENIED), false);
  const published = videos.map((video) => video.publishedAt);
  assert.deepEqual([...published].sort().reverse(), published);
  for (const video of videos) {
    assert.equal(video.thumbnailUrl, `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`);
    assert.equal(video.url.includes('si='), false);
    assert.equal(video.url.includes('feature='), false);
    if (video.kind === 'shorts') assert.equal(video.url, `https://www.youtube.com/shorts/${video.id}`);
    if (video.kind === 'watch') assert.equal(video.url, `https://www.youtube.com/watch?v=${video.id}`);
  }
});
