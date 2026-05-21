import type { RedactEffect } from "./state/redactTypes";

type PreviewEffectStyle = {
  fill: string;
  stroke: string;
};

export const BLUR_RADIUS = 28;
export const BLUR_OBSCURE_FILL = "rgba(15, 23, 42, 0.80)";
export const BLUR_FALLBACK_FILL = "rgba(17, 24, 39, 0.80)";

const PREVIEW_EFFECT_STYLES: Record<RedactEffect, PreviewEffectStyle> = {
  blur: {
    fill: "rgba(15, 23, 42, 0.80)",
    stroke: "#f8fafc",
  },
  mosaic: {
    fill: "rgba(229, 235, 244, 0.30)",
    stroke: "#d7e0ec",
  },
};

export function getPreviewEffectStyle(
  effect: RedactEffect,
): PreviewEffectStyle {
  return PREVIEW_EFFECT_STYLES[effect];
}
