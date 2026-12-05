import { stripJpegApp1 } from '@/lib/jpeg-metadata';
import type { PinCrop } from '@/lib/pin-crop';

type ShareVariant = 'square' | 'og';

type TransformOptions = {
  width: number;
  height: number;
  fit: 'cover' | 'pad' | 'scale-down';
  gravity?: { x: number; y: number };
  background?: string;
};

type ImagesBinding = {
  input: (source: ArrayBuffer | ReadableStream) => {
    transform: (options: TransformOptions) => {
      output: (options: { format: 'image/jpeg'; quality: number }) => Promise<{ response: () => Response }>;
    };
  };
};

export function shareFrame(variant: ShareVariant): { width: number; height: number } {
  return variant === 'og' ? { width: 1200, height: 630 } : { width: 1080, height: 1080 };
}

// Resize on Cloudflare's image service when the binding is present, then drop
// APP1. A saved or auto crop chooses contain (pad) versus cover. The branded
// imagescript card exceeds the worker CPU limit (error 1102) on a phone photo.
export async function lightShareJpeg(
  bytes: Uint8Array,
  variant: ShareVariant,
  crop?: PinCrop | null,
): Promise<Uint8Array> {
  const frame = shareFrame(variant);
  const transformed = await transformJpeg(bytes, frame, crop ?? null);
  return stripJpegApp1(transformed ?? bytes);
}

async function transformJpeg(
  bytes: Uint8Array,
  frame: { width: number; height: number },
  crop: PinCrop | null,
): Promise<Uint8Array | null> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const { env } = await getCloudflareContext({ async: true });
    const images = (env as { IMAGES?: ImagesBinding }).IMAGES;
    if (!images) return null;
    const source = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const options: TransformOptions = crop && crop.zoom < 0.92
      ? { ...frame, fit: 'pad', background: '#1c140c', gravity: { x: crop.x / 100, y: crop.y / 100 } }
      : { ...frame, fit: 'cover', gravity: { x: (crop?.x ?? 50) / 100, y: (crop?.y ?? 20) / 100 } };
    const result = await images.input(source).transform(options).output({ format: 'image/jpeg', quality: 75 });
    const response = result.response();
    if (!response.ok) return null;
    return new Uint8Array(await response.arrayBuffer());
  } catch {
    return null;
  }
}
