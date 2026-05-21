import { mapRectFromPreviewToSource } from '../../../shared/image/coordinateMath';
import type {
  RedactBrushStroke,
  RedactExportBrushStroke,
  RedactExportObject,
  RedactExportRectangle,
  RedactNormalizeGeometry,
  RedactObject,
  RedactPoint,
  RedactRectangle
} from './redactTypes';

function assertFinitePositiveSize(size: { width: number; height: number }, label: string) {
  if (!Number.isFinite(size.width) || !Number.isFinite(size.height) || size.width <= 0 || size.height <= 0) {
    throw new Error(`${label} dimensions must be greater than zero.`);
  }
}

function assertFinitePoint(point: RedactPoint, label: string) {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new Error(`${label} coordinates must be finite numbers.`);
  }
}

function assertBrushStroke(stroke: RedactBrushStroke) {
  if (!Number.isFinite(stroke.width) || stroke.width <= 0) {
    throw new Error('Brush width must be greater than zero.');
  }

  if (stroke.points.length === 0) {
    throw new Error('Brush stroke must contain at least one point.');
  }

  stroke.points.forEach((point, index) => assertFinitePoint(point, `Brush point ${index + 1}`));
}

function assertRectangle(rectangle: RedactRectangle) {
  if (!Number.isFinite(rectangle.width) || !Number.isFinite(rectangle.height) || rectangle.width <= 0 || rectangle.height <= 0) {
    throw new Error('Rectangle dimensions must be greater than zero.');
  }
}

function getScale({ previewSize, sourceSize }: RedactNormalizeGeometry) {
  assertFinitePositiveSize(previewSize, 'Preview');
  assertFinitePositiveSize(sourceSize, 'Source');

  return {
    scaleX: sourceSize.width / previewSize.width,
    scaleY: sourceSize.height / previewSize.height
  };
}

export function normalizeRectangleForExport(args: {
  rectangle: RedactRectangle;
} & RedactNormalizeGeometry): RedactExportRectangle {
  assertRectangle(args.rectangle);

  const sourceRect = mapRectFromPreviewToSource(
    {
      x: args.rectangle.x,
      y: args.rectangle.y,
      width: args.rectangle.width,
      height: args.rectangle.height
    },
    args.previewSize,
    args.sourceSize
  );

  return {
    id: args.rectangle.id,
    kind: 'rectangle',
    effect: args.rectangle.effect,
    ...sourceRect
  };
}

export function normalizeBrushForExport(args: {
  stroke: RedactBrushStroke;
} & RedactNormalizeGeometry): RedactExportBrushStroke {
  assertBrushStroke(args.stroke);

  const { scaleX, scaleY } = getScale(args);
  const strokeScale = (scaleX + scaleY) / 2;

  return {
    id: args.stroke.id,
    kind: 'brush',
    effect: args.stroke.effect,
    width: args.stroke.width * strokeScale,
    points: args.stroke.points.map((point) => ({
      x: point.x * scaleX,
      y: point.y * scaleY
    }))
  };
}

export function normalizeRedactObjectsForExport(args: {
  objects: RedactObject[];
} & RedactNormalizeGeometry): RedactExportObject[] {
  return args.objects.map((object) =>
    object.kind === 'rectangle'
      ? normalizeRectangleForExport({
          rectangle: object,
          previewSize: args.previewSize,
          sourceSize: args.sourceSize
        })
      : normalizeBrushForExport({
          stroke: object,
          previewSize: args.previewSize,
          sourceSize: args.sourceSize
        })
  );
}
