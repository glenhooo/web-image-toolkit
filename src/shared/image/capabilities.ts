import { getConservativeCanvasLimit } from './canvasLimits';
import { EXPORT_MIME_CANDIDATES } from './types';
import type { ImageCapabilities, AcceptedImageMime } from './types';

function createMimeProbeCanvas(): HTMLCanvasElement | OffscreenCanvas {
  if (typeof document !== 'undefined') {
    try {
      return document.createElement('canvas');
    } catch {
      // Fall back to OffscreenCanvas in worker-like environments where document exists but cannot allocate.
    }
  }

  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(1, 1);
  }

  throw new Error('No canvas implementation available for capability detection.');
}

function supportsExportMime(canvas: HTMLCanvasElement | OffscreenCanvas, mime: AcceptedImageMime): boolean {
  const probe = canvas as { toDataURL?: (type?: string) => string };

  if (typeof probe.toDataURL !== 'function') {
    return mime === 'image/png';
  }

  try {
    const dataUrl = probe.toDataURL(mime);
    return typeof dataUrl === 'string' && dataUrl.startsWith(`data:${mime}`);
  } catch {
    return mime === 'image/png';
  }
}

export function detectImageCapabilities(): ImageCapabilities {
  const exportSurfaceKind = typeof OffscreenCanvas !== 'undefined' ? 'offscreen' : 'html-canvas';
  const canUseCreateImageBitmap = typeof createImageBitmap === 'function';
  const canvas = createMimeProbeCanvas();
  const supportedExportMimes = EXPORT_MIME_CANDIDATES.filter((mime) => supportsExportMime(canvas, mime));
  const limits = getConservativeCanvasLimit();

  return {
    exportSurfaceKind,
    canUseCreateImageBitmap,
    supportedExportMimes,
    maxCanvasSide: limits.maxCanvasSide,
    maxCanvasArea: limits.maxCanvasArea
  };
}
