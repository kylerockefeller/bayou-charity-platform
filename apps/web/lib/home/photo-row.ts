// Homepage photo row. Newest first. Replace the files in public/home-photos
// and edit the entries below. Before committing a new photo, strip EXIF/GPS:
//
//   node apps/web/scripts/strip-image-metadata.mjs apps/web/public/home-photos
//   npm run strip-image-metadata --workspace=apps/web -- public/home-photos

export type HomePhoto = {
  src: string;
  alt: string;
  caption?: string;
  /** Calendar date YYYY-MM-DD. The row sorts newest first. */
  date: string;
};

const SRC = /^\/home-photos\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const HOME_PHOTOS: readonly HomePhoto[] = [
  {
    src: '/home-photos/placeholder-1.jpg',
    alt: 'Placeholder gradient from marsh green to amber, with a simple horizon line',
    caption: 'Placeholder photo',
    date: '2026-12-15',
  },
  {
    src: '/home-photos/placeholder-2.jpg',
    alt: 'Placeholder gradient from deep water blue to pale marsh green',
    caption: 'Placeholder photo',
    date: '2026-12-08',
  },
  {
    src: '/home-photos/placeholder-3.jpg',
    alt: 'Placeholder gradient from cypress brown to sand',
    caption: 'Placeholder photo',
    date: '2026-11-20',
  },
];

export function homePhotosNewestFirst(photos: readonly HomePhoto[] = HOME_PHOTOS): HomePhoto[] {
  return photos
    .filter((photo) => SRC.test(photo.src) && photo.alt.trim().length > 0 && DATE.test(photo.date))
    .map((photo) => ({
      src: photo.src,
      alt: photo.alt.trim(),
      caption: photo.caption?.trim() || undefined,
      date: photo.date,
    }))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
