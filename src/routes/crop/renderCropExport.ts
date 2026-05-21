import { createExportSurface } from '../../shared/image/exportSurface';
import { resolveExportFormat } from '../../shared/image/exportFormats';
import type { AcceptedImageMime, ExportRequestKind, ImageSession } from '../../shared/image/types';
import type { CropExportRect } from './state/cropTypes';

type RenderCropExportInput = {
  session: ImageSession;
  exportRect: CropExportRect;
  format: ExportRequestKind;
  quality?: number;
  sourceImage?: CanvasImageSource;
};

type RenderCropExportResult = {
  blob: Blob;
  mimeType: AcceptedImageMime;
};

function getTransformedSourceDimensions(session: ImageSession, rotation: CropExportRect['rotation']) {
  const { width, height } = session.naturalSize;

  return rotation === 90 || rotation === 270
    ? { width: height, height: width }
    : { width, height };
}

function hasTransform(exportRect: CropExportRect) {
  return exportRect.rotation !== 0 || exportRect.flipX || exportRect.flipY;
}

export async function renderCropExport({
  session,
  exportRect,
  format,
  quality,
  sourceImage = session.resource.image
}: RenderCropExportInput): Promise<RenderCropExportResult> {
  const { sourceRect, rotation, flipX, flipY } = exportRect;
  const outputWidth = Math.round(sourceRect.width);
  const outputHeight = Math.round(sourceRect.height);
  const outputSurface = createExportSurface(outputWidth, outputHeight, session.capabilities);
  const transformedDimensions = getTransformedSourceDimensions(session, rotation);
  const resolvedFormat = resolveExportFormat(format, session.mimeType, session.capabilities.supportedExportMimes);
  let transformedSurface: ReturnType<typeof createExportSurface> | null = null;

  try {
    const outputContext = outputSurface.context;

    if (hasTransform(exportRect)) {
      transformedSurface = createExportSurface(transformedDimensions.width, transformedDimensions.height, session.capabilities);
      const transformedContext = transformedSurface.context;

      transformedContext.save();
      transformedContext.translate(transformedDimensions.width / 2, transformedDimensions.height / 2);
      transformedContext.rotate((rotation * Math.PI) / 180);
      transformedContext.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      transformedContext.drawImage(
        sourceImage,
        -session.naturalSize.width / 2,
        -session.naturalSize.height / 2,
        session.naturalSize.width,
        session.naturalSize.height
      );
      transformedContext.restore();

      outputContext.drawImage(
        transformedSurface.canvas,
        sourceRect.x,
        sourceRect.y,
        sourceRect.width,
        sourceRect.height,
        0,
        0,
        outputWidth,
        outputHeight
      );
    } else {
      outputContext.drawImage(
        sourceImage,
        sourceRect.x,
        sourceRect.y,
        sourceRect.width,
        sourceRect.height,
        0,
        0,
        outputWidth,
        outputHeight
      );
    }

    const blob = await outputSurface.toBlob(resolvedFormat.mime, quality ?? resolvedFormat.quality);

    return {
      blob,
      mimeType: resolvedFormat.mime
    };
  } finally {
    transformedSurface?.dispose();
    outputSurface.dispose();
  }
}
