export const MEDIA_LIMITS = {
  imageBytes: 700 * 1024,
  audioSeconds: 60,
  audioBytes: 700 * 1024,
} as const;

const MAX_IMAGE_EDGE = 1200;
const WEBP_QUALITIES = [0.72, 0.55, 0.4] as const;

export interface CompressedImage {
  data: string;
  mime: string;
  w: number;
  h: number;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image.'));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode image.'));
        }
      },
      mime,
      quality
    );
  });
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image data.'));
      }
    };
    reader.onerror = () =>
      reject(reader.error ?? new Error('Failed to read image data.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresses an image File into a WebP data URL capped at 1200px on its
 * longest edge (without upscaling) and stepping down quality to fit within
 * MEDIA_LIMITS.imageBytes.
 */
export async function compressImage(
  file: File
): Promise<{ data: string; mime: string; w: number; h: number }> {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    throw new Error('Only image files are supported.');
  }

  const objectUrl = URL.createObjectURL(file);
  let canvas: HTMLCanvasElement;
  let w: number;
  let h: number;

  try {
    const img = await loadImage(objectUrl);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;

    if (naturalW <= 0 || naturalH <= 0) {
      throw new Error('Invalid image dimensions.');
    }

    const longestEdge = Math.max(naturalW, naturalH);
    const scale = longestEdge > MAX_IMAGE_EDGE ? MAX_IMAGE_EDGE / longestEdge : 1;
    w = Math.max(1, Math.round(naturalW * scale));
    h = Math.max(1, Math.round(naturalH * scale));

    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable.');
    }
    ctx.drawImage(img, 0, 0, w, h);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }

  let blob = await canvasToBlob(canvas, 'image/webp', WEBP_QUALITIES[0]);
  for (
    let i = 1;
    i < WEBP_QUALITIES.length && blob.size > MEDIA_LIMITS.imageBytes;
    i++
  ) {
    blob = await canvasToBlob(canvas, 'image/webp', WEBP_QUALITIES[i]);
  }

  const data = await readBlobAsDataUrl(blob);
  return {
    data,
    mime: blob.type || 'image/webp',
    w,
    h,
  };
}

/**
 * Returns the decoded byte size of a data URL's payload.
 */
export function dataUrlBytes(dataUrl: string): number {
  if (typeof dataUrl !== 'string' || !/^data:/i.test(dataUrl)) {
    return 0;
  }

  const commaIndex = dataUrl.indexOf(',');
  if (commaIndex === -1) {
    return 0;
  }

  const meta = dataUrl.slice(5, commaIndex);
  const payload = dataUrl.slice(commaIndex + 1);
  if (!payload) {
    return 0;
  }

  if (/;base64$/i.test(meta) || /^base64$/i.test(meta)) {
    const clean = payload.replace(/\s+/g, '');
    if (!clean) return 0;

    let padding = 0;
    if (clean.endsWith('==')) {
      padding = 2;
    } else if (clean.endsWith('=')) {
      padding = 1;
    }
    return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
  }

  try {
    return new TextEncoder().encode(decodeURIComponent(payload)).length;
  } catch {
    return new TextEncoder().encode(payload).length;
  }
}
