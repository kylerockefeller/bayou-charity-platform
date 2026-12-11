import assert from 'node:assert/strict';
import test from 'node:test';
import { pinPhotoPath } from './pin-photo.ts';

test('derives a storage path from a public pin photo URL', () => {
  const path = pinPhotoPath(
    'https://sycwrikoirwwqnqtznru.supabase.co/storage/v1/object/public/pin-photos/member/catch.jpg',
  );
  assert.equal(path, 'member/catch.jpg');
});

test('derives a storage path from a signed pin photo URL', () => {
  const path = pinPhotoPath(
    'https://sycwrikoirwwqnqtznru.supabase.co/storage/v1/object/sign/pin-photos/member/catch%20one.jpg?token=abc',
  );
  assert.equal(path, 'member/catch one.jpg');
});

test('keeps a stored path and rejects traversal', () => {
  assert.equal(pinPhotoPath('member/catch.jpg'), 'member/catch.jpg');
  assert.equal(pinPhotoPath('../pin-photos/catch.jpg'), null);
  assert.equal(pinPhotoPath(''), null);
});
