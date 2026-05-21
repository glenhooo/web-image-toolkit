import type { ImageSize, Rect } from '../../../shared/image/types';

export type StitchDirection = 'vertical' | 'horizontal';

export type StitchCrop = {
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export type StitchSource = {
  id: string;
  sourceSize: ImageSize;
  crop: StitchCrop;
};

export type StitchLayoutItem = {
  id: string;
  sourceRect: Rect;
  targetRect: Rect;
};

export type StitchLayout = {
  width: number;
  height: number;
  items: StitchLayoutItem[];
};

export const DEFAULT_STITCH_CROP: StitchCrop = {
  top: 0,
  bottom: 0,
  left: 0,
  right: 0
};
