import { stripJpegApp1 } from '@/lib/jpeg-metadata';

type ShareVariant = 'square' | 'og';

type ImagesBinding = {
  input: (source: ArrayBuffer | ReadableStream) => {
    transform: (options: { width: number; fit: 'scale-down' }) => {
      output: (options: { format: 'image/jpeg'; quality: number }) => Promise<{ response: () => Response }>;
    };
  };
};

// Resize on Cloudflare's image service when the binding is present, then drop
// APP1. The branded imagescript card exceeds the worker CPU limit (error 1102)
// on a normal phone photo.
export async function lightShareJpeg(bytes: Uint8Array, variant: ShareVariant): Promise<Uint8Array> {
  const width = variant === 'og' ? 1200 : 1080;
  const transformed = await transformJpeg(bytes, width);
  return stripJpegApp1(transformed ?? bytes);
}

async function transformJpeg(bytes: Uint8Array, width: number): Promise<Uint8Array | null> {
  try {
    const { getCloudflareContext } = await import('@opennextjs/cloudflare');
    const { env } = await getCloudflareContext({ async: true });
    const images = (env as { IMAGES?: ImagesBinding }).IMAGES;
    if (!images) return null;
    const source = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const result = await images.input(source).transform({ width, fit: 'scale-down' }).output({ format: 'image/jpeg', quality: 75 });
    const response = result.response();
    if (!response.ok) return null;
    return new Uint8Array(await response.arrayBuffer());
  } catch {
    return null;
  }
}
