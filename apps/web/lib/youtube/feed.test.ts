import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BAYOU_CHANNEL_ID,
  BAYOU_CHANNEL_URL,
  channelIdFromHandlePage,
  collectUploads,
  isAllowedChannelUrl,
  isAllowedThumbnailUrl,
  isYouTubeVideoId,
  parseUploadsFeed,
  plainText,
  thumbnailUrlFor,
} from './feed.ts';

const LATEST = 'aaa111bbb22';
const SECOND = 'ccc333ddd44';
const THIRD = 'eee555fff66';
const FOURTH = 'ggg777hhh88';

function handlePage(canonical = `https://www.youtube.com/channel/${BAYOU_CHANNEL_ID}`): string {
  return `<!doctype html><html><head>
<link rel="canonical" href="https://evil.example/channel/${BAYOU_CHANNEL_ID}">
<link rel="canonical" href="${canonical}">
</head><body><a href="https://www.youtube.com/@bayoucharity">Bayou Charity</a></body></html>`;
}

function entry(id: string, title: string, extras = ''): string {
  return `<entry>
  <yt:videoId>${id}</yt:videoId>
  <yt:channelId>${BAYOU_CHANNEL_ID}</yt:channelId>
  <title>${title}</title>
  <link rel="alternate" href="https://www.youtube.com/watch?v=${id}"/>
  <published>2026-12-11T12:04:26+00:00</published>
  <media:group>
    <media:title>${title}</media:title>
    <media:thumbnail url="https://i3.ytimg.com/vi/${id}/hqdefault.jpg" width="480" height="360"/>
  </media:group>
  ${extras}
</entry>`;
}

function feed(entries: string, channelId = BAYOU_CHANNEL_ID): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns="http://www.w3.org/2005/Atom">
  <link rel="self" href="http://www.youtube.com/feeds/videos.xml?channel_id=${channelId}"/>
  <yt:channelId>${channelId.slice(2)}</yt:channelId>
  <link rel="alternate" href="https://www.youtube.com/channel/${channelId}"/>
  <author><uri>https://www.youtube.com/channel/${channelId}</uri></author>
  ${entries}
</feed>`;
}

test('verifies the @bayoucharity canonical channel id', () => {
  assert.equal(channelIdFromHandlePage(handlePage()), BAYOU_CHANNEL_ID);
});

test('rejects a handle page that does not name @bayoucharity', () => {
  const html = handlePage().replaceAll('@bayoucharity', '@someoneelse');
  assert.equal(channelIdFromHandlePage(html), null);
});

test('rejects a lookalike handle', () => {
  const html = handlePage().replace('@bayoucharity', '@bayoucharityevil');
  assert.equal(channelIdFromHandlePage(html), null);
});

test('rejects a canonical channel that is not @bayoucharity', () => {
  const other = `UC${'a'.repeat(22)}`;
  assert.equal(channelIdFromHandlePage(handlePage(`https://www.youtube.com/channel/${other}`)), null);
});

test('rejects a canonical host that only looks like YouTube', () => {
  assert.equal(
    channelIdFromHandlePage(handlePage(`https://www.youtube.com.evil/channel/${BAYOU_CHANNEL_ID}`)),
    null,
  );
  assert.equal(
    channelIdFromHandlePage(handlePage(`javascript:alert(1)//${BAYOU_CHANNEL_ID}`)),
    null,
  );
});

test('parses titles as plain text and builds i.ytimg.com thumbnails', () => {
  const xml = feed([
    entry(LATEST, 'Fishing &amp; Bayou &#39;Charity&#39; &lt;script&gt;alert(1)&lt;/script&gt;'),
    entry(SECOND, 'Second video'),
    entry(THIRD, 'Third <b>video</b>'),
  ].join(''));
  const videos = parseUploadsFeed(xml, BAYOU_CHANNEL_ID);
  assert.ok(videos);
  assert.equal(videos[0]?.title, "Fishing & Bayou 'Charity' alert(1)");
  assert.equal(videos[0]?.title.includes('<'), false);
  assert.equal(videos[2]?.title, 'Third video');
  assert.equal(videos[0]?.thumbnailUrl, `https://i.ytimg.com/vi/${LATEST}/hqdefault.jpg`);
  assert.equal(videos[0]?.thumbnailUrl.includes('i3.ytimg.com'), false);
});

test('skips bad ids, mismatched watches, and other channels', () => {
  const other = `UC${'b'.repeat(22)}`;
  const xml = feed([
    entry('short', 'Too short'),
    entry(LATEST, 'Good video'),
    `<entry>
      <yt:videoId>${SECOND}</yt:videoId>
      <yt:channelId>${BAYOU_CHANNEL_ID}</yt:channelId>
      <title>Mismatch</title>
      <link rel="alternate" href="https://www.youtube.com/watch?v=${THIRD}"/>
    </entry>`,
    `<entry>
      <yt:videoId>${THIRD}</yt:videoId>
      <yt:channelId>${other}</yt:channelId>
      <title>Other channel</title>
      <link rel="alternate" href="https://www.youtube.com/watch?v=${THIRD}"/>
    </entry>`,
    entry(FOURTH, 'Fourth video'),
    entry(LATEST, 'Duplicate'),
  ].join(''));
  const videos = parseUploadsFeed(xml, BAYOU_CHANNEL_ID);
  assert.deepEqual(videos?.map((video) => video.id), [LATEST, FOURTH]);
});

test('rejects a feed whose channel link is not @bayoucharity', () => {
  const other = `UC${'c'.repeat(22)}`;
  assert.equal(parseUploadsFeed(feed(entry(LATEST, 'Video'), other), BAYOU_CHANNEL_ID), null);
  assert.equal(parseUploadsFeed(feed(entry(LATEST, 'Video')), other), null);
});

test('collects uploads only when the handle page and feed agree', () => {
  const xml = feed(entry(LATEST, 'On the water'));
  const videos = collectUploads(handlePage(), xml);
  assert.equal(videos?.length, 1);
  assert.equal(videos?.[0]?.id, LATEST);
  assert.equal(collectUploads(handlePage().replaceAll('@bayoucharity', '@nope'), xml), null);
});

test('plain text drops markup and control characters', () => {
  assert.equal(plainText('  Hello&#10;<img src=x onerror=alert(1)>world  '), 'Helloworld');
  assert.equal(plainText('&amp;amp;'), '&amp;');
  assert.equal(isYouTubeVideoId(LATEST), true);
  assert.equal(isYouTubeVideoId(`${LATEST}<`), false);
  assert.equal(isYouTubeVideoId('../etc/pass'), false);
});

test('thumbnail and channel URLs stay on the allowed hosts', () => {
  const thumb = thumbnailUrlFor(LATEST);
  assert.equal(thumb, `https://i.ytimg.com/vi/${LATEST}/hqdefault.jpg`);
  assert.equal(isAllowedThumbnailUrl(thumb!, LATEST), true);
  assert.equal(isAllowedThumbnailUrl(`https://i3.ytimg.com/vi/${LATEST}/hqdefault.jpg`, LATEST), false);
  assert.equal(isAllowedThumbnailUrl(`http://i.ytimg.com/vi/${LATEST}/hqdefault.jpg`, LATEST), false);
  assert.equal(isAllowedThumbnailUrl(`https://i.ytimg.com.evil/vi/${LATEST}/hqdefault.jpg`, LATEST), false);
  assert.equal(isAllowedThumbnailUrl(`https://evil.example/vi/${LATEST}/hqdefault.jpg`, LATEST), false);
  assert.equal(isAllowedThumbnailUrl(`https://i.ytimg.com/vi/${SECOND}/hqdefault.jpg`, LATEST), false);
  assert.equal(thumbnailUrlFor('bad id'), null);

  assert.equal(isAllowedChannelUrl(BAYOU_CHANNEL_URL), true);
  assert.equal(isAllowedChannelUrl(`https://www.youtube.com/channel/${BAYOU_CHANNEL_ID}`), true);
  assert.equal(isAllowedChannelUrl('https://youtube.com/@bayoucharity'), false);
  assert.equal(isAllowedChannelUrl('https://www.youtube.com/@bayoucharityevil'), false);
  assert.equal(isAllowedChannelUrl('https://www.youtube.com.evil/@bayoucharity'), false);
  assert.equal(isAllowedChannelUrl('javascript:alert(1)'), false);
});
