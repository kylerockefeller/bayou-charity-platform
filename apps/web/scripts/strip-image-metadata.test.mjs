import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { stripImageMetadata } from './strip-image-metadata.mjs';

const GPS_IFD_POINTER = Buffer.from([0x25, 0x88, 0x04, 0x00]);

test('strip-image-metadata removes EXIF GPS before a file is kept', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'bayou-photo-'));
  const file = path.join(dir, 'placeholder-gps.jpg');
  try {
    const tagged = await sharp({
      create: { width: 16, height: 12, channels: 3, background: { r: 26, g: 74, b: 107 } },
    })
      .jpeg()
      .withExif({
        IFD0: { ImageDescription: 'BAYOU-GPS-MARKER' },
        IFD3: {
          GPSLatitudeRef: 'N',
          GPSLatitude: '29/1 57/1 0/1',
          GPSLongitudeRef: 'W',
          GPSLongitude: '89/1 40/1 0/1',
        },
      })
      .toBuffer();
    await writeFile(file, tagged);
    const before = await sharp(file).metadata();
    assert.ok(before.exif, 'fixture should carry EXIF');
    assert.equal(before.exif.includes('BAYOU-GPS-MARKER'), true);
    assert.equal(before.exif.includes(GPS_IFD_POINTER), true);

    const result = await stripImageMetadata(file);
    assert.equal(result.hadMetadata, true);
    const stripped = await readFile(file);
    const after = await sharp(stripped).metadata();
    assert.equal(after.exif, undefined);
    assert.equal(after.xmp, undefined);
    assert.equal(after.iptc, undefined);
    assert.equal(stripped.includes(Buffer.from('BAYOU-GPS-MARKER')), false);
    assert.equal(stripped.includes(GPS_IFD_POINTER), false);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
