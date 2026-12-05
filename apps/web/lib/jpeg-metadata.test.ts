import assert from 'node:assert/strict';
import test from 'node:test';
import { isRealDate, stripJpegApp1 } from './jpeg-metadata.ts';

test('rejects a calendar date that does not exist', () => {
  assert.equal(isRealDate('2026-02-31'), false);
  assert.equal(isRealDate('2026-02-29'), false);
  assert.equal(isRealDate('2024-02-29'), true);
  assert.equal(isRealDate('2026-12-05'), true);
});

test('strips an APP1 EXIF segment and leaves the image data', () => {
  const exif = new TextEncoder().encode('Exif\0\0GPSLatitude');
  const payload = new Uint8Array(2 + exif.length);
  payload[0] = (payload.length >> 8) & 0xff;
  payload[1] = payload.length & 0xff;
  payload.set(exif, 2);
  const jpeg = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xe1, ...payload,
    0xff, 0xda, 0x00, 0x02, 0x01, 0x02, 0x03,
  ]);
  const stripped = stripJpegApp1(jpeg);
  const text = new TextDecoder().decode(stripped);
  assert.equal(text.includes('Exif'), false);
  assert.equal(text.includes('GPS'), false);
  assert.equal(stripped[0], 0xff);
  assert.equal(stripped[1], 0xd8);
  assert.equal(stripped[2], 0xff);
  assert.equal(stripped[3], 0xda);
});
