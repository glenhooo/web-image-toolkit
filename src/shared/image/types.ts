export type AcceptedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';
export const ACCEPTED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const satisfies readonly AcceptedImageMime[];

export type ExportRequestKind = 'original' | 'png' | 'webp';
export const EXPORT_MIME_CANDIDATES = ACCEPTED_IMAGE_MIMES;
export const LOSSY_IMAGE_MIMES = ['image/jpeg', 'image/webp'] as const satisfies readonly AcceptedImageMime[];
export const DEFAULT_LOSSY_EXPORT_QUALITY = 0.92;

export type FileValidationResult =
  | {
      ok: true;
    }
  | {
      ok: false;
      code: 'unsupported-type';
      message: string;
    };

export type ImageCapabilities = {
  exportSurfaceKind: 'offscreen' | 'html-canvas';
  canUseCreateImageBitmap: boolean;
  supportedExportMimes: AcceptedImageMime[];
  maxCanvasSide: number;
  maxCanvasArea: number;
};

export type ImageSize = {
  width: number;
  height: number;
};

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type DecodedImageResource = {
  image: HTMLImageElement;
  objectUrl: string;
  orientation: number;
  naturalSize: ImageSize;
};

export type ImageSession = {
  file: File;
  mimeType: string;
  naturalSize: ImageSize;
  orientation: number;
  capabilities: ImageCapabilities;
  resource: DecodedImageResource;
  close: () => void;
};

export type ExportSurface = {
  kind: ImageCapabilities['exportSurfaceKind'];
  canvas: HTMLCanvasElement | OffscreenCanvas;
  context: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  toBlob: (type?: string, quality?: number) => Promise<Blob>;
  dispose: () => void;
};
