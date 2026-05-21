import type { Rect, ImageSize } from './types';

function assertFinitePositiveSize(size: ImageSize, label: string) {
  if (!Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
    throw new Error(`${label} dimensions must be greater than zero.`);
  }
}

function assertFiniteRect(rect: Rect) {
  if (
    !Number.isFinite(rect.x) ||
    !Number.isFinite(rect.y) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height)
  ) {
    throw new Error('Preview rectangle values must be finite numbers.');
  }
}

export function mapRectFromPreviewToSource(
  previewRect: Rect,
  previewSize: ImageSize,
  sourceSize: ImageSize
): Rect {
  assertFiniteRect(previewRect);
  assertFinitePositiveSize(previewSize, 'Preview');
  assertFinitePositiveSize(sourceSize, 'Source');

  const scaleX = sourceSize.width / previewSize.width;
  const scaleY = sourceSize.height / previewSize.height;

  return {
    x: previewRect.x * scaleX,
    y: previewRect.y * scaleY,
    width: previewRect.width * scaleX,
    height: previewRect.height * scaleY
  };
}
