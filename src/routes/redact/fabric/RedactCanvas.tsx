import { useState } from 'react';
import type { ImageSize } from '../../../shared/image/types';
import type { RedactEffect, RedactMode, RedactObject } from '../state/redactTypes';
import { useFabricRedactCanvas } from './useFabricRedactCanvas';

type RedactCanvasProps = {
  imageElement: HTMLImageElement;
  sourceSize: ImageSize;
  previewSize: ImageSize;
  mode: RedactMode;
  effect: RedactEffect;
  objects: RedactObject[];
  onObjectsChange(objects: RedactObject[]): void;
  className?: string;
  ariaLabel?: string;
};

export function RedactCanvas({
  imageElement,
  sourceSize,
  previewSize,
  mode,
  effect,
  objects,
  onObjectsChange,
  className,
  ariaLabel = 'Redact canvas'
}: RedactCanvasProps) {
  const [canvasElement, setCanvasElement] = useState<HTMLCanvasElement | null>(null);

  useFabricRedactCanvas({
    canvasElement,
    imageElement,
    sourceSize,
    previewSize,
    mode,
    effect,
    objects,
    onObjectsChange
  });

  return (
    <canvas
      ref={setCanvasElement}
      className={className}
      width={previewSize.width}
      height={previewSize.height}
      aria-label={ariaLabel}
    />
  );
}
