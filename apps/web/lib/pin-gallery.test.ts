import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptedPublicImage, publicGalleryAttachment, publicGalleryObjectUrl } from './pin-gallery.ts';

const MEMBER = '22222222-2222-4222-8222-222222222222';

test('an approved public gallery photo can be attached', () => {
  assert.deepEqual(publicGalleryAttachment({
    status: 'approved',
    storage_path: 'member/catch.jpg',
    member_id: MEMBER,
  }), { storagePath: 'member/catch.jpg', memberId: MEMBER });
});

test('a public photo with no member still attaches, without a forged credit id', () => {
  assert.deepEqual(publicGalleryAttachment({
    status: 'approved',
    storage_path: 'member/catch.jpg',
    member_id: null,
  }), { storagePath: 'member/catch.jpg', memberId: null });
});

test('pending, rejected, and unsafe paths are not public gallery photos', () => {
  assert.equal(publicGalleryAttachment({ status: 'pending', storage_path: 'member/catch.jpg', member_id: MEMBER }), null);
  assert.equal(publicGalleryAttachment({ status: 'rejected', storage_path: 'member/catch.jpg', member_id: MEMBER }), null);
  assert.equal(publicGalleryAttachment({ status: 'approved', storage_path: '../secrets.jpg', member_id: MEMBER }), null);
  assert.equal(publicGalleryAttachment({ status: 'approved', storage_path: 'https://evil.example/a.jpg', member_id: MEMBER }), null);
  assert.equal(publicGalleryAttachment({ status: 'approved', storage_path: 'member/catch.jpg', member_id: 'not-a-member' }), null);
  assert.equal(publicGalleryAttachment(null), null);
});

test('the copy URL stays on the public gallery bucket', () => {
  assert.equal(
    publicGalleryObjectUrl('https://example.supabase.co', 'member/catch.jpg'),
    'https://example.supabase.co/storage/v1/object/public/gallery-public/member/catch.jpg',
  );
  assert.equal(publicGalleryObjectUrl('http://example.supabase.co', 'member/catch.jpg'), null);
  assert.equal(publicGalleryObjectUrl('https://example.supabase.co', '../pending/catch.jpg'), null);
});

test('only a modest image response from the public bucket is copied', () => {
  assert.equal(acceptedPublicImage({ status: 200, contentType: 'image/jpeg', byteLength: 1200 }), true);
  assert.equal(acceptedPublicImage({ status: 302, contentType: 'image/jpeg', byteLength: 1200 }), false);
  assert.equal(acceptedPublicImage({ status: 200, contentType: 'application/json', byteLength: 1200 }), false);
  assert.equal(acceptedPublicImage({ status: 200, contentType: 'image/jpeg', byteLength: 0 }), false);
  assert.equal(acceptedPublicImage({ status: 200, contentType: 'image/png', byteLength: 9_000_000 }), false);
});
