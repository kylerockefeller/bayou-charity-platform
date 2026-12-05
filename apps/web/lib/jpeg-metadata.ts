const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isRealDate(value: string): boolean {
  if (!DATE.test(value)) return false;
  const [year, month, day] = value.split('-').map((part) => Number(part));
  if (!year || !month || !day) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

// Drops every APP1 segment (EXIF, including GPS, and XMP) without decoding pixels.
export function stripJpegApp1(jpeg: Uint8Array): Uint8Array {
  if (jpeg.length < 4 || jpeg[0] !== 0xff || jpeg[1] !== 0xd8) return jpeg;
  const chunks: Uint8Array[] = [jpeg.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= jpeg.length) {
    if (jpeg[offset] !== 0xff) {
      chunks.push(jpeg.subarray(offset));
      break;
    }
    const marker = jpeg[offset + 1];
    if (marker === 0xda || marker === 0xd9) {
      chunks.push(jpeg.subarray(offset));
      break;
    }
    const size = (jpeg[offset + 2] << 8) | jpeg[offset + 3];
    if (size < 2) return jpeg;
    const next = offset + 2 + size;
    if (next > jpeg.length) return jpeg;
    if (marker !== 0xe1) chunks.push(jpeg.subarray(offset, next));
    offset = next;
  }
  const out = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0));
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}
