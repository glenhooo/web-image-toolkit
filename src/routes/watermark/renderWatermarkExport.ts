import { createExportSurface } from '../../shared/image/exportSurface';
import { resolveExportFormat } from '../../shared/image/exportFormats';
import type { AcceptedImageMime, ExportRequestKind, ImageCapabilities, ImageSession, ImageSize } from '../../shared/image/types';
import type { TextWatermarkSettings } from './state/watermarkTypes';

type SurfaceContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type CreateSurface = (width: number, height: number, capabilities: ImageCapabilities) => ReturnType<typeof createExportSurface>;

type RenderWatermarkExportInput = {
  session: ImageSession;
  settings: TextWatermarkSettings;
  format: ExportRequestKind;
  quality?: number;
  sourceImage?: CanvasImageSource;
  createSurfaceOverride?: CreateSurface;
};

type RenderWatermarkExportResult = {
  blob: Blob;
  mimeType: AcceptedImageMime;
};

const MIN_SPACING = 24;
const MAX_SPACING = 4096;
const MIN_FONT_SIZE = 1;
const MAX_FONT_SIZE = 1024;
const MIN_ANGLE = -180;
const MAX_ANGLE = 180;
const MAX_REPEAT_DRAWS = 4000;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function readFiniteNumber(value: number, fallback: number) {
  return Number.isFinite(value) ? value : fallback;
}

function normalizeSettings(settings: TextWatermarkSettings): TextWatermarkSettings {
  return {
    text: settings.text.trim(),
    xPercent: clamp(readFiniteNumber(settings.xPercent, 50), 0, 100),
    yPercent: clamp(readFiniteNumber(settings.yPercent, 50), 0, 100),
    repeat: settings.repeat,
    spacingX: clamp(readFiniteNumber(settings.spacingX, 260), MIN_SPACING, MAX_SPACING),
    spacingY: clamp(readFiniteNumber(settings.spacingY, 180), MIN_SPACING, MAX_SPACING),
    angle: clamp(readFiniteNumber(settings.angle, 0), MIN_ANGLE, MAX_ANGLE),
    fontSize: clamp(readFiniteNumber(settings.fontSize, 64), MIN_FONT_SIZE, MAX_FONT_SIZE),
    opacity: clamp(readFiniteNumber(settings.opacity, 0.5), 0, 1),
    color: settings.color || '#ffffff'
  };
}

function configureTextContext(context: SurfaceContext, settings: TextWatermarkSettings) {
  context.globalAlpha = settings.opacity;
  context.fillStyle = settings.color;
  context.font = `700 ${settings.fontSize}px "IBM Plex Sans", Arial, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.shadowColor = 'rgba(0, 0, 0, 0.28)';
  context.shadowBlur = Math.max(1, settings.fontSize * 0.08);
  context.shadowOffsetX = 0;
  context.shadowOffsetY = Math.max(1, settings.fontSize * 0.035);
}

function drawTextAt(context: SurfaceContext, text: string, x: number, y: number, radians: number) {
  context.save();
  context.translate(x, y);
  context.rotate(radians);
  context.fillText(text, 0, 0);
  context.restore();
}

function drawRepeatedText(context: SurfaceContext, sourceSize: ImageSize, settings: TextWatermarkSettings, radians: number) {
  const originX = sourceSize.width * (settings.xPercent / 100);
  const originY = sourceSize.height * (settings.yPercent / 100);
  const columnsBefore = Math.ceil(originX / settings.spacingX) + 1;
  const rowsBefore = Math.ceil(originY / settings.spacingY) + 1;
  const startX = originX - columnsBefore * settings.spacingX;
  const startY = originY - rowsBefore * settings.spacingY;
  const endX = sourceSize.width + settings.spacingX;
  const endY = sourceSize.height + settings.spacingY;
  let drawCount = 0;

  for (let y = startY; y <= endY && drawCount < MAX_REPEAT_DRAWS; y += settings.spacingY) {
    for (let x = startX; x <= endX && drawCount < MAX_REPEAT_DRAWS; x += settings.spacingX) {
      drawTextAt(context, settings.text, x, y, radians);
      drawCount += 1;
    }
  }
}

export function drawTextWatermark(context: SurfaceContext, sourceSize: ImageSize, rawSettings: TextWatermarkSettings) {
  const settings = normalizeSettings(rawSettings);

  if (!settings.text) {
    return;
  }

  const radians = (settings.angle * Math.PI) / 180;

  context.save();
  configureTextContext(context, settings);

  if (settings.repeat) {
    drawRepeatedText(context, sourceSize, settings, radians);
  } else {
    drawTextAt(context, settings.text, sourceSize.width * (settings.xPercent / 100), sourceSize.height * (settings.yPercent / 100), radians);
  }

  context.restore();
}

export async function renderWatermarkExport({
  session,
  settings,
  format,
  quality,
  sourceImage = session.resource.image,
  createSurfaceOverride
}: RenderWatermarkExportInput): Promise<RenderWatermarkExportResult> {
  const createSurface = createSurfaceOverride ?? createExportSurface;
  const outputSurface = createSurface(session.naturalSize.width, session.naturalSize.height, session.capabilities);
  const resolvedFormat = resolveExportFormat(format, session.mimeType, session.capabilities.supportedExportMimes);

  try {
    outputSurface.context.drawImage(sourceImage, 0, 0, session.naturalSize.width, session.naturalSize.height);
    drawTextWatermark(outputSurface.context, session.naturalSize, settings);

    const blob = await outputSurface.toBlob(resolvedFormat.mime, quality ?? resolvedFormat.quality);

    return {
      blob,
      mimeType: resolvedFormat.mime
    };
  } finally {
    outputSurface.dispose();
  }
}
