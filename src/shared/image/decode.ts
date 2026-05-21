import * as exifr from 'exifr';
import type { DecodedImageResource, ImageSize } from './types';

const ORIENTATION_TIMEOUT_MS = 1500;
const IMAGE_LOAD_TIMEOUT_MS = 10000;
const ORIENTATION_TIMEOUT = Symbol('orientation-timeout');
const IMAGE_DECODE_LOG_PREFIX = '[image-decode]';

function getFileLogPayload(file: File) {
  return {
    name: file.name,
    type: file.type,
    size: file.size,
    lastModified: file.lastModified
  };
}

function logImageDecode(step: string, details: Record<string, unknown> = {}) {
  console.info(IMAGE_DECODE_LOG_PREFIX, step, details);
}

function warnImageDecode(step: string, details: Record<string, unknown> = {}) {
  console.warn(IMAGE_DECODE_LOG_PREFIX, step, details);
}

async function readOrientation(file: File): Promise<number> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  logImageDecode('orientation:start', getFileLogPayload(file));

  try {
    const result = await Promise.race([
        exifr.orientation(file),
        new Promise<typeof ORIENTATION_TIMEOUT>((resolve) => {
          timeoutId = setTimeout(() => resolve(ORIENTATION_TIMEOUT), ORIENTATION_TIMEOUT_MS);
        })
      ]);

    if (result === ORIENTATION_TIMEOUT) {
      warnImageDecode('orientation:timeout', {
        ...getFileLogPayload(file),
        timeoutMs: ORIENTATION_TIMEOUT_MS
      });
      return 1;
    }

    const orientation = result ?? 1;
    logImageDecode('orientation:success', {
      ...getFileLogPayload(file),
      orientation
    });

    return orientation;
  } catch (error) {
    warnImageDecode('orientation:error', {
      ...getFileLogPayload(file),
      error
    });
    return 1;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

async function decodeImageElement(image: HTMLImageElement, objectUrl: string): Promise<void> {
  logImageDecode('element:start', {
    objectUrl,
    hasDecode: typeof image.decode === 'function',
    timeoutMs: IMAGE_LOAD_TIMEOUT_MS
  });

  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const timeoutId = setTimeout(() => {
      fail(new Error(`Image load timed out after ${IMAGE_LOAD_TIMEOUT_MS}ms.`));
    }, IMAGE_LOAD_TIMEOUT_MS);
    const cleanup = () => {
      clearTimeout(timeoutId);
      image.onload = null;
      image.onerror = null;
    };
    const finish = () => {
      if (settled) {
        logImageDecode('element:finish-ignored', {
          objectUrl
        });
        return;
      }

      settled = true;
      logImageDecode('element:finish', {
        objectUrl,
        source: 'load',
        complete: image.complete,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight
      });
      cleanup();
      resolve();
    };
    const fail = (error: unknown) => {
      if (settled) {
        logImageDecode('element:error-ignored', {
          objectUrl,
          error
        });
        return;
      }

      settled = true;
      warnImageDecode('element:error', {
        objectUrl,
        error
      });
      cleanup();
      reject(error instanceof Error ? error : new Error('Image failed to load.'));
    };

    image.onload = () => {
      logImageDecode('element:onload', {
        objectUrl,
        naturalWidth: image.naturalWidth,
        naturalHeight: image.naturalHeight
      });
      finish();
    };
    image.onerror = () => fail(new Error('Image failed to load.'));
    logImageDecode('element:set-src', { objectUrl });
    image.src = objectUrl;
  });

  logImageDecode('element:resolved', {
    objectUrl,
    complete: image.complete,
    naturalWidth: image.naturalWidth,
    naturalHeight: image.naturalHeight
  });
}

export async function decodeImageFile(file: File): Promise<DecodedImageResource> {
  logImageDecode('file:start', getFileLogPayload(file));
  const objectUrl = URL.createObjectURL(file);
  logImageDecode('file:object-url-created', {
    ...getFileLogPayload(file),
    objectUrl
  });
  const image = new Image();

  try {
    await decodeImageElement(image, objectUrl);
    logImageDecode('file:after-element', {
      ...getFileLogPayload(file),
      objectUrl
    });

    const naturalSize: ImageSize = {
      width: image.naturalWidth,
      height: image.naturalHeight
    };
    logImageDecode('file:natural-size', {
      ...getFileLogPayload(file),
      naturalSize
    });
    const orientation = await readOrientation(file);
    logImageDecode('file:success', {
      ...getFileLogPayload(file),
      objectUrl,
      naturalSize,
      orientation
    });

    return {
      image,
      objectUrl,
      orientation,
      naturalSize
    };
  } catch (error) {
    warnImageDecode('file:error-revoke-url', {
      ...getFileLogPayload(file),
      objectUrl,
      error
    });
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}
