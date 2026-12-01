import { BRAND_CONFIG } from '@/config/brand';
import { ALLOWED_IMAGE_EXTENSIONS, ALLOWED_IMAGE_MIME_TYPES } from '@/schemas/validation';
import { generateSecureSlug } from './security';

export interface ProcessedImageResult {
  safeFileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  thumbnailDataUrl: string;
  blob: Blob;
  thumbnailBlob: Blob;
  sizeBytes: number;
  width: number;
  height: number;
}

/**
 * Inspects leading file magic bytes to prevent extension spoofing,
 * SVG scripts, HTML smuggling, or executable uploads.
 */
export function detectMagicMimeType(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (bytes.length < 12) return null;

  // Reject XML/SVG/HTML signatures immediately
  const headerAscii = new TextDecoder('ascii', { fatal: false })
    .decode(bytes.slice(0, 64))
    .trimStart()
    .toLowerCase();
  if (
    headerAscii.startsWith('<svg') ||
    headerAscii.startsWith('<?xml') ||
    headerAscii.startsWith('<!doctype') ||
    headerAscii.startsWith('<html') ||
    headerAscii.startsWith('<script')
  ) {
    return null;
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

export async function validateImageFileClient(
  file: File,
  currentTotalBytes = 0
): Promise<{ detectedMime: 'image/jpeg' | 'image/png' | 'image/webp' }> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_IMAGE_EXTENSIONS.includes(ext as (typeof ALLOWED_IMAGE_EXTENSIONS)[number])) {
    throw new Error('Only JPG, JPEG, PNG, and WebP images are permitted. SVG and HTML files are blocked.');
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    throw new Error('Unsupported MIME type. Please upload a valid raster image.');
  }

  if (file.size <= 0 || file.size > BRAND_CONFIG.limits.maxFileSizeBytes) {
    throw new Error('Image exceeds the 2 MB single-file upload limit.');
  }

  if (currentTotalBytes + file.size > BRAND_CONFIG.limits.maxTotalBytesPerInvitation) {
    throw new Error('Adding this image exceeds the 8 MB per-invitation limit.');
  }

  const headBuffer = await file.slice(0, 64).arrayBuffer();
  const detectedMime = detectMagicMimeType(new Uint8Array(headBuffer));
  if (!detectedMime) {
    throw new Error('File signature verification failed: invalid or potentially unsafe image file.');
  }

  if (detectedMime !== file.type) {
    throw new Error('File content does not match the declared file extension/MIME type.');
  }

  return { detectedMime };
}

/**
 * Strips EXIF/GPS metadata by drawing onto an offscreen canvas,
 * resizes within maxOutputDimension, converts to WebP, and creates a 320px thumbnail.
 */
export async function processAndOptimizePhoto(
  file: File,
  currentTotalBytes = 0,
  maxOutputDimension = 1600
): Promise<ProcessedImageResult> {
  await validateImageFileClient(file, currentTotalBytes);

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    if (
      img.naturalWidth > BRAND_CONFIG.limits.maxImageDimensionPx ||
      img.naturalHeight > BRAND_CONFIG.limits.maxImageDimensionPx
    ) {
      throw new Error(
        `Image dimensions (${img.naturalWidth}x${img.naturalHeight}) exceed the ${BRAND_CONFIG.limits.maxImageDimensionPx}px limit.`
      );
    }

    const { width, height } = scaleDimensions(img.naturalWidth, img.naturalHeight, maxOutputDimension);
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = width;
    fullCanvas.height = height;
    const ctx = fullCanvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    const outputMime: 'image/webp' | 'image/jpeg' = 'image/webp';
    const blob = await canvasToBlob(fullCanvas, outputMime, 0.84);
    const dataUrl = fullCanvas.toDataURL(outputMime, 0.84);

    // Generate 320px thumbnail
    const thumbDims = scaleDimensions(width, height, 320);
    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = thumbDims.width;
    thumbCanvas.height = thumbDims.height;
    const thumbCtx = thumbCanvas.getContext('2d');
    if (!thumbCtx) throw new Error('Thumbnail Canvas unavailable');
    thumbCtx.drawImage(img, 0, 0, thumbDims.width, thumbDims.height);
    const thumbnailBlob = await canvasToBlob(thumbCanvas, outputMime, 0.72);
    const thumbnailDataUrl = thumbCanvas.toDataURL(outputMime, 0.72);

    const safeFileName = `pub_${generateSecureSlug(14)}.webp`;

    return {
      safeFileName,
      mimeType: outputMime,
      dataUrl,
      thumbnailDataUrl,
      blob,
      thumbnailBlob,
      sizeBytes: blob.size,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function scaleDimensions(w: number, h: number, maxDim: number): { width: number; height: number } {
  if (w <= maxDim && h <= maxDim) return { width: w, height: h };
  const ratio = Math.min(maxDim / w, maxDim / h);
  return {
    width: Math.max(1, Math.round(w * ratio)),
    height: Math.max(1, Math.round(h * ratio)),
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode uploaded image'));
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode compressed image'))),
      mime,
      quality
    );
  });
}
