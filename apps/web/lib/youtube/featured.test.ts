import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_VIDEO_CAPTION,
  buildPlayerView,
  reducePlayer,
  safePlaylist,
  type BayouVideo,
} from './feed.ts';
import { FEATURED_VIDEO_ID, featuredPlaylist } from './featured.ts';

function video(id: string, title: string, description = ''): BayouVideo {
  return {
    id,
    title,
    description,
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    publishedAt: '2026-12-15T03:43:31+00:00',
  };
}

test('pinned featured video passes validation and is not the newest upload', () => {
  const newest = [
    video('_QA1_Wf0s0w', 'Two Great Helpers', 'A newer short.'),
    video('_uUBC53dSnc', 'It Doesn\'t Rain at My Camp'),
    video('lidqlGea_1w', 'Foggy Dawn on the Water'),
    video('x1447DqWHgE', 'That\'s not rain'),
  ];
  const playlist = featuredPlaylist(newest);
  assert.equal(playlist.length, 1);
  assert.equal(playlist[0]?.id, 'RS6P628I1zU');
  assert.equal(playlist[0]?.id, FEATURED_VIDEO_ID);
  assert.equal(playlist[0]?.title, 'Fishing in a Cloud');
  assert.equal(playlist[0]?.thumbnailUrl, 'https://i.ytimg.com/vi/RS6P628I1zU/hqdefault.jpg');
  assert.equal(playlist[0]?.description, '');
  assert.deepEqual(safePlaylist(playlist), playlist);

  const view = buildPlayerView(playlist, { activeId: '', playing: false });
  assert.equal(view.active?.id, FEATURED_VIDEO_ID);
  assert.equal(view.caption, DEFAULT_VIDEO_CAPTION);
  assert.equal(view.caption, 'Watch on our YouTube channel.');
  assert.equal(view.embedUrl, null);
  assert.deepEqual(view.thumbnails, []);
});

test('uses a description only when the loaded playlist already has this video', () => {
  const loaded = [
    video(FEATURED_VIDEO_ID, 'Fishing in a Cloud | Bayou Charity', 'Fog on the water this morning.'),
    video('_QA1_Wf0s0w', 'Two Great Helpers', 'Ignore this description.'),
  ];
  const playlist = featuredPlaylist(loaded);
  assert.equal(playlist[0]?.title, 'Fishing in a Cloud');
  assert.equal(playlist[0]?.description, 'Fog on the water this morning.');
  const view = buildPlayerView(playlist, { activeId: '', playing: false });
  assert.equal(view.caption, 'Fog on the water this morning.');
  assert.equal(view.active?.id, FEATURED_VIDEO_ID);
});

test('play stays on youtube-nocookie and a swap cannot leave the pinned video', () => {
  const playlist = featuredPlaylist(null);
  const ids = playlist.map((video) => video.id);
  const playing = reducePlayer({ activeId: '', playing: false }, { type: 'play' });
  const started = buildPlayerView(playlist, playing, 'https://bayoucharity.org');
  assert.match(started.embedUrl ?? '', /^https:\/\/www\.youtube-nocookie\.com\/embed\/RS6P628I1zU\?/);
  assert.equal(started.embedUrl?.includes('www.youtube.com/'), false);

  const swapped = reducePlayer(
    { activeId: FEATURED_VIDEO_ID, playing: true },
    { type: 'swap', id: '_QA1_Wf0s0w', ids },
  );
  const view = buildPlayerView(playlist, swapped);
  assert.equal(view.active?.id, FEATURED_VIDEO_ID);
  assert.match(view.embedUrl ?? '', /\/embed\/RS6P628I1zU\?/);
});
