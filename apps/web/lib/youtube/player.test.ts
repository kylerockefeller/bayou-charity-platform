import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  BAYOU_CHANNEL_URL,
  CAPTION_PLACEHOLDER,
  PAUSE_TARGET_ORIGIN,
  buildPlayerView,
  embedUrl,
  pauseCommand,
  reducePlayer,
  safePlaylist,
  shouldPausePlayback,
  type BayouVideo,
  type PlayerState,
} from './feed.ts';

function video(id: string, title: string, thumbnailUrl?: string): BayouVideo {
  return {
    id,
    title,
    thumbnailUrl: thumbnailUrl ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    publishedAt: '2026-12-11T12:04:26+00:00',
  };
}

const VIDEOS = [
  video('aaa111bbb22', 'Latest catch'),
  video('ccc333ddd44', 'Second catch'),
  video('eee555fff66', 'Third catch'),
  video('ggg777hhh88', 'Fourth catch'),
];

const idle: PlayerState = { activeId: '', playing: false };

test('starts on the latest video with a facade and no embed', () => {
  const view = buildPlayerView(VIDEOS, idle);
  assert.equal(view.active?.id, 'aaa111bbb22');
  assert.equal(view.active?.title, 'Latest catch');
  assert.equal(view.embedUrl, null);
  assert.equal(view.caption, CAPTION_PLACEHOLDER);
  assert.equal(view.caption, 'TBD');
  assert.equal(view.channelUrl, BAYOU_CHANNEL_URL);
  assert.deepEqual(view.thumbnails.map((item) => item.id), ['ccc333ddd44', 'eee555fff66', 'ggg777hhh88']);
  assert.equal(view.thumbnails.some((item) => item.active), false);
});

test('swapping a preceding video updates the player in place and keeps the caption', () => {
  const ids = VIDEOS.map((item) => item.id);
  const swapped = reducePlayer(idle, { type: 'swap', id: 'ccc333ddd44', ids });
  const view = buildPlayerView(VIDEOS, swapped);
  assert.equal(swapped.playing, false);
  assert.equal(view.active?.title, 'Second catch');
  assert.equal(view.embedUrl, null);
  assert.equal(view.caption, 'TBD');
  assert.equal(view.thumbnails.find((item) => item.id === 'ccc333ddd44')?.active, true);
  assert.equal(view.thumbnails.some((item) => item.id === 'aaa111bbb22'), true);
});

test('play mounts a nocookie embed and a later swap keeps playback on the homepage', () => {
  const ids = VIDEOS.map((item) => item.id);
  const playing = reducePlayer(idle, { type: 'play' });
  const started = buildPlayerView(VIDEOS, playing, 'https://bayou-charity-web-staging.bayoucharity.workers.dev');
  assert.match(started.embedUrl ?? '', /^https:\/\/www\.youtube-nocookie\.com\/embed\/aaa111bbb22\?/);
  assert.match(started.embedUrl ?? '', /enablejsapi=1/);
  assert.equal(started.embedUrl?.includes('www.youtube.com'), false);
  assert.match(started.embedUrl ?? '', /origin=https%3A%2F%2Fbayou-charity-web-staging\.bayoucharity\.workers\.dev/);

  const next = reducePlayer({ ...playing, activeId: 'aaa111bbb22' }, { type: 'swap', id: 'eee555fff66', ids });
  const moved = buildPlayerView(VIDEOS, next);
  assert.equal(next.playing, true);
  assert.match(moved.embedUrl ?? '', /\/embed\/eee555fff66\?/);
  assert.equal(moved.caption, 'TBD');
});

test('ignores swaps to unknown or invalid ids', () => {
  const ids = ['aaa111bbb22'];
  assert.deepEqual(reducePlayer(idle, { type: 'swap', id: 'not-a-video', ids }), idle);
  assert.deepEqual(reducePlayer(idle, { type: 'swap', id: 'ccc333ddd44', ids }), idle);
  assert.equal(embedUrl('ccc333ddd44<script>'), null);
  assert.equal(embedUrl('short'), null);
});

test('pause command targets youtube-nocookie only when the player has left the viewport', () => {
  assert.equal(shouldPausePlayback(false), true);
  assert.equal(shouldPausePlayback(true), false);
  const command = pauseCommand();
  assert.equal(command.targetOrigin, PAUSE_TARGET_ORIGIN);
  assert.equal(command.targetOrigin, 'https://www.youtube-nocookie.com');
  assert.deepEqual(JSON.parse(command.message), { event: 'command', func: 'pauseVideo', args: '' });
});

test('drops videos whose ids or thumbnail hosts are not allowed and strips title markup', () => {
  const playlist = safePlaylist([
    video('aaa111bbb22', '  Kept &amp; plain <b>title</b>  '),
    video('bad', 'Nope'),
    video('ccc333ddd44', '<script>alert(1)</script>'),
    video('eee555fff66', 'Evil image', 'https://evil.example/hqdefault.jpg'),
    video('ggg777hhh88', '   '),
  ]);
  assert.deepEqual(
    playlist.map((item) => [item.id, item.title]),
    [
      ['aaa111bbb22', 'Kept & plain title'],
      ['ccc333ddd44', 'alert(1)'],
    ],
  );
  assert.equal(playlist.every((item) => !item.title.includes('<')), true);
});

test('an empty feed has no player and no embed', () => {
  const view = buildPlayerView([], idle);
  assert.equal(view.active, null);
  assert.deepEqual(view.thumbnails, []);
  assert.equal(view.embedUrl, null);
  assert.equal(view.caption, 'TBD');
});
