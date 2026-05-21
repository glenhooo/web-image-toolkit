import * as canvasLimits from '../canvasLimits';
import { detectImageCapabilities } from '../capabilities';

function mockHtmlCanvasProbe() {
  vi.spyOn(document, 'createElement').mockReturnValue({
    toDataURL: (mime?: string) => `data:${mime ?? 'image/png'};base64,TEST`
  } as unknown as HTMLCanvasElement);
}

describe('detectImageCapabilities', () => {
  const originalOffscreenCanvas = globalThis.OffscreenCanvas;
  const originalCreateImageBitmap = globalThis.createImageBitmap;
  const originalCreateElement = document.createElement.bind(document);

  afterEach(() => {
    if (originalOffscreenCanvas === undefined) {
      delete (globalThis as typeof globalThis & { OffscreenCanvas?: typeof OffscreenCanvas }).OffscreenCanvas;
    } else {
      globalThis.OffscreenCanvas = originalOffscreenCanvas;
    }

    if (originalCreateImageBitmap === undefined) {
      delete (globalThis as typeof globalThis & { createImageBitmap?: typeof createImageBitmap }).createImageBitmap;
    } else {
      globalThis.createImageBitmap = originalCreateImageBitmap;
    }

    document.createElement = originalCreateElement;
    vi.restoreAllMocks();
  });

  it('falls back to html-canvas when OffscreenCanvas is unavailable', () => {
    delete (globalThis as typeof globalThis & { OffscreenCanvas?: typeof OffscreenCanvas }).OffscreenCanvas;
    mockHtmlCanvasProbe();

    const capabilities = detectImageCapabilities();

    expect(capabilities.exportSurfaceKind).toBe('html-canvas');
    expect(capabilities.maxCanvasSide).toBeGreaterThan(0);
    expect(capabilities.maxCanvasArea).toBeGreaterThan(0);
  });

  it('reports offscreen export surface when OffscreenCanvas exists', () => {
    mockHtmlCanvasProbe();

    Object.defineProperty(globalThis, 'OffscreenCanvas', {
      configurable: true,
      writable: true,
      value: class OffscreenCanvasMock {
        constructor(public width: number, public height: number) {}
        toDataURL(mime?: string) {
          return `data:${mime ?? 'image/png'};base64,`;
        }
      }
    });

    const capabilities = detectImageCapabilities();

    expect(capabilities.exportSurfaceKind).toBe('offscreen');
  });

  it('detects createImageBitmap availability', () => {
    delete (globalThis as typeof globalThis & { createImageBitmap?: typeof createImageBitmap }).createImageBitmap;
    mockHtmlCanvasProbe();

    expect(detectImageCapabilities().canUseCreateImageBitmap).toBe(false);

    Object.defineProperty(globalThis, 'createImageBitmap', {
      configurable: true,
      writable: true,
      value: vi.fn()
    });

    expect(detectImageCapabilities().canUseCreateImageBitmap).toBe(true);
  });

  it('detects supported export mimes from html canvas prefix behavior when using html canvas fallback', () => {
    delete (globalThis as typeof globalThis & { OffscreenCanvas?: typeof OffscreenCanvas }).OffscreenCanvas;

    const toDataURL = vi.fn((mime?: string) => {
      if (mime === 'image/png') {
        return 'data:image/png;base64,AAAA';
      }

      if (mime === 'image/jpeg') {
        return 'data:image/jpeg;base64,BBBB';
      }

      return 'data:application/octet-stream;base64,CCCC';
    });

    const canvas = { toDataURL } as unknown as HTMLCanvasElement;
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as HTMLCanvasElement);

    const capabilities = detectImageCapabilities();

    expect(capabilities.exportSurfaceKind).toBe('html-canvas');
    expect(capabilities.supportedExportMimes).toEqual(['image/jpeg', 'image/png']);
    expect(toDataURL).toHaveBeenCalledWith('image/png');
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg');
    expect(toDataURL).toHaveBeenCalledWith('image/webp');
  });

  it('probes mime support with html canvas when reporting offscreen export', () => {
    const htmlCanvasToDataURL = vi.fn((mime?: string) => `data:${mime ?? 'image/png'};base64,HTML`);
    vi.spyOn(document, 'createElement').mockReturnValue({
      toDataURL: htmlCanvasToDataURL
    } as unknown as HTMLCanvasElement);

    Object.defineProperty(globalThis, 'OffscreenCanvas', {
      configurable: true,
      writable: true,
      value: class OffscreenCanvasMock {
        static instances: OffscreenCanvasMock[] = [];

        constructor(public width: number, public height: number) {}
      }
    });

    const capabilities = detectImageCapabilities();

    expect(capabilities.exportSurfaceKind).toBe('offscreen');
    expect(capabilities.supportedExportMimes).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    expect(htmlCanvasToDataURL).toHaveBeenCalledWith('image/png');
    expect(htmlCanvasToDataURL).toHaveBeenCalledWith('image/jpeg');
    expect(htmlCanvasToDataURL).toHaveBeenCalledWith('image/webp');
  });

  it('falls back to PNG only when no synchronous mime probe can encode', () => {
    vi.spyOn(document, 'createElement').mockImplementation(() => {
      throw new Error('document canvas unavailable');
    });

    Object.defineProperty(globalThis, 'OffscreenCanvas', {
      configurable: true,
      writable: true,
      value: class OffscreenCanvasMock {
        constructor(public width: number, public height: number) {}
      }
    });

    const capabilities = detectImageCapabilities();

    expect(capabilities.exportSurfaceKind).toBe('offscreen');
    expect(capabilities.supportedExportMimes).toEqual(['image/png']);
  });

  it('propagates canvas limits from getConservativeCanvasLimit', () => {
    mockHtmlCanvasProbe();
    vi.spyOn(canvasLimits, 'getConservativeCanvasLimit').mockReturnValue({
      maxCanvasSide: 1234,
      maxCanvasArea: 5678
    } as unknown as ReturnType<typeof canvasLimits.getConservativeCanvasLimit>);

    const capabilities = detectImageCapabilities();

    expect(capabilities.maxCanvasSide).toBe(1234);
    expect(capabilities.maxCanvasArea).toBe(5678);
  });
});
