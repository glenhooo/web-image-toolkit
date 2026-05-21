import { DEFAULT_LOSSY_EXPORT_QUALITY, LOSSY_IMAGE_MIMES } from './types';
import type { AcceptedImageMime, ExportRequestKind } from './types';

export type ResolvedExportFormat = {
  mime: AcceptedImageMime;
  quality?: number;
};

const lossyMimes = new Set<AcceptedImageMime>(LOSSY_IMAGE_MIMES);

export function resolveExportFormat(
  requestKind: ExportRequestKind,
  sourceMime: string | undefined,
  supportedMimes: readonly AcceptedImageMime[]
): ResolvedExportFormat {
  if (requestKind === 'png') {
    return { mime: 'image/png' };
  }

  if (requestKind === 'webp') {
    if (!supportedMimes.includes('image/webp')) {
      return { mime: 'image/png' };
    }

    return { mime: 'image/webp', quality: DEFAULT_LOSSY_EXPORT_QUALITY };
  }

  if (sourceMime && supportedMimes.includes(sourceMime as AcceptedImageMime)) {
    const mime = sourceMime as AcceptedImageMime;
    return lossyMimes.has(mime) ? { mime, quality: DEFAULT_LOSSY_EXPORT_QUALITY } : { mime };
  }

  return { mime: 'image/png' };
}
