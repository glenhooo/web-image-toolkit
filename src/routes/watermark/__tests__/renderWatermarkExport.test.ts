import { vi } from 'vitest';
import type { ExportSurface, ImageCapabilities, ImageSession } from '../../../shared/image/types';
import { renderWatermarkExport } from '../renderWatermarkExport';
import type { TextWatermarkSettings } from '../state/watermarkTypes';

const mockCapabilities: ImageCapabilities = {
  exportSurfaceKind: 'html-canvas',
  canUseCreateImageBitmap: false,
  supportedExportMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxCanvasSide: 4096,
  maxCanvasArea: 16_777_216
};

function createContext(canvas: unknown) {
  return {
    canvas,
    drawImage: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillText: vi.fn(),
    globalAlpha: 1,
    fillStyle: '',
    font: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0
  } as unknown as CanvasRenderingContext2D;
}

function createSession(): ImageSession {
  const file = new File(['image'], 'source.jpg', { type: 'image/jpeg' });

  return {
    file,
    mimeType: 'image/jpeg',
    naturalSize: { width: 1000, height: 500 },
    orientation: 1,
    capabilities: mockCapabilities,
    resource: {
      image: document.createElement('img'),
      objectUrl: 'blob:watermark-test',
      orientation: 1,
      naturalSize: { width: 1000, height: 500 }
    },
    close: vi.fn()
  };
}

function createSurfaceFactory() {
  const surfaces: ExportSurface[] = [];
  const toBlob = vi.fn(async (type?: string) => new Blob(['watermark'], { type }));

  const createSurface = vi.fn((width: number, height: number) => {
    const canvas = { width, height };
    const surface = {
      kind: 'html-canvas',
      canvas,
      context: createContext(canvas),
      toBlob,
      dispose: vi.fn()
    } as unknown as ExportSurface;

    surfaces.push(surface);

    return surface;
  });

  return { createSurface, surfaces, toBlob };
}

const baseSettings: TextWatermarkSettings = {
  text: 'CONFIDENTIAL',
  xPercent: 50,
  yPercent: 25,
  repeat: false,
  spacingX: 500,
  spacingY: 250,
  angle: -30,
  fontSize: 80,
  opacity: 0.4,
  color: '#ffffff'
};

describe('renderWatermarkExport', () => {
  it('draws a single rotated text watermark on original pixels', async () => {
    const sourceImage = document.createElement('img');
    const { createSurface, surfaces, toBlob } = createSurfaceFactory();

    const result = await renderWatermarkExport({
      session: createSession(),
      settings: baseSettings,
      format: 'png',
      sourceImage,
      createSurfaceOverride: createSurface
    });

    const context = surfaces[0].context as unknown as ReturnType<typeof createContext>;
    expect(result.mimeType).toBe('image/png');
    expect(context.drawImage).toHaveBeenCalledWith(sourceImage, 0, 0, 1000, 500);
    expect(context.translate).toHaveBeenCalledWith(500, 125);
    expect(context.rotate).toHaveBeenCalledWith((-30 * Math.PI) / 180);
    expect(context.fillText).toHaveBeenCalledWith('CONFIDENTIAL', 0, 0);
    expect(toBlob).toHaveBeenCalledWith('image/png', undefined);
  });

  it('tiles repeated text watermarks using the configured spacing', async () => {
    const { createSurface, surfaces } = createSurfaceFactory();

    await renderWatermarkExport({
      session: createSession(),
      settings: {
        ...baseSettings,
        repeat: true,
        xPercent: 50,
        yPercent: 50,
        angle: 20
      },
      format: 'webp',
      createSurfaceOverride: createSurface
    });

    const context = surfaces[0].context as unknown as ReturnType<typeof createContext>;
    expect(context.fillText).toHaveBeenCalledWith('CONFIDENTIAL', 0, 0);
    expect(context.fillText).toHaveBeenCalledTimes(25);
    expect(context.translate).toHaveBeenCalledWith(0, 0);
    expect(context.translate).toHaveBeenCalledWith(500, 250);
  });
});
