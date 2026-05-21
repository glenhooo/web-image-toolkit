import { createExportSurface } from '../../shared/image/exportSurface';
import { resolveExportFormat } from '../../shared/image/exportFormats';
import type { AcceptedImageMime, ExportRequestKind, ImageSession } from '../../shared/image/types';
import { getStitchLayout } from './state/stitchMath';
import type { StitchCrop, StitchDirection } from './state/stitchTypes';

type RenderStitchItem = {
  session: ImageSession;
  crop: StitchCrop;
  sourceImage?: CanvasImageSource;
};

type RenderStitchExportInput = {
  items: RenderStitchItem[];
  direction: StitchDirection;
  format: ExportRequestKind;
  quality?: number;
};

type RenderStitchExportResult = {
  blob: Blob;
  mimeType: AcceptedImageMime;
};

export async function renderStitchExport({
  items,
  direction,
  format,
  quality
}: RenderStitchExportInput): Promise<RenderStitchExportResult> {
  if (items.length === 0) {
    throw new Error('At least one image is required for stitch export.');
  }

  const firstSession = items[0].session;
  const layout = getStitchLayout(
    items.map((item, index) => ({
      id: String(index),
      sourceSize: item.session.naturalSize,
      crop: item.crop
    })),
    direction
  );
  const resolvedFormat = resolveExportFormat(format, firstSession.mimeType, firstSession.capabilities.supportedExportMimes);
  const outputSurface = createExportSurface(layout.width, layout.height, firstSession.capabilities);

  try {
    const outputContext = outputSurface.context;

    if (resolvedFormat.mime === 'image/jpeg') {
      outputContext.fillStyle = '#ffffff';
      outputContext.fillRect(0, 0, layout.width, layout.height);
    }

    layout.items.forEach((layoutItem, index) => {
      const item = items[index];

      outputContext.drawImage(
        item.sourceImage ?? item.session.resource.image,
        layoutItem.sourceRect.x,
        layoutItem.sourceRect.y,
        layoutItem.sourceRect.width,
        layoutItem.sourceRect.height,
        layoutItem.targetRect.x,
        layoutItem.targetRect.y,
        layoutItem.targetRect.width,
        layoutItem.targetRect.height
      );
    });

    const blob = await outputSurface.toBlob(resolvedFormat.mime, quality ?? resolvedFormat.quality);

    return {
      blob,
      mimeType: resolvedFormat.mime
    };
  } finally {
    outputSurface.dispose();
  }
}
