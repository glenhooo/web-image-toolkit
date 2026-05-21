export type WatermarkPositionPreset = 'top-left' | 'top-right' | 'center' | 'bottom-left' | 'bottom-right';

export type TextWatermarkSettings = {
  text: string;
  xPercent: number;
  yPercent: number;
  repeat: boolean;
  spacingX: number;
  spacingY: number;
  angle: number;
  fontSize: number;
  opacity: number;
  color: string;
};

export type WatermarkPositionPresetConfig = {
  id: WatermarkPositionPreset;
  xPercent: number;
  yPercent: number;
};

export const DEFAULT_TEXT_WATERMARK_SETTINGS: TextWatermarkSettings = {
  text: 'Watermark',
  xPercent: 50,
  yPercent: 50,
  repeat: false,
  spacingX: 260,
  spacingY: 180,
  angle: -28,
  fontSize: 64,
  opacity: 0.48,
  color: '#ffffff'
};

export const WATERMARK_POSITION_PRESETS: WatermarkPositionPresetConfig[] = [
  { id: 'top-left', xPercent: 18, yPercent: 16 },
  { id: 'top-right', xPercent: 82, yPercent: 16 },
  { id: 'center', xPercent: 50, yPercent: 50 },
  { id: 'bottom-left', xPercent: 18, yPercent: 84 },
  { id: 'bottom-right', xPercent: 82, yPercent: 84 }
];

export function areWatermarkSettingsEqual(left: TextWatermarkSettings, right: TextWatermarkSettings) {
  return (
    left.text === right.text &&
    left.xPercent === right.xPercent &&
    left.yPercent === right.yPercent &&
    left.repeat === right.repeat &&
    left.spacingX === right.spacingX &&
    left.spacingY === right.spacingY &&
    left.angle === right.angle &&
    left.fontSize === right.fontSize &&
    left.opacity === right.opacity &&
    left.color === right.color
  );
}
