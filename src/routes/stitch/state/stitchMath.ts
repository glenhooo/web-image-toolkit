import type { ImageSize } from '../../../shared/image/types';
import type { StitchCrop, StitchDirection, StitchLayout, StitchSource } from './stitchTypes';

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function toWholePixel(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Math.round(value);
}

export function clampStitchCrop(crop: StitchCrop, sourceSize: ImageSize): StitchCrop {
  const width = Math.max(1, Math.round(sourceSize.width));
  const height = Math.max(1, Math.round(sourceSize.height));
  const top = clamp(toWholePixel(crop.top), 0, height - 1);
  const bottom = clamp(toWholePixel(crop.bottom), 0, height - top - 1);
  const left = clamp(toWholePixel(crop.left), 0, width - 1);
  const right = clamp(toWholePixel(crop.right), 0, width - left - 1);

  return {
    top,
    bottom,
    left,
    right
  };
}

export function getStitchSourceRect(source: StitchSource, direction: StitchDirection) {
  const crop = clampStitchCrop(source.crop, source.sourceSize);
  const width = Math.max(1, Math.round(source.sourceSize.width));
  const height = Math.max(1, Math.round(source.sourceSize.height));

  if (direction === 'vertical') {
    return {
      x: 0,
      y: crop.top,
      width,
      height: Math.max(1, height - crop.top - crop.bottom)
    };
  }

  return {
    x: crop.left,
    y: 0,
    width: Math.max(1, width - crop.left - crop.right),
    height
  };
}

export function getStitchLayout(sources: StitchSource[], direction: StitchDirection): StitchLayout {
  const sourceRects = sources.map((source) => getStitchSourceRect(source, direction));

  if (sourceRects.length === 0) {
    return {
      width: 0,
      height: 0,
      items: []
    };
  }

  if (direction === 'vertical') {
    const width = Math.max(...sourceRects.map((rect) => rect.width));
    const height = sourceRects.reduce((sum, rect) => sum + rect.height, 0);
    let y = 0;

    return {
      width,
      height,
      items: sources.map((source, index) => {
        const sourceRect = sourceRects[index];
        const targetRect = {
          x: Math.round((width - sourceRect.width) / 2),
          y,
          width: sourceRect.width,
          height: sourceRect.height
        };
        y += sourceRect.height;

        return {
          id: source.id,
          sourceRect,
          targetRect
        };
      })
    };
  }

  const width = sourceRects.reduce((sum, rect) => sum + rect.width, 0);
  const height = Math.max(...sourceRects.map((rect) => rect.height));
  let x = 0;

  return {
    width,
    height,
    items: sources.map((source, index) => {
      const sourceRect = sourceRects[index];
      const targetRect = {
        x,
        y: Math.round((height - sourceRect.height) / 2),
        width: sourceRect.width,
        height: sourceRect.height
      };
      x += sourceRect.width;

      return {
        id: source.id,
        sourceRect,
        targetRect
      };
    })
  };
}
