import assert from 'node:assert/strict';
import test from 'node:test';
import { autoFitCrop, displayCrop, focalPointFromLuma, jpegSize } from './pin-crop.ts';

test('a tall portrait in a wide frame stays under cover and keeps the top', () => {
  const frame = { width: 800, height: 400 };
  const image = { width: 3000, height: 4000 };
  const crop = autoFitCrop(frame, image);
  assert.ok(crop.zoom <= 1);
  assert.ok(crop.zoom < 0.6);
  assert.ok(crop.y <= 12);
});

test('a photo close to the frame uses cover and does not zoom past it', () => {
  const crop = autoFitCrop({ width: 800, height: 600 }, { width: 1600, height: 1200 });
  assert.equal(crop.zoom, 1);
  assert.ok(crop.zoom <= 1);
});

test('a saved manual crop wins over auto-fit', () => {
  const saved = { photo_crop_x: 10, photo_crop_y: 80, photo_crop_zoom: 1.4 };
  const crop = displayCrop(saved, { width: 800, height: 400 }, { width: 3000, height: 4000 });
  assert.equal(crop.x, 10);
  assert.equal(crop.y, 80);
  assert.equal(crop.zoom, 1.4);
});

test('no saved crop uses auto-fit', () => {
  const crop = displayCrop(
    { photo_crop_x: null, photo_crop_y: null, photo_crop_zoom: null },
    { width: 800, height: 400 },
    { width: 3000, height: 4000 },
  );
  assert.ok(crop.zoom < 1);
  assert.ok(crop.y <= 12);
});

test('contrast near the top pulls the focal point upward', () => {
  const width = 8;
  const height = 8;
  const luma = new Array(width * height).fill(10);
  luma[1 * width + 4] = 250;
  luma[1 * width + 5] = 250;
  const point = focalPointFromLuma(luma, width, height);
  assert.ok(point.y < 40);
  assert.ok(point.x > 40 && point.x < 80);
});

test('jpeg size comes from the start-of-frame marker', () => {
  const bytes = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x0f, 0xa0, 0x04, 0xb0,
    0xff, 0xda, 0x00, 0x02,
  ]);
  assert.deepEqual(jpegSize(bytes), { width: 1200, height: 4000 });
});
