import { vi } from 'vitest';
import type { ExportSurface, ImageCapabilities, ImageSession } from '../../../shared/image/types';
import { BLUR_FALLBACK_FILL, BLUR_OBSCURE_FILL } from '../redactEffectConfig';
import type { RedactExportObject } from '../state/redactTypes';
import { renderRedactExport } from '../renderRedactExport';

const capabilities: ImageCapabilities = {
  exportSurfaceKind: 'html-canvas',
  canUseCreateImageBitmap: false,
  supportedExportMimes: ['image/png', 'image/webp'],
  maxCanvasSide: 8192,
  maxCanvasArea: 16_777_216
};

function createContext(canvas: unknown, options: { includeFilter?: boolean } = {}) {
  const context = {
    canvas,
    save: vi.fn(),
    restore: vi.fn(),
    drawImage: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    closePath: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    stroke: vi.fn(),
    fill: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    setLineDash: vi.fn(),
    fillStyle: '#000',
    strokeStyle: '#000',
    lineCap: 'butt',
    lineJoin: 'miter',
    lineWidth: 1,
    imageSmoothingEnabled: true,
    globalCompositeOperation: 'source-over'
  };

  if (options.includeFilter !== false) {
    return {
      ...context,
      filter: 'none'
    } as unknown as CanvasRenderingContext2D;
  }

  return context as unknown as CanvasRenderingContext2D;
}

function createMockSession(): ImageSession {
  const file = new File(['image'], 'source.png', { type: 'image/png' });

  return {
    file,
    mimeType: 'image/png',
    naturalSize: { width: 800, height: 600 },
    orientation: 1,
    capabilities,
    resource: {
      image: document.createElement('img'),
      objectUrl: 'blob:source',
      orientation: 1,
      naturalSize: { width: 800, height: 600 }
    },
    close: vi.fn()
  };
}

function createSurfaceFactory(options: { includeFilter?: boolean } = {}) {
  const surfaces: ExportSurface[] = [];
  const toBlob = vi.fn(async () => new Blob(['x'], { type: 'image/png' }));

  const createSurface = (width: number, height: number): ExportSurface => {
    const canvas = { width, height };
    const context = createContext(canvas, options);
    const surface: ExportSurface = {
      kind: 'html-canvas',
      canvas: canvas as HTMLCanvasElement,
      context,
      toBlob,
      dispose: vi.fn()
    };

    surfaces.push(surface);
    return surface;
  };

  return { createSurface, surfaces, toBlob };
}

describe('renderRedactExport', () => {
  it('requests a blob from the export surface after replaying rectangle and brush instructions', async () => {
    const { createSurface, surfaces, toBlob } = createSurfaceFactory();
    const instructions: RedactExportObject[] = [
      {
        id: 'rect-1',
        kind: 'rectangle',
        effect: 'blur',
        x: 10,
        y: 10,
        width: 100,
        height: 80
      },
      {
        id: 'brush-1',
        kind: 'brush',
        effect: 'mosaic',
        width: 24,
        points: [
          { x: 30, y: 30 },
          { x: 90, y: 90 }
        ]
      }
    ];

    const result = await renderRedactExport({
      session: createMockSession(),
      instructions,
      format: 'png',
      createSurfaceOverride: createSurface
    });

    expect(result.blob.type).toBe('image/png');
    expect(result.mimeType).toBe('image/png');
    expect(surfaces[0].canvas).toMatchObject({ width: 800, height: 600 });
    expect(surfaces[0].context.drawImage).toHaveBeenCalledWith(expect.any(HTMLImageElement), 0, 0, 800, 600);
    expect(toBlob).toHaveBeenCalledWith('image/png', undefined);
    expect(surfaces.length).toBeGreaterThan(1);
    expect(surfaces.every((surface) => vi.mocked(surface.dispose).mock.calls.length === 1)).toBe(true);
  });

  it('uses browser format support and explicit quality when encoding', async () => {
    const { createSurface, toBlob } = createSurfaceFactory();

    const result = await renderRedactExport({
      session: createMockSession(),
      instructions: [],
      format: 'webp',
      quality: 0.8,
      createSurfaceOverride: createSurface
    });

    expect(result.mimeType).toBe('image/webp');
    expect(toBlob).toHaveBeenCalledWith('image/webp', 0.8);
  });

  it('falls back to an opaque fill when canvas filters are unavailable for blur export', async () => {
    const { createSurface, surfaces } = createSurfaceFactory({ includeFilter: false });

    await renderRedactExport({
      session: createMockSession(),
      instructions: [
        {
          id: 'rect-1',
          kind: 'rectangle',
          effect: 'blur',
          x: 20,
          y: 30,
          width: 80,
          height: 60
        }
      ],
      format: 'png',
      createSurfaceOverride: createSurface
    });

    expect('filter' in surfaces[1].context).toBe(false);
    expect(surfaces[1].context.fillStyle).toBe(BLUR_FALLBACK_FILL);
    expect(surfaces[1].context.fillRect).toHaveBeenCalledWith(0, 0, 128, 116);
    expect(vi.mocked(surfaces[1].context.drawImage).mock.calls.every((call) => call.length <= 3)).toBe(true);
  });

  it('adds an obscuring overlay on top of blurred rectangle exports', async () => {
    const { createSurface, surfaces } = createSurfaceFactory();

    await renderRedactExport({
      session: createMockSession(),
      instructions: [
        {
          id: 'rect-1',
          kind: 'rectangle',
          effect: 'blur',
          x: 20,
          y: 30,
          width: 80,
          height: 60
        }
      ],
      format: 'png',
      createSurfaceOverride: createSurface
    });

    expect(surfaces[1].context.filter).toBe('none');
    expect(surfaces[1].context.fillStyle).toBe(BLUR_OBSCURE_FILL);
    expect(surfaces[1].context.fillRect).toHaveBeenCalledWith(0, 0, 128, 116);
  });

  it('disposes already-created surfaces if a later temporary surface allocation fails', async () => {
    const createdSurfaces: ExportSurface[] = [];
    const createSurface = vi.fn((width: number, height: number) => {
      if (createdSurfaces.length === 2) {
        throw new Error('mask allocation failed');
      }

      const canvas = { width, height };
      const surface: ExportSurface = {
        kind: 'html-canvas',
        canvas: canvas as HTMLCanvasElement,
        context: createContext(canvas),
        toBlob: vi.fn(),
        dispose: vi.fn()
      };

      createdSurfaces.push(surface);
      return surface;
    });

    await expect(
      renderRedactExport({
        session: createMockSession(),
        instructions: [
          {
            id: 'rect-1',
            kind: 'rectangle',
            effect: 'blur',
            x: 10,
            y: 10,
            width: 100,
            height: 80
          }
        ],
        format: 'png',
        createSurfaceOverride: createSurface
      })
    ).rejects.toThrow('mask allocation failed');

    expect(createdSurfaces).toHaveLength(2);
    expect(createdSurfaces[0].dispose).toHaveBeenCalledTimes(1);
    expect(createdSurfaces[1].dispose).toHaveBeenCalledTimes(1);
  });

  it('handles long brush strokes without spreading points into Math min/max', async () => {
    const { createSurface } = createSurfaceFactory();
    const points = Array.from({ length: 200_000 }, (_, index) => ({
      x: index % 800,
      y: index % 600
    }));

    await expect(
      renderRedactExport({
        session: createMockSession(),
        instructions: [
          {
            id: 'brush-long',
            kind: 'brush',
            effect: 'mosaic',
            width: 18,
            points
          }
        ],
        format: 'png',
        createSurfaceOverride: createSurface
      })
    ).resolves.toMatchObject({ mimeType: 'image/png' });
  });
});
