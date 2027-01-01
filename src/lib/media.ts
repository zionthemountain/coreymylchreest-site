export const MEDIA_LIMITS = {
  imageBytes: 700 * 1024,
  audioSeconds: 60,
  audioBytes: 700 * 1024,
} as const;

const MAX_IMAGE_EDGE = 1200;
const RETRY_IMAGE_EDGE = Math.round(MAX_IMAGE_EDGE * 0.75);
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

async function encodeAtMaxEdge(
  img: HTMLImageElement,
  naturalW: number,
  naturalH: number,
  maxEdge: number
): Promise<CompressedImage | null> {
  const longestEdge = Math.max(naturalW, naturalH);
  const scale = longestEdge > maxEdge ? maxEdge / longestEdge : 1;
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }
  ctx.drawImage(img, 0, 0, w, h);

  for (const quality of WEBP_QUALITIES) {
    const blob = await canvasToBlob(canvas, 'image/webp', quality);
    const data = await readBlobAsDataUrl(blob);
    if (dataUrlBytes(data) <= MEDIA_LIMITS.imageBytes) {
      return {
        data,
        mime: blob.type || 'image/webp',
        w,
        h,
      };
    }
  }

  return null;
}

/**
 * Compresses an image File into a WebP data URL capped at 1200px on its
 * longest edge (without upscaling), stepping down quality and retrying once
 * with MAX_IMAGE_EDGE reduced by 25% if the data URL still exceeds
 * MEDIA_LIMITS.imageBytes.
 */
export async function compressImage(
  file: File
): Promise<{ data: string; mime: string; w: number; h: number }> {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    throw new Error('Only image files are supported.');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadImage(objectUrl);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;

    if (naturalW <= 0 || naturalH <= 0) {
      throw new Error('Invalid image dimensions.');
    }

    const firstPass = await encodeAtMaxEdge(img, naturalW, naturalH, MAX_IMAGE_EDGE);
    if (firstPass) {
      return firstPass;
    }

    const retryPass = await encodeAtMaxEdge(img, naturalW, naturalH, RETRY_IMAGE_EDGE);
    if (retryPass) {
      return retryPass;
    }

    throw new Error(
      'Image still exceeds the 700 KB limit after compression. Please choose a smaller photo.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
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
