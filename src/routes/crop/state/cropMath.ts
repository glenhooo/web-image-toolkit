import type { ImageSize, Rect } from '../../../shared/image/types';
import type { CropExportRect, CropRotation } from './cropTypes';

type BuildCropExportRectInput = {
  sourceSize: ImageSize;
  croppedAreaPixels: Rect;
  rotation?: CropRotation;
  flipX?: boolean;
  flipY?: boolean;
};

function assertFinitePositiveSize(size: ImageSize, label: string) {
  if (!Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
    throw new Error(`${label} dimensions must be greater than zero.`);
  }
}

function assertFiniteRect(rect: Rect, label: string) {
  if (!Number.isFinite(rect.x) || !Number.isFinite(rect.y) || !Number.isFinite(rect.width) || !Number.isFinite(rect.height)) {
    throw new Error(`${label} values must be finite numbers.`);
  }

  if (rect.width <= 0 || rect.height <= 0) {
    throw new Error(`${label} dimensions must be greater than zero.`);
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function buildCropExportRect({
  sourceSize,
  croppedAreaPixels,
  rotation = 0,
  flipX = false,
  flipY = false
}: BuildCropExportRectInput): CropExportRect {
  assertFinitePositiveSize(sourceSize, 'Source');
  assertFiniteRect(croppedAreaPixels, 'Cropped area');

  const sourceWidth = Math.round(sourceSize.width);
  const sourceHeight = Math.round(sourceSize.height);
  const boundsWidth = rotation === 90 || rotation === 270 ? sourceHeight : sourceWidth;
  const boundsHeight = rotation === 90 || rotation === 270 ? sourceWidth : sourceHeight;

  if (sourceWidth <= 0 || sourceHeight <= 0) {
    throw new Error('Source dimensions must be greater than zero.');
  }

  const roundedRect = {
    x: Math.round(croppedAreaPixels.x),
    y: Math.round(croppedAreaPixels.y),
    width: Math.round(croppedAreaPixels.width),
    height: Math.round(croppedAreaPixels.height)
  };

  if (roundedRect.width <= 0 || roundedRect.height <= 0) {
    throw new Error('Cropped area dimensions must be greater than zero.');
  }

  const left = clamp(roundedRect.x, 0, boundsWidth);
  const top = clamp(roundedRect.y, 0, boundsHeight);
  const right = clamp(roundedRect.x + roundedRect.width, 0, boundsWidth);
  const bottom = clamp(roundedRect.y + roundedRect.height, 0, boundsHeight);

  if (right <= left || bottom <= top) {
    throw new Error('Cropped area must overlap the source image.');
  }

  return {
    sourceRect: {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top
    },
    rotation,
    flipX,
    flipY
  };
}
