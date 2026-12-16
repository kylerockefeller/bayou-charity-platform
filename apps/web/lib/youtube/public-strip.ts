import snapshot from './recent-public.json';
import { sanitizePublicStrip } from './public-strip.mjs';

export type PublicStripVideo = {
  id: string;
  title: string;
  publishedAt: string;
  kind: 'watch' | 'shorts';
  thumbnailUrl: string;
  url: string;
};

/** Committed snapshot, re-checked at module load. The build script refreshes the JSON first. */
export const PUBLIC_STRIP: PublicStripVideo[] = sanitizePublicStrip(snapshot) as PublicStripVideo[];
