import { safePlaylist, type BayouVideo } from './feed.ts';

/** Homepage featured player. Fixed until this constant changes. Not the newest upload. */
export const FEATURED_VIDEO_ID = 'RS6P628I1zU';

const FEATURED_VIDEO_SOURCE: BayouVideo = {
  id: FEATURED_VIDEO_ID,
  title: 'Fishing in a Cloud',
  description: '',
  thumbnailUrl: `https://i.ytimg.com/vi/${FEATURED_VIDEO_ID}/hqdefault.jpg`,
  publishedAt: '2026-12-11T12:04:26+00:00',
};

/**
 * One validated video for the featured player.
 * A description is copied only when this id is already in the loaded playlist.
 * The title, id, and thumbnail stay on the constant. Other uploads are not included,
 * so the player cannot swap away from this video.
 */
export function featuredPlaylist(loaded?: readonly BayouVideo[] | null): BayouVideo[] {
  const known = safePlaylist(loaded ?? []).find((video) => video.id === FEATURED_VIDEO_ID);
  return safePlaylist([
    {
      ...FEATURED_VIDEO_SOURCE,
      description: known?.description ?? '',
    },
  ]);
}
