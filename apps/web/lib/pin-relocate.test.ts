import assert from 'node:assert/strict';
import test from 'node:test';
import { copyBytesMatch, isRelocatedPinPath, orphanIsDeletable, relocateShouldSweep } from './pin-relocate.ts';

const OWNER = '1c57fa5b-4115-45e8-b608-aeb28d681026';
const FILE = '110ca574-069d-451c-88df-5a819ce359f9';

test('a relocated path is skipped and an older path is not', () => {
  assert.equal(isRelocatedPinPath(`${OWNER}/r/${FILE}.jpg`), true);
  assert.equal(isRelocatedPinPath(`${OWNER}/${FILE}.jpg`), false);
  assert.equal(isRelocatedPinPath(`${OWNER}/r/${FILE}.jpg.exe`), false);
});

test('a young orphan is kept and an old one can be deleted', () => {
  const now = Date.parse('2026-12-05T23:00:00Z');
  assert.equal(orphanIsDeletable('2026-12-05T22:30:00Z', now), false);
  assert.equal(orphanIsDeletable('2026-12-05T21:00:00Z', now), true);
  assert.equal(orphanIsDeletable(null, now), false);
});

test('the orphan sweep stays off unless the body asks for it', () => {
  assert.equal(relocateShouldSweep(null), false);
  assert.equal(relocateShouldSweep({}), false);
  assert.equal(relocateShouldSweep({ sweep: false }), false);
  assert.equal(relocateShouldSweep({ sweep: 'true' }), false);
  assert.equal(relocateShouldSweep({ sweep: true }), true);
});

test('a hash mismatch aborts the copy', async () => {
  const source = new Uint8Array([0xff, 0xd8, 0x01, 0x02]);
  const copy = new Uint8Array([0xff, 0xd8, 0x01, 0x03]);
  assert.equal(await copyBytesMatch(source, source), true);
  assert.equal(await copyBytesMatch(source, copy), false);
});
