import assert from 'node:assert/strict';
import test from 'node:test';
import { autoFitCrop, containZoomFor, cropCallerStatus, cropConstraintMessage, displayCrop, isMissingCropColumn, jpegSize } from './pin-crop.ts';

test('a tall portrait is shown whole, with nothing clipped', () => {
  const frame = { width: 800, height: 600 };
  const image = { width: 739, height: 1600 };
  const crop = autoFitCrop(frame, image);
  assert.ok(Math.abs(crop.zoom - containZoomFor(frame, image)) < 0.001);
  assert.ok(crop.zoom < 0.4);
  assert.equal(crop.x, 50);
  assert.equal(crop.y, 50);
});

test('a nearly matching photo is still contained, not covered', () => {
  const frame = { width: 800, height: 600 };
  const image = { width: 1600, height: 1180 };
  const crop = autoFitCrop(frame, image);
  assert.ok(Math.abs(crop.zoom - containZoomFor(frame, image)) < 0.001);
  assert.ok(crop.zoom < 1);
});

test('a saved manual crop wins over auto-fit', () => {
  const saved = { photo_crop_x: 10, photo_crop_y: 80, photo_crop_zoom: 1.4 };
  const crop = displayCrop(saved, { width: 800, height: 400 }, { width: 3000, height: 4000 });
  assert.equal(crop.x, 10);
  assert.equal(crop.y, 80);
  assert.equal(crop.zoom, 1.4);
});

test('no saved crop uses the whole-photo fit', () => {
  const frame = { width: 800, height: 400 };
  const image = { width: 3000, height: 4000 };
  const crop = displayCrop(
    { photo_crop_x: null, photo_crop_y: null, photo_crop_zoom: null },
    frame,
    image,
  );
  assert.ok(Math.abs(crop.zoom - containZoomFor(frame, image)) < 0.001);
});

test('a constraint failure is not reported as a missing column', () => {
  assert.equal(isMissingCropColumn({ code: '42703', message: 'column photo_crop_zoom does not exist' }), true);
  assert.equal(isMissingCropColumn({ code: 'PGRST204', message: 'photo_crop_zoom' }), true);
  assert.equal(isMissingCropColumn({ code: '23514', message: 'pins_photo_crop_zoom_min' }), false);
  assert.equal(cropConstraintMessage({ code: '23514', message: 'pins_photo_crop_zoom_min' }), 'Zoom must be greater than 0 and no more than 4.');
  assert.equal(cropConstraintMessage({ code: '42703' }), null);
});

test('only an admin may save a crop', () => {
  assert.equal(cropCallerStatus(false, null), 401);
  assert.equal(cropCallerStatus(true, 'member'), 403);
  assert.equal(cropCallerStatus(true, 'guide'), 403);
  assert.equal(cropCallerStatus(true, 'pending'), 403);
  assert.equal(cropCallerStatus(true, 'admin'), null);
});

test('jpeg size comes from the start-of-frame marker', () => {
  const bytes = new Uint8Array([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x11, 0x08, 0x0f, 0xa0, 0x04, 0xb0,
    0xff, 0xda, 0x00, 0x02,
  ]);
  assert.deepEqual(jpegSize(bytes), { width: 1200, height: 4000 });
});
