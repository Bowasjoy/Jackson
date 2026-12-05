export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = ['video/mp4'] as const;

export const ALLOWED_AUDIO_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/x-m4a',
  'audio/m4a',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/vnd.wave',
] as const;

export const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB pre-compression cap
export const MAX_UPLOAD_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB MP4 cap
export const MAX_UPLOAD_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB music cap

export interface PreparedAudioFile {
  extension: 'mp3' | 'm4a' | 'wav';
  contentType: 'audio/mpeg' | 'audio/mp4' | 'audio/wav';
  originalName: string;
  sizeBytes: number;
}

export interface PreparedImageFile {
  blob: Blob;
  extension: 'jpg' | 'png' | 'webp';
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  originalBytes: number;
  finalBytes: number;
  width: number;
  height: number;
}

export function isSafeMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSafeMediaUrl(url: string | null | undefined): string | null {
  if (!isSafeMediaUrl(url)) return null;
  return url!.trim();
}

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateImageFile(file: File): void {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  const validExt = /\.(jpe?g|png|webp)$/.test(name);
  const validMime = ALLOWED_IMAGE_MIME_TYPES.includes(
    mime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
  );

  if (!validMime && !validExt) {
    throw new Error('Unsupported image format. Please choose a JPG, PNG, or WebP photograph.');
  }

  if (file.size <= 0) {
    throw new Error('The selected image file appears to be empty.');
  }

  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error(
      `Image "${file.name}" is ${formatBytesCompact(file.size)}. Please choose an image under 15 MB.`
    );
  }
}

export function validateVideoFile(file: File): void {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  const validMime = mime === 'video/mp4';
  const validExt = name.endsWith('.mp4');

  if (!validMime && !validExt) {
    throw new Error('Unsupported video format. Please upload an MP4 video file (.mp4).');
  }

  if (file.size <= 0) {
    throw new Error('The selected video file appears to be empty.');
  }

  if (file.size > MAX_UPLOAD_VIDEO_BYTES) {
    throw new Error(
      `Video "${file.name}" is ${formatBytesCompact(file.size)}. Maximum allowed size is 50 MB.`
    );
  }
}

export function validateAudioFile(file: File): PreparedAudioFile {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();

  let extension: PreparedAudioFile['extension'] | null = null;
  let contentType: PreparedAudioFile['contentType'] | null = null;

  if (name.endsWith('.mp3') || mime === 'audio/mpeg' || mime === 'audio/mp3') {
    extension = 'mp3';
    contentType = 'audio/mpeg';
  } else if (
    name.endsWith('.m4a') ||
    mime === 'audio/mp4' ||
    mime === 'audio/x-m4a' ||
    mime === 'audio/m4a' ||
    mime === 'audio/aac'
  ) {
    extension = 'm4a';
    contentType = 'audio/mp4';
  } else if (
    name.endsWith('.wav') ||
    mime === 'audio/wav' ||
    mime === 'audio/x-wav' ||
    mime === 'audio/wave' ||
    mime === 'audio/vnd.wave'
  ) {
    extension = 'wav';
    contentType = 'audio/wav';
  }

  const validMime =
    !mime ||
    ALLOWED_AUDIO_MIME_TYPES.includes(mime as (typeof ALLOWED_AUDIO_MIME_TYPES)[number]);

  if (!extension || !contentType || (!validMime && !/\.(mp3|m4a|wav)$/.test(name))) {
    throw new Error(
      'Unsupported audio format. Please upload an MP3, M4A, or WAV music file.'
    );
  }

  if (file.size <= 0) {
    throw new Error('The selected audio file appears to be empty.');
  }

  if (file.size > MAX_UPLOAD_AUDIO_BYTES) {
    throw new Error(
      `Audio file "${file.name}" is ${formatBytesCompact(file.size)}. Maximum allowed size is 15 MB.`
    );
  }

  return {
    extension,
    contentType,
    originalName: file.name.trim() || `wedding-music.${extension}`,
    sizeBytes: file.size,
  };
}

function loadFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Unable to read image "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Resizes oversized mobile/DSLR images cleanly and compresses them client-side
 * prior to uploading to Supabase Storage, keeping portraits sharp while avoiding slow uploads.
 */
export async function compressImageForUpload(
  file: File,
  options?: { maxDimension?: number; targetMaxBytes?: number }
): Promise<PreparedImageFile> {
  validateImageFile(file);

  const maxDimension = options?.maxDimension ?? 1800;
  const targetMaxBytes = options?.targetMaxBytes ?? 1.4 * 1024 * 1024;

  const img = await loadFileAsImage(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight, 1));
  const outWidth = Math.max(1, Math.round(srcWidth * scale));
  const outHeight = Math.max(1, Math.round(srcHeight * scale));

  const isPng = file.type.toLowerCase() === 'image/png' || file.name.toLowerCase().endsWith('.png');

  // If small already and within dimensions, return directly without re-encoding
  if (scale === 1 && file.size <= targetMaxBytes) {
    const ext = isPng
      ? 'png'
      : file.type.toLowerCase() === 'image/webp' || file.name.toLowerCase().endsWith('.webp')
        ? 'webp'
        : 'jpg';
    const contentType =
      ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    return {
      blob: file,
      extension: ext,
      contentType,
      originalBytes: file.size,
      finalBytes: file.size,
      width: outWidth,
      height: outHeight,
    };
  }

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to prepare image canvas for upload.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, outWidth, outHeight);

  // Preserve transparency if PNG & reasonably small after resize
  if (isPng) {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    if (pngBlob && pngBlob.size <= targetMaxBytes) {
      return {
        blob: pngBlob,
        extension: 'png',
        contentType: 'image/png',
        originalBytes: file.size,
        finalBytes: pngBlob.size,
        width: outWidth,
        height: outHeight,
      };
    }
  }

  // Prefer WebP with JPEG fallback, stepping quality smoothly down if needed
  const qualities = [0.88, 0.78, 0.68];
  let bestBlob: Blob | null = null;
  let chosenMime: 'image/webp' | 'image/jpeg' = 'image/webp';
  let chosenExt: 'webp' | 'jpg' = 'webp';

  for (const q of qualities) {
    const webpBlob = await canvasToBlob(canvas, 'image/webp', q);
    if (webpBlob && webpBlob.type === 'image/webp') {
      bestBlob = webpBlob;
      chosenMime = 'image/webp';
      chosenExt = 'webp';
      if (webpBlob.size <= targetMaxBytes) break;
    } else {
      const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', q);
      if (jpegBlob) {
        bestBlob = jpegBlob;
        chosenMime = 'image/jpeg';
        chosenExt = 'jpg';
        if (jpegBlob.size <= targetMaxBytes) break;
      }
    }
  }

  if (!bestBlob) {
    const fallbackExt = isPng ? 'png' : 'jpg';
    return {
      blob: file,
      extension: fallbackExt,
      contentType: isPng ? 'image/png' : 'image/jpeg',
      originalBytes: file.size,
      finalBytes: file.size,
      width: outWidth,
      height: outHeight,
    };
  }

  return {
    blob: bestBlob,
    extension: chosenExt,
    contentType: chosenMime,
    originalBytes: file.size,
    finalBytes: bestBlob.size,
    width: outWidth,
    height: outHeight,
  };
}
