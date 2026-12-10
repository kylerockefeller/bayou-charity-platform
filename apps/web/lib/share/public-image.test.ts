import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isAllowedPublicGalleryUrl,
  planShareImage,
  publicGalleryObjectUrl,
} from './public-image.ts';

const base = 'https://sycwrikoirwwqnqtznru.supabase.co';
const approvedPath = 'staging-test/exif-source.jpg';

test('an approved gallery path is the public object URL', () => {
  const url = publicGalleryObjectUrl(base, approvedPath);
  assert.equal(
    url,
    `${base}/storage/v1/object/public/gallery-public/staging-test/exif-source.jpg`,
  );
  assert.equal(isAllowedPublicGalleryUrl(base, url ?? ''), true);
});

test('a host that only matches the project URL as a prefix is rejected', () => {
  const attack = `${base}.evil.example/storage/v1/object/public/gallery-public/${approvedPath}`;
  assert.equal(attack.startsWith(base), true);
  assert.equal(isAllowedPublicGalleryUrl(base, attack), false);
  assert.equal(publicGalleryObjectUrl(base, approvedPath)?.startsWith(`${base}.evil.`), false);
});

test('private buckets, profile pictures, and signed URLs are rejected', () => {
  const rejected = [
    `${base}/storage/v1/object/pin-photos/member/catch.jpg`,
    `${base}/storage/v1/object/public/pin-photos/member/catch.jpg`,
    `${base}/storage/v1/object/public/gallery-pending/member/wait.jpg`,
    `${base}/storage/v1/object/public/avatars/member/avatar.jpg`,
    `${base}/storage/v1/object/gallery-public/${approvedPath}`,
    `${base}/storage/v1/object/public/gallery-public/${approvedPath}?token=secret`,
    'https://example.com/photo.jpg',
    `http://sycwrikoirwwqnqtznru.supabase.co/storage/v1/object/public/gallery-public/${approvedPath}`,
  ];
  for (const url of rejected) {
    assert.equal(isAllowedPublicGalleryUrl(base, url), false, url);
  }
});

test('storage paths cannot leave the public gallery bucket', () => {
  assert.equal(publicGalleryObjectUrl(base, '../pin-photos/catch.jpg'), null);
  assert.equal(publicGalleryObjectUrl(base, '/pin-photos/catch.jpg'), null);
  assert.equal(publicGalleryObjectUrl(base, 'https://example.com/a.jpg'), null);
  assert.equal(publicGalleryObjectUrl(base, 'member/../../gallery-pending/secret.jpg'), null);
  assert.equal(publicGalleryObjectUrl(base, ''), null);
});

test('avatar shares and private pins use the default image', () => {
  assert.deepEqual(
    planShareImage({
      kind: 'avatar',
      supabaseUrl: base,
      galleryStatus: 'approved',
      galleryPath: approvedPath,
    }),
    { source: 'default' },
  );
  assert.deepEqual(
    planShareImage({ kind: 'pin', supabaseUrl: base }),
    { source: 'default' },
  );
  assert.deepEqual(
    planShareImage({
      kind: 'gallery',
      supabaseUrl: base,
      galleryStatus: 'pending',
      galleryPath: 'member/staging-test-pending.jpg',
    }),
    { source: 'default' },
  );
});

test('a pin or gallery share can use an approved public gallery photo', () => {
  const expected = {
    source: 'public',
    url: `${base}/storage/v1/object/public/gallery-public/${approvedPath}`,
  };
  assert.deepEqual(
    planShareImage({
      kind: 'gallery',
      supabaseUrl: base,
      galleryStatus: 'approved',
      galleryPath: approvedPath,
    }),
    expected,
  );
  assert.deepEqual(
    planShareImage({
      kind: 'pin',
      supabaseUrl: base,
      galleryStatus: 'approved',
      galleryPath: approvedPath,
    }),
    expected,
  );
  assert.equal(expected.url.includes('pin-photos'), false);
  assert.equal(expected.url.includes('/object/public/gallery-public/'), true);
});
