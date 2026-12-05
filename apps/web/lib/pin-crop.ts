import type { CSSProperties } from 'react';

// Focal point is a percentage of the photo. Zoom is a multiplier on the
// cover fit: 1 fills the frame, below 1 shrinks toward the whole image,
// above 1 zooms in. Null means the centered cover crop.
export type PinCrop = {
  x: number;
  y: number;
  zoom: number;
};

export const DEFAULT_PIN_CROP: PinCrop = { x: 50, y: 50, zoom: 1 };
export const MIN_PIN_ZOOM = 0.02;
export const MAX_PIN_ZOOM = 4;
/** Map popup and the crop editor share this width/height ratio. */
export const PIN_PHOTO_ASPECT = '2 / 1';

export type PinSize = { width: number; height: number };

/** Zoom that fits the whole image inside the frame (contain), relative to cover. */
export function containZoomFor(frame: PinSize, image: PinSize): number {
  if (frame.width <= 0 || frame.height <= 0 || image.width <= 0 || image.height <= 0) return 1;
  const cover = Math.max(frame.width / image.width, frame.height / image.height);
  const contain = Math.min(frame.width / image.width, frame.height / image.height);
  if (cover <= 0) return 1;
  return contain / cover;
}

/**
 * Place the photo in the frame. Zoom 1 matches object-fit: cover plus the
 * focal point. Smaller zoom reveals more of the image, down to contain.
 */
export function pinImageBox(crop: PinCrop, frame: PinSize, image: PinSize): {
  width: number;
  height: number;
  left: number;
  top: number;
} {
  const cover = Math.max(frame.width / image.width, frame.height / image.height);
  const width = image.width * cover * crop.zoom;
  const height = image.height * cover * crop.zoom;
  return {
    width,
    height,
    left: (crop.x / 100) * (frame.width - width),
    top: (crop.y / 100) * (frame.height - height),
  };
}

/** Cover is used only when it would hide less than this much of the photo. */
export const AUTO_COVER_SLACK = 0.08;

export function hasSavedCrop(row: {
  photo_crop_x?: number | null;
  photo_crop_y?: number | null;
  photo_crop_zoom?: number | null;
} | null | undefined): boolean {
  return typeof row?.photo_crop_x === 'number'
    || typeof row?.photo_crop_y === 'number'
    || typeof row?.photo_crop_zoom === 'number';
}

/**
 * Default framing when nobody has saved a crop.
 * A photo that would lose more than a sliver under cover is shown whole
 * (contain). The empty frame is a letterbox. Zoom never goes past cover,
 * so a head at the top of a tall photo stays in the picture.
 */
export function autoFitCrop(
  frame: PinSize,
  image: PinSize,
  subject?: { x: number; y: number } | null,
): PinCrop {
  const contain = containZoomFor(frame, image);
  const imageAspect = image.width / image.height;
  const frameAspect = frame.width / frame.height;
  const portrait = imageAspect < frameAspect;
  const visibleAtCover = portrait ? imageAspect / frameAspect : frameAspect / imageAspect;
  const zoom = visibleAtCover >= 1 - AUTO_COVER_SLACK ? 1 : contain;
  if (zoom < 1) return sanitizeCrop({ x: 50, y: 50, zoom });
  const x = clamp(subject?.x, 0, 100, 50);
  const y = clamp(subject?.y, 0, 100, portrait ? 8 : 46);
  return sanitizeCrop({ x, y: portrait ? Math.min(y, 12) : y, zoom });
}

export function displayCrop(
  saved: {
    photo_crop_x?: number | null;
    photo_crop_y?: number | null;
    photo_crop_zoom?: number | null;
  } | null | undefined,
  frame: PinSize,
  image: PinSize,
  subject?: { x: number; y: number } | null,
): PinCrop {
  if (hasSavedCrop(saved)) return normalizePinCrop(saved);
  return autoFitCrop(frame, image, subject);
}

/** Centroid of local contrast, weighted toward the top of the photo. */
export function focalPointFromLuma(luma: number[], width: number, height: number): { x: number; y: number } {
  if (width < 2 || height < 2 || luma.length < width * height) return { x: 50, y: 20 };
  let weight = 0;
  let xSum = 0;
  let ySum = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = y * width + x;
      const energy = Math.abs(luma[index] - luma[index - 1]) + Math.abs(luma[index] - luma[index - width]);
      const yNorm = y / (height - 1);
      const emphasis = energy * (1.35 - yNorm * 0.7);
      weight += emphasis;
      xSum += emphasis * x;
      ySum += emphasis * y;
    }
  }
  if (weight <= 0) return { x: 50, y: 20 };
  return {
    x: (xSum / weight / (width - 1)) * 100,
    y: (ySum / weight / (height - 1)) * 100,
  };
}

export function jpegSize(bytes: Uint8Array): PinSize | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1];
    if (marker === 0xd8) {
      offset += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) return null;
    const size = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (size < 2) return null;
    const isStartOfFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isStartOfFrame) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      if (width > 0 && height > 0) return { width, height };
      return null;
    }
    offset += 2 + size;
  }
  return null;
}

export function normalizePinCrop(row: {
  photo_crop_x?: number | null;
  photo_crop_y?: number | null;
  photo_crop_zoom?: number | null;
} | null | undefined): PinCrop {
  return sanitizeCrop({
    x: typeof row?.photo_crop_x === 'number' ? row.photo_crop_x : DEFAULT_PIN_CROP.x,
    y: typeof row?.photo_crop_y === 'number' ? row.photo_crop_y : DEFAULT_PIN_CROP.y,
    zoom: typeof row?.photo_crop_zoom === 'number' ? row.photo_crop_zoom : DEFAULT_PIN_CROP.zoom,
  });
}

export function sanitizeCrop(crop: PinCrop): PinCrop {
  return {
    x: clamp(crop.x, 0, 100, DEFAULT_PIN_CROP.x),
    y: clamp(crop.y, 0, 100, DEFAULT_PIN_CROP.y),
    zoom: clamp(crop.zoom, MIN_PIN_ZOOM, MAX_PIN_ZOOM, DEFAULT_PIN_CROP.zoom),
  };
}

export function pinCropStyle(crop: PinCrop): CSSProperties {
  return {
    objectFit: 'cover',
    objectPosition: `${crop.x}% ${crop.y}%`,
    transform: `scale(${crop.zoom})`,
    transformOrigin: `${crop.x}% ${crop.y}%`,
  };
}

/** Size an img element to pinImageBox. The frame must be position: relative. */
export function placePinImage(img: HTMLImageElement, frame: HTMLElement, crop: PinCrop): void {
  const rect = frame.getBoundingClientRect();
  if (!img.naturalWidth || rect.width < 1 || rect.height < 1) return;
  const box = pinImageBox(
    crop,
    { width: rect.width, height: rect.height },
    { width: img.naturalWidth, height: img.naturalHeight },
  );
  img.style.position = 'absolute';
  img.style.maxWidth = 'none';
  img.style.objectFit = 'fill';
  img.style.width = `${box.width}px`;
  img.style.height = `${box.height}px`;
  img.style.left = `${box.left}px`;
  img.style.top = `${box.top}px`;
  const frameEl = img.parentElement;
  if (!frameEl) return;
  let fill = frameEl.querySelector('img[data-pin-fill]');
  if (crop.zoom < 0.98) {
    if (!fill) {
      const created = document.createElement('img');
      created.dataset.pinFill = '1';
      created.alt = '';
      created.setAttribute('aria-hidden', 'true');
      frameEl.insertBefore(created, img);
      fill = created;
    }
    const backdrop = fill as HTMLImageElement;
    backdrop.src = img.src;
    backdrop.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(18px);transform:scale(1.12);';
  } else if (fill) {
    fill.remove();
  }
}

export function isMissingCropColumn(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  return error.code === '42703' || error.code === 'PGRST204';
}

export function cropConstraintMessage(error: { message?: string; code?: string } | null): string | null {
  if (error?.code !== '23514') return null;
  return 'Zoom must be greater than 0 and no more than 4.';
}

function clamp(value: number | null | undefined, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}
