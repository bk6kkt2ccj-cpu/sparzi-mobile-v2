import type { PostMedia } from '../types/domain.ts';

export const MAX_IMAGE_FILE_BYTES = 18 * 1024 * 1024;
export const MAX_VIDEO_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_PERSISTED_VIDEO_BYTES = 2 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION = 1080;
export const REEL_MAX_DURATION_SEC = 30;
export const STANDARD_VIDEO_MAX_DURATION_SEC = 180;

export function classifyVideoDuration(seconds: number): {
  kind: 'reel' | 'video' | 'too_long';
  isReel: boolean;
  maxAllowedSec: number;
} {
  const s = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  if (s <= REEL_MAX_DURATION_SEC) {
    return { kind: 'reel', isReel: true, maxAllowedSec: REEL_MAX_DURATION_SEC };
  }
  if (s <= STANDARD_VIDEO_MAX_DURATION_SEC) {
    return { kind: 'video', isReel: false, maxAllowedSec: STANDARD_VIDEO_MAX_DURATION_SEC };
  }
  return { kind: 'too_long', isReel: false, maxAllowedSec: STANDARD_VIDEO_MAX_DURATION_SEC };
}

export interface MediaPickResult {
  media?: PostMedia;
  error?: string;
}

/**
 * Strips ephemeral session-only blob URLs before saving state to localStorage
 * so reloads never render broken media elements.
 */
export function sanitizeMediaForStorage(media?: PostMedia): PostMedia | undefined {
  if (!media) return undefined;
  if (media.ephemeral || media.uri.startsWith('blob:')) return undefined;
  return media;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function compressImageToJpegDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas unavailable to optimize image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err instanceof Error ? err : new Error('Could not process image.'));
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unsupported image format. Please choose a JPEG, PNG, or WebP photo.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Processes a browser File chosen from the user's photo library, camera, or files
 * into a safe, local-only PostMedia object (never uploaded to any server).
 */
export async function processWebMediaFile(file: File): Promise<MediaPickResult> {
  const mime = (file.type || '').toLowerCase();
  if (mime.includes('svg') || /\.svgz?$/i.test(file.name)) {
    return { error: 'SVG files are blocked for security. Please choose a JPG, PNG, WebP, or GIF image.' };
  }
  const isImage = mime.startsWith('image/') || /\.(png|jpe?g|webp|gif|heic|heif)$/i.test(file.name);
  const isVideo = mime.startsWith('video/') || /\.(mp4|mov|m4v|webm|ogg)$/i.test(file.name);

  if (!isImage && !isVideo) {
    return { error: 'Please pick a photo (JPG, PNG, WebP) or video (MP4, MOV, WebM).' };
  }

  if (isImage) {
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      return { error: 'Photo is too large (max 18 MB). Try a smaller image.' };
    }
    try {
      const dataUrl =
        mime === 'image/gif' && file.size <= 1.5 * 1024 * 1024
          ? await readFileAsDataUrl(file)
          : await compressImageToJpegDataUrl(file);
      return {
        media: {
          type: 'image',
          uri: dataUrl,
          mimeType: mime === 'image/gif' && file.size <= 1.5 * 1024 * 1024 ? mime : 'image/jpeg',
          fileName: file.name,
          ephemeral: false,
        },
      };
    } catch {
      // Fallback for formats canvas cannot decode directly
      try {
        const raw = await readFileAsDataUrl(file);
        return {
          media: {
            type: 'image',
            uri: raw,
            mimeType: mime || 'image/png',
            fileName: file.name,
            ephemeral: file.size > 1.5 * 1024 * 1024,
          },
        };
      } catch {
        return { error: 'Could not read that image. Try JPG or PNG.' };
      }
    }
  }

  // Video handling
  if (file.size > MAX_VIDEO_FILE_BYTES) {
    return { error: 'Video is too large for local preview (max 50 MB). Try a shorter clip.' };
  }

  if (file.size <= MAX_PERSISTED_VIDEO_BYTES) {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      return {
        media: {
          type: 'video',
          uri: dataUrl,
          mimeType: mime || 'video/mp4',
          fileName: file.name,
          ephemeral: false,
        },
      };
    } catch {
      // Fallback to session blob URL
    }
  }

  const blobUrl = URL.createObjectURL(file);
  return {
    media: {
      type: 'video',
      uri: blobUrl,
      mimeType: mime || 'video/mp4',
      fileName: file.name,
      ephemeral: true,
    },
  };
}

/**
 * Triggers the native browser/iOS Safari photo library, camera, or video picker.
 */
export function pickWebMedia(kind: 'image' | 'video'): Promise<MediaPickResult> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve({
      error: 'Photo and video picking is enabled in the browser / Safari demo right now.',
    });
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = kind === 'image' ? 'image/*' : 'video/*';
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    input.style.top = '0';

    let settled = false;
    const cleanup = () => {
      if (input.parentNode) input.parentNode.removeChild(input);
    };

    input.onchange = () => {
      if (settled) return;
      settled = true;
      const file = input.files?.[0];
      cleanup();
      if (!file) {
        resolve({});
        return;
      }
      void processWebMediaFile(file).then(resolve);
    };

    // Guard against cancelling picker on Safari without firing change
    const onFocus = () => {
      window.setTimeout(() => {
        if (!settled && (!input.files || input.files.length === 0)) {
          settled = true;
          cleanup();
          resolve({});
        }
        window.removeEventListener('focus', onFocus);
      }, 600);
    };
    window.addEventListener('focus', onFocus);

    document.body.appendChild(input);
    input.click();
  });
}
