import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOME_PHOTOS, homePhotosNewestFirst, type HomePhoto } from './photo-row.ts';

test('placeholder photos are newest first and locally addressed', () => {
  const photos = homePhotosNewestFirst();
  assert.equal(photos.length, 3);
  assert.deepEqual(photos.map((photo) => photo.src), [
    '/home-photos/placeholder-1.jpg',
    '/home-photos/placeholder-2.jpg',
    '/home-photos/placeholder-3.jpg',
  ]);
  assert.deepEqual(photos.map((photo) => photo.date), ['2026-12-15', '2026-12-08', '2026-11-20']);
  for (const photo of photos) {
    assert.equal(photo.alt.length > 0, true);
    assert.equal(photo.src.startsWith('/home-photos/placeholder-'), true);
  }
  assert.equal(HOME_PHOTOS.length, 3);
});

test('drops remote urls and sorts newest first', () => {
  const photos: HomePhoto[] = [
    { src: '/home-photos/older.jpg', alt: 'Older marsh', date: '2026-01-02' },
    { src: 'https://example.com/secret.jpg', alt: 'Remote', date: '2026-12-01' },
    { src: '/home-photos/newer.jpg', alt: 'Newer water', caption: '  Camp landing  ', date: '2026-06-01' },
  ];
  const sorted = homePhotosNewestFirst(photos);
  assert.deepEqual(sorted.map((photo) => photo.src), [
    '/home-photos/newer.jpg',
    '/home-photos/older.jpg',
  ]);
  assert.equal(sorted[0]?.caption, 'Camp landing');
});
