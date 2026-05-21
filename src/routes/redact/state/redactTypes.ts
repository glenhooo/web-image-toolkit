import type { ImageSize, Rect } from '../../../shared/image/types';

export type RedactEffect = 'blur' | 'mosaic';
export type RedactMode = 'rectangle' | 'brush';

export type RedactPoint = {
  x: number;
  y: number;
};

export type RedactRectangle = Rect & {
  id: string;
  kind: 'rectangle';
  effect: RedactEffect;
};

export type RedactBrushStroke = {
  id: string;
  kind: 'brush';
  effect: RedactEffect;
  width: number;
  points: RedactPoint[];
};

export type RedactObject = RedactRectangle | RedactBrushStroke;

export type RedactHistoryState = {
  past: RedactObject[][];
  present: RedactObject[];
  future: RedactObject[][];
};

export type RedactExportRectangle = Rect & {
  id: string;
  kind: 'rectangle';
  effect: RedactEffect;
};

export type RedactExportBrushStroke = {
  id: string;
  kind: 'brush';
  effect: RedactEffect;
  width: number;
  points: RedactPoint[];
};
export type RedactExportObject = RedactExportRectangle | RedactExportBrushStroke;

export type RedactNormalizeGeometry = {
  previewSize: ImageSize;
  sourceSize: ImageSize;
};
