import { createExportSurface } from '../exportSurface';

function readBlobAsText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob.'));
    reader.readAsText(blob);
  });
}

describe('createExportSurface', () => {
  const originalOffscreenCanvas = globalThis.OffscreenCanvas;
  const originalCreateElement = document.createElement.bind(document);

  afterEach(() => {
    if (originalOffscreenCanvas === undefined) {
      delete (globalThis as typeof globalThis & { OffscreenCanvas?: typeof OffscreenCanvas }).OffscreenCanvas;
    } else {
      globalThis.OffscreenCanvas = originalOffscreenCanvas;
    }

    document.createElement = originalCreateElement;
    vi.restoreAllMocks();
  });

  it('throws before allocating when dimensions exceed capability limits', () => {
    const createElementSpy = vi.spyOn(document, 'createElement');

    expect(() =>
      createExportSurface(120, 80, {
        exportSurfaceKind: 'html-canvas',
        canUseCreateImageBitmap: false,
        supportedExportMimes: ['image/png'],
        maxCanvasSide: 100,
        maxCanvasArea: 100 * 100
      })
    ).toThrow('Export surface exceeds maximum canvas side limit.');

    expect(createElementSpy).not.toHaveBeenCalled();
  });

  it('throws before allocating when dimensions are not finite', () => {
    const createElementSpy = vi.spyOn(document, 'createElement');

    expect(() =>
      createExportSurface(Number.NaN, 80, {
        exportSurfaceKind: 'html-canvas',
        canUseCreateImageBitmap: false,
        supportedExportMimes: ['image/png'],
        maxCanvasSide: 100,
        maxCanvasArea: 100 * 100
      })
    ).toThrow('Export surface dimensions must be finite positive numbers.');

    expect(() =>
      createExportSurface(80, Number.POSITIVE_INFINITY, {
        exportSurfaceKind: 'html-canvas',
        canUseCreateImageBitmap: false,
        supportedExportMimes: ['image/png'],
        maxCanvasSide: 100,
        maxCanvasArea: 100 * 100
      })
    ).toThrow('Export surface dimensions must be finite positive numbers.');

    expect(createElementSpy).not.toHaveBeenCalled();
  });

  it('throws before allocating when dimensions are fractional pixels', () => {
    const createElementSpy = vi.spyOn(document, 'createElement');

    expect(() =>
      createExportSurface(20.5, 10, {
        exportSurfaceKind: 'html-canvas',
        canUseCreateImageBitmap: false,
        supportedExportMimes: ['image/png'],
        maxCanvasSide: 100,
        maxCanvasArea: 100 * 100
      })
    ).toThrow('Export surface dimensions must be whole pixels.');

    expect(createElementSpy).not.toHaveBeenCalled();
  });

  it('creates an html canvas surface and falls back to data URL encoding when toBlob is unavailable', async () => {
    const context = { clearRect: vi.fn() };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toDataURL: vi.fn(() => 'data:image/png;base64,QUJD')
    } as unknown as HTMLCanvasElement;

    vi.spyOn(document, 'createElement').mockReturnValue(canvas);

    const surface = createExportSurface(20, 10, {
      exportSurfaceKind: 'html-canvas',
      canUseCreateImageBitmap: false,
      supportedExportMimes: ['image/png'],
      maxCanvasSide: 100,
      maxCanvasArea: 100 * 100
    });

    expect(surface.kind).toBe('html-canvas');
    expect(surface.canvas).toBe(canvas);
    expect(surface.context).toBe(context);
    expect(canvas.width).toBe(20);
    expect(canvas.height).toBe(10);

    const blob = await surface.toBlob('image/png', 0.75);

    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('image/png');
    await expect(readBlobAsText(blob)).resolves.toBe('ABC');
    expect(canvas.toDataURL).toHaveBeenCalledWith('image/png', 0.75);

    surface.dispose();
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });

  it('rejects when html canvas toBlob returns null', async () => {
    const context = { clearRect: vi.fn() };
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) => callback(null))
    } as unknown as HTMLCanvasElement;

    vi.spyOn(document, 'createElement').mockReturnValue(canvas);

    const surface = createExportSurface(20, 10, {
      exportSurfaceKind: 'html-canvas',
      canUseCreateImageBitmap: false,
      supportedExportMimes: ['image/png'],
      maxCanvasSide: 100,
      maxCanvasArea: 100 * 100
    });

    await expect(surface.toBlob('image/png')).rejects.toThrow('HTML canvas encoding returned no blob.');
  });

  it('falls back to html canvas when offscreen cannot encode', async () => {
    const context = { clearRect: vi.fn() };

    class OffscreenCanvasMock {
      width: number;
      height: number;

      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }

      getContext(kind: string) {
        return kind === '2d' ? context : null;
      }
    }

    Object.defineProperty(globalThis, 'OffscreenCanvas', {
      configurable: true,
      writable: true,
      value: OffscreenCanvasMock
    });

    const htmlCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) => callback(new Blob(['xyz'], { type: 'image/png' })))
    } as unknown as HTMLCanvasElement;

    const createElementSpy = vi.spyOn(document, 'createElement').mockReturnValue(htmlCanvas);

    const surface = createExportSurface(30, 15, {
      exportSurfaceKind: 'offscreen',
      canUseCreateImageBitmap: true,
      supportedExportMimes: ['image/png'],
      maxCanvasSide: 100,
      maxCanvasArea: 100 * 100
    });

    expect(surface.kind).toBe('html-canvas');
    expect(surface.context).toBe(context);
    expect(createElementSpy).toHaveBeenCalledWith('canvas');

    const blob = await surface.toBlob('image/png');

    expect(blob.type).toBe('image/png');
    await expect(readBlobAsText(blob)).resolves.toBe('xyz');

    surface.dispose();
    expect(htmlCanvas.width).toBe(0);
    expect(htmlCanvas.height).toBe(0);
  });

  it('falls back to html canvas when offscreen construction fails', () => {
    const context = { clearRect: vi.fn() };

    class OffscreenCanvasMock {
      constructor() {
        throw new Error('offscreen allocation failed');
      }
    }

    Object.defineProperty(globalThis, 'OffscreenCanvas', {
      configurable: true,
      writable: true,
      value: OffscreenCanvasMock
    });

    const htmlCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => context),
      toBlob: vi.fn((callback: BlobCallback) => callback(new Blob(['xyz'], { type: 'image/png' })))
    } as unknown as HTMLCanvasElement;

    vi.spyOn(document, 'createElement').mockReturnValue(htmlCanvas);

    const surface = createExportSurface(30, 15, {
      exportSurfaceKind: 'offscreen',
      canUseCreateImageBitmap: true,
      supportedExportMimes: ['image/png'],
      maxCanvasSide: 100,
      maxCanvasArea: 100 * 100
    });

    expect(surface.kind).toBe('html-canvas');
    expect(surface.context).toBe(context);
  });

  it('falls back to html canvas when offscreen has no 2D context', () => {
    const htmlContext = { clearRect: vi.fn() };

    class OffscreenCanvasMock {
      width: number;
      height: number;

      constructor(width: number, height: number) {
        this.width = width;
        this.height = height;
      }

      getContext() {
        return null;
      }

      async convertToBlob() {
        return new Blob(['offscreen'], { type: 'image/png' });
      }
    }

    Object.defineProperty(globalThis, 'OffscreenCanvas', {
      configurable: true,
      writable: true,
      value: OffscreenCanvasMock
    });

    const htmlCanvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => htmlContext),
      toBlob: vi.fn((callback: BlobCallback) => callback(new Blob(['xyz'], { type: 'image/png' })))
    } as unknown as HTMLCanvasElement;

    vi.spyOn(document, 'createElement').mockReturnValue(htmlCanvas);

    const surface = createExportSurface(30, 15, {
      exportSurfaceKind: 'offscreen',
      canUseCreateImageBitmap: true,
      supportedExportMimes: ['image/png'],
      maxCanvasSide: 100,
      maxCanvasArea: 100 * 100
    });

    expect(surface.kind).toBe('html-canvas');
    expect(surface.context).toBe(htmlContext);
  });

  it('throws a clear error when no 2D context is available', () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn(() => null)
    } as unknown as HTMLCanvasElement;

    vi.spyOn(document, 'createElement').mockReturnValue(canvas);

    expect(() =>
      createExportSurface(20, 10, {
        exportSurfaceKind: 'html-canvas',
        canUseCreateImageBitmap: false,
        supportedExportMimes: ['image/png'],
        maxCanvasSide: 100,
        maxCanvasArea: 100 * 100
      })
    ).toThrow('Unable to acquire a 2D rendering context from the HTML canvas.');
  });
});
