import type { ExportSurface, ImageCapabilities } from './types';

function assertWithinCanvasLimits(width: number, height: number, capabilities: ImageCapabilities) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new Error('Export surface dimensions must be finite positive numbers.');
  }

  if (!Number.isInteger(width) || !Number.isInteger(height)) {
    throw new Error('Export surface dimensions must be whole pixels.');
  }

  if (width > capabilities.maxCanvasSide || height > capabilities.maxCanvasSide) {
    throw new Error('Export surface exceeds maximum canvas side limit.');
  }

  const area = width * height;

  if (area > capabilities.maxCanvasArea) {
    throw new Error('Export surface exceeds maximum canvas area limit.');
  }
}

function dataUrlToBlob(dataUrl: string, fallbackType?: string): Blob {
  const [header, payload = ''] = dataUrl.split(',');
  const mimeMatch = /^data:([^;]+)(;base64)?$/i.exec(header);
  const mimeType = mimeMatch?.[1] ?? fallbackType ?? 'application/octet-stream';
  const isBase64 = header.includes(';base64');
  const binary = isBase64 ? atob(payload) : decodeURIComponent(payload);
  const bytes = new Uint8Array(binary.length);

  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }

  return new Blob([bytes], { type: mimeType });
}

function createHtmlCanvasSurface(width: number, height: number): ExportSurface {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Unable to acquire a 2D rendering context from the HTML canvas.');
  }

  return {
    kind: 'html-canvas',
    canvas,
    context,
    toBlob: async (type?: string, quality?: number) => {
      if (typeof canvas.toBlob === 'function') {
        return await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error('HTML canvas encoding returned no blob.'));
              return;
            }

            resolve(blob);
          }, type, quality);
        });
      }

      if (typeof canvas.toDataURL === 'function') {
        return dataUrlToBlob(canvas.toDataURL(type, quality), type);
      }

      throw new Error('HTML canvas cannot be encoded because no blob or data URL API is available.');
    },
    dispose: () => {
      canvas.width = 0;
      canvas.height = 0;
    }
  };
}

function createOffscreenSurface(canvas: OffscreenCanvas): ExportSurface {
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Unable to acquire a 2D rendering context from the offscreen canvas.');
  }

  return {
    kind: 'offscreen',
    canvas,
    context,
    toBlob: async (type?: string, quality?: number) => {
      if (typeof canvas.convertToBlob !== 'function') {
        throw new Error('Offscreen canvas does not support blob conversion.');
      }

      return await canvas.convertToBlob({ type, quality });
    },
    dispose: () => {
      canvas.width = 0;
      canvas.height = 0;
    }
  };
}

function tryCreateOffscreenSurface(width: number, height: number): ExportSurface | null {
  if (typeof OffscreenCanvas === 'undefined') {
    return null;
  }

  let canvas: OffscreenCanvas | null = null;

  try {
    canvas = new OffscreenCanvas(width, height);

    if (typeof canvas.convertToBlob !== 'function') {
      return null;
    }

    return createOffscreenSurface(canvas);
  } catch {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }

    return null;
  }
}

export function createExportSurface(
  width: number,
  height: number,
  capabilities: ImageCapabilities
): ExportSurface {
  assertWithinCanvasLimits(width, height, capabilities);

  if (capabilities.exportSurfaceKind === 'offscreen') {
    const offscreenSurface = tryCreateOffscreenSurface(width, height);

    if (offscreenSurface) {
      return offscreenSurface;
    }

    if (typeof document === 'undefined') {
      throw new Error('No canvas implementation available for export surface creation.');
    }
  }

  return createHtmlCanvasSurface(width, height);
}
