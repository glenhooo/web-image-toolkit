import { createExportSurface } from '../../shared/image/exportSurface';
import { resolveExportFormat } from '../../shared/image/exportFormats';
import type {
  AcceptedImageMime,
  ExportRequestKind,
  ExportSurface,
  ImageCapabilities,
  ImageSession,
  ImageSize,
  Rect
} from '../../shared/image/types';
import { BLUR_FALLBACK_FILL, BLUR_OBSCURE_FILL, BLUR_RADIUS } from './redactEffectConfig';
import type { RedactExportBrushStroke, RedactExportObject, RedactExportRectangle } from './state/redactTypes';

type RenderRedactExportInput = {
  session: ImageSession;
  instructions: RedactExportObject[];
  format: ExportRequestKind;
  quality?: number;
  sourceImage?: CanvasImageSource;
  createSurfaceOverride?: CreateSurface;
};

type RenderRedactExportResult = {
  blob: Blob;
  mimeType: AcceptedImageMime;
};

type CreateSurface = (width: number, height: number, capabilities: ImageCapabilities) => ExportSurface;
type SurfaceContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type DrawMask = (context: SurfaceContext, bounds: Rect) => void;
type DrawEffect = (context: SurfaceContext, bounds: Rect) => void;

const MOSAIC_CELL_SIZE = 16;
const FULL_CIRCLE = Math.PI * 2;

function asCanvasImageSource(canvas: HTMLCanvasElement | OffscreenCanvas): CanvasImageSource {
  return canvas as CanvasImageSource;
}

function toWholePixelBounds(bounds: Rect, sourceSize: ImageSize): Rect | null {
  const x = Math.max(0, Math.floor(bounds.x));
  const y = Math.max(0, Math.floor(bounds.y));
  const right = Math.min(sourceSize.width, Math.ceil(bounds.x + bounds.width));
  const bottom = Math.min(sourceSize.height, Math.ceil(bounds.y + bounds.height));
  const width = right - x;
  const height = bottom - y;

  if (width <= 0 || height <= 0) {
    return null;
  }

  return { x, y, width, height };
}

function getRectangleBounds(rectangle: RedactExportRectangle, sourceSize: ImageSize, padding = 0) {
  return toWholePixelBounds(
    {
      x: rectangle.x - padding,
      y: rectangle.y - padding,
      width: rectangle.width + padding * 2,
      height: rectangle.height + padding * 2
    },
    sourceSize
  );
}

function getBrushBounds(stroke: RedactExportBrushStroke, sourceSize: ImageSize, padding = 0) {
  if (stroke.width <= 0 || stroke.points.length === 0) {
    return null;
  }

  const halfWidth = stroke.width / 2 + padding;
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  stroke.points.forEach((point) => {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  });

  minX -= halfWidth;
  minY -= halfWidth;
  maxX += halfWidth;
  maxY += halfWidth;

  return toWholePixelBounds(
    {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    },
    sourceSize
  );
}

function drawRectangleMask(context: SurfaceContext, rectangle: RedactExportRectangle, bounds: Rect) {
  context.fillStyle = '#000';
  context.fillRect(rectangle.x - bounds.x, rectangle.y - bounds.y, rectangle.width, rectangle.height);
}

function drawBrushMask(context: SurfaceContext, stroke: RedactExportBrushStroke, bounds: Rect) {
  const [firstPoint] = stroke.points;

  if (!firstPoint) {
    return;
  }

  context.fillStyle = '#000';
  context.strokeStyle = '#000';
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.lineWidth = stroke.width;
  context.beginPath();

  if (stroke.points.length === 1) {
    context.arc(firstPoint.x - bounds.x, firstPoint.y - bounds.y, stroke.width / 2, 0, FULL_CIRCLE);
    context.fill();
    return;
  }

  context.moveTo(firstPoint.x - bounds.x, firstPoint.y - bounds.y);
  stroke.points.slice(1).forEach((point) => context.lineTo(point.x - bounds.x, point.y - bounds.y));
  context.stroke();
}

function applyMask(effectSurface: ExportSurface, maskSurface: ExportSurface) {
  effectSurface.context.save();
  effectSurface.context.globalCompositeOperation = 'destination-in';
  effectSurface.context.drawImage(asCanvasImageSource(maskSurface.canvas), 0, 0);
  effectSurface.context.restore();
}

function supportsCanvasFilter(context: SurfaceContext) {
  if (!('filter' in context)) {
    return false;
  }

  const nextFilter = `blur(${BLUR_RADIUS}px)`;
  const previousFilter = context.filter;

  try {
    context.filter = nextFilter;
    const supported = context.filter === nextFilter;
    context.filter = previousFilter;
    return supported;
  } catch {
    return false;
  }
}

function applyMaskedEffect(args: {
  bounds: Rect;
  capabilities: ImageCapabilities;
  createSurface: CreateSurface;
  outputSurface: ExportSurface;
  drawEffect: DrawEffect;
  drawMask: DrawMask;
}) {
  let effectSurface: ExportSurface | null = null;
  let maskSurface: ExportSurface | null = null;

  try {
    effectSurface = args.createSurface(args.bounds.width, args.bounds.height, args.capabilities);
    maskSurface = args.createSurface(args.bounds.width, args.bounds.height, args.capabilities);
    args.drawEffect(effectSurface.context, args.bounds);
    args.drawMask(maskSurface.context, args.bounds);
    applyMask(effectSurface, maskSurface);
    args.outputSurface.context.drawImage(asCanvasImageSource(effectSurface.canvas), args.bounds.x, args.bounds.y);
  } finally {
    maskSurface?.dispose();
    effectSurface?.dispose();
  }
}

function applyBlur(args: {
  bounds: Rect;
  capabilities: ImageCapabilities;
  createSurface: CreateSurface;
  outputSurface: ExportSurface;
  drawMask: DrawMask;
}) {
  applyMaskedEffect({
    ...args,
    drawEffect: (context, bounds) => {
      context.save();
      if (supportsCanvasFilter(context)) {
        context.filter = `blur(${BLUR_RADIUS}px)`;
        context.drawImage(
          asCanvasImageSource(args.outputSurface.canvas),
          bounds.x,
          bounds.y,
          bounds.width,
          bounds.height,
          0,
          0,
          bounds.width,
          bounds.height
        );
        context.filter = 'none';
        context.fillStyle = BLUR_OBSCURE_FILL;
        context.fillRect(0, 0, bounds.width, bounds.height);
      } else {
        context.fillStyle = BLUR_FALLBACK_FILL;
        context.fillRect(0, 0, bounds.width, bounds.height);
      }
      context.restore();
    }
  });
}

function applyMosaic(args: {
  bounds: Rect;
  capabilities: ImageCapabilities;
  createSurface: CreateSurface;
  outputSurface: ExportSurface;
  drawMask: DrawMask;
}) {
  const tinyWidth = Math.max(1, Math.ceil(args.bounds.width / MOSAIC_CELL_SIZE));
  const tinyHeight = Math.max(1, Math.ceil(args.bounds.height / MOSAIC_CELL_SIZE));
  let tinySurface: ExportSurface | null = null;

  applyMaskedEffect({
    ...args,
    drawEffect: (context, bounds) => {
      tinySurface = args.createSurface(tinyWidth, tinyHeight, args.capabilities);

      try {
        tinySurface.context.drawImage(
          asCanvasImageSource(args.outputSurface.canvas),
          bounds.x,
          bounds.y,
          bounds.width,
          bounds.height,
          0,
          0,
          tinyWidth,
          tinyHeight
        );

        context.save();
        context.imageSmoothingEnabled = false;
        context.drawImage(asCanvasImageSource(tinySurface.canvas), 0, 0, tinyWidth, tinyHeight, 0, 0, bounds.width, bounds.height);
        context.restore();
      } finally {
        tinySurface.dispose();
      }
    }
  });
}

function applyRectangleInstruction(args: {
  rectangle: RedactExportRectangle;
  sourceSize: ImageSize;
  outputSurface: ExportSurface;
  capabilities: ImageCapabilities;
  createSurface: CreateSurface;
}) {
  const bounds = getRectangleBounds(args.rectangle, args.sourceSize, args.rectangle.effect === 'blur' ? BLUR_RADIUS : 0);

  if (!bounds) {
    return;
  }

  const effectArgs = {
    bounds,
    capabilities: args.capabilities,
    createSurface: args.createSurface,
    outputSurface: args.outputSurface,
    drawMask: (context: SurfaceContext, currentBounds: Rect) => drawRectangleMask(context, args.rectangle, currentBounds)
  };

  if (args.rectangle.effect === 'blur') {
    applyBlur(effectArgs);
  } else {
    applyMosaic(effectArgs);
  }
}

function applyBrushInstruction(args: {
  stroke: RedactExportBrushStroke;
  sourceSize: ImageSize;
  outputSurface: ExportSurface;
  capabilities: ImageCapabilities;
  createSurface: CreateSurface;
}) {
  const bounds = getBrushBounds(args.stroke, args.sourceSize, args.stroke.effect === 'blur' ? BLUR_RADIUS : 0);

  if (!bounds) {
    return;
  }

  const effectArgs = {
    bounds,
    capabilities: args.capabilities,
    createSurface: args.createSurface,
    outputSurface: args.outputSurface,
    drawMask: (context: SurfaceContext, currentBounds: Rect) => drawBrushMask(context, args.stroke, currentBounds)
  };

  if (args.stroke.effect === 'blur') {
    applyBlur(effectArgs);
  } else {
    applyMosaic(effectArgs);
  }
}

function replayInstruction(args: {
  instruction: RedactExportObject;
  sourceSize: ImageSize;
  outputSurface: ExportSurface;
  capabilities: ImageCapabilities;
  createSurface: CreateSurface;
}) {
  if (args.instruction.kind === 'rectangle') {
    applyRectangleInstruction({
      rectangle: args.instruction,
      sourceSize: args.sourceSize,
      outputSurface: args.outputSurface,
      capabilities: args.capabilities,
      createSurface: args.createSurface
    });
    return;
  }

  applyBrushInstruction({
    stroke: args.instruction,
    sourceSize: args.sourceSize,
    outputSurface: args.outputSurface,
    capabilities: args.capabilities,
    createSurface: args.createSurface
  });
}

export async function renderRedactExport({
  session,
  instructions,
  format,
  quality,
  sourceImage = session.resource.image,
  createSurfaceOverride
}: RenderRedactExportInput): Promise<RenderRedactExportResult> {
  const createSurface = createSurfaceOverride ?? createExportSurface;
  const outputSurface = createSurface(session.naturalSize.width, session.naturalSize.height, session.capabilities);
  const resolvedFormat = resolveExportFormat(format, session.mimeType, session.capabilities.supportedExportMimes);

  try {
    outputSurface.context.drawImage(sourceImage, 0, 0, session.naturalSize.width, session.naturalSize.height);

    instructions.forEach((instruction) =>
      replayInstruction({
        instruction,
        sourceSize: session.naturalSize,
        outputSurface,
        capabilities: session.capabilities,
        createSurface
      })
    );

    const blob = await outputSurface.toBlob(resolvedFormat.mime, quality ?? resolvedFormat.quality);

    return {
      blob,
      mimeType: resolvedFormat.mime
    };
  } finally {
    outputSurface.dispose();
  }
}
