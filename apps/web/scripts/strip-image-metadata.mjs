// Strip EXIF, XMP, IPTC, and GPS from images before they are committed.
// Sharp re-encodes without metadata unless withMetadata() is called. GPS lives in EXIF, so it goes too.
//
//   node apps/web/scripts/strip-image-metadata.mjs apps/web/public/home-photos
//   node apps/web/scripts/strip-image-metadata.mjs apps/web/public/home-photos/placeholder-1.jpg
//   npm run strip-image-metadata --workspace=apps/web -- public/home-photos

import { readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export async function stripImageMetadata(filePath) {
  const before = await sharp(filePath, { failOn: 'none' }).metadata();
  const format = before.format;
  if (format !== 'jpeg' && format !== 'png' && format !== 'webp') {
    throw new Error(`${filePath}: unsupported format ${format ?? 'unknown'}`);
  }
  let pipeline = sharp(filePath, { failOn: 'none' }).rotate();
  if (format === 'jpeg') pipeline = pipeline.jpeg({ quality: before.jpeg?.quality ?? 85 });
  else if (format === 'png') pipeline = pipeline.png();
  else pipeline = pipeline.webp({ quality: 85 });
  const buffer = await pipeline.toBuffer();
  const after = await sharp(buffer).metadata();
  if (after.exif || after.xmp || after.iptc) {
    throw new Error(`${filePath}: EXIF, XMP, or IPTC remained after strip`);
  }
  await writeFile(filePath, buffer);
  return {
    filePath,
    hadMetadata: Boolean(before.exif || before.xmp || before.iptc),
  };
}

async function collect(target) {
  const info = await stat(target);
  if (info.isFile()) return [target];
  if (!info.isDirectory()) return [];
  const entries = await readdir(target, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!EXTENSIONS.has(path.extname(entry.name).toLowerCase())) continue;
    files.push(path.join(target, entry.name));
  }
  files.sort();
  return files;
}

async function main() {
  const targets = process.argv.slice(2);
  if (targets.length === 0) {
    console.error('Usage: node apps/web/scripts/strip-image-metadata.mjs <image-or-directory> [...]');
    process.exitCode = 1;
    return;
  }
  let count = 0;
  for (const target of targets) {
    const files = await collect(path.resolve(target));
    if (files.length === 0) throw new Error(`No jpeg, png, or webp files in ${target}`);
    for (const file of files) {
      const result = await stripImageMetadata(file);
      count += 1;
      console.log(`${result.hadMetadata ? 'stripped' : 'clean'} ${file}`);
    }
  }
  console.log(`Checked ${count} image${count === 1 ? '' : 's'}.`);
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  await main();
}
