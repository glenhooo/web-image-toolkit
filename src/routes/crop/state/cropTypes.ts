import type { ImageSize, Rect } from '../../../shared/image/types';

export type CropRotation = 0 | 90 | 180 | 270;

export type CropPoint = {
  x: number;
  y: number;
};

export type FreeCropAspect = 0;
export type CropAspect = FreeCropAspect | number;

export type CroppedAreaPixels = Rect;

export type CropEditorSnapshot = {
  zoom: number;
  crop: CropPoint;
  aspect: CropAspect;
  rotation: CropRotation;
  flipX: boolean;
  flipY: boolean;
  croppedAreaPixels: CroppedAreaPixels | null;
};

export type CropHistory = {
  past: CropEditorSnapshot[];
  present: CropEditorSnapshot;
  future: CropEditorSnapshot[];
};

export type CropExportRect = {
  sourceRect: Rect;
  rotation: CropRotation;
  flipX: boolean;
  flipY: boolean;
};

export const DEFAULT_CROP_EDITOR_SNAPSHOT: CropEditorSnapshot = {
  zoom: 1,
  crop: { x: 0, y: 0 },
  aspect: 0,
  rotation: 0,
  flipX: false,
  flipY: false,
  croppedAreaPixels: null
};
