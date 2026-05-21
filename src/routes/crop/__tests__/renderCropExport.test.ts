import { renderCropExport } from '../renderCropExport';
import type { ExportSurface, ImageCapabilities, ImageSession } from '../../../shared/image/types';

const { mockCreateExportSurface } = vi.hoisted(() => ({
  mockCreateExportSurface: vi.fn()
}));

vi.mock('../../../shared/image/exportSurface', () => ({
  createExportSurface: mockCreateExportSurface
}));

type MockSurface = ExportSurface & {
  context: CanvasRenderingContext2D;
  dispose: ReturnType<typeof vi.fn>;
  toBlob: ReturnType<typeof vi.fn>;
};

const capabilities: ImageCapabilities = {
  exportSurfaceKind: 'html-canvas',
  canUseCreateImageBitmap: false,
  supportedExportMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxCanvasSide: 4096,
  maxCanvasArea: 16_777_216
};

function createMockContext() {
  return {
    drawImage: vi.fn(),
    restore: vi.fn(),
    rotate: vi.fn(),
    save: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn()
  } as unknown as CanvasRenderingContext2D;
}

function createMockSurface(width: number, height: number): MockSurface {
  return {
    kind: 'html-canvas',
    canvas: { width, height } as HTMLCanvasElement,
    context: createMockContext(),
    dispose: vi.fn(),
    toBlob: vi.fn(async (type?: string) => new Blob(['export'], { type }))
  };
}

function createMockSession(width = 100, height = 60): ImageSession {
  return {
    file: new File(['x'], 'source.jpg', { type: 'image/jpeg' }),
    mimeType: 'image/jpeg',
    naturalSize: { width, height },
    orientation: 1,
    capabilities,
    resource: {
      image: document.createElement('img'),
      objectUrl: 'blob:source',
      orientation: 1,
      naturalSize: { width, height }
    },
    close: vi.fn()
  };
}

describe('renderCropExport', () => {
  beforeEach(() => {
    mockCreateExportSurface.mockImplementation((width: number, height: number) => createMockSurface(width, height));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('draws direct crops without allocating a transformed source surface', async () => {
    const session = createMockSession();

    const result = await renderCropExport({
      session,
      exportRect: {
        sourceRect: { x: 10, y: 12, width: 30, height: 20 },
        rotation: 0,
        flipX: false,
        flipY: false
      },
      format: 'png'
    });

    const outputSurface = mockCreateExportSurface.mock.results[0].value as MockSurface;

    expect(mockCreateExportSurface).toHaveBeenCalledTimes(1);
    expect(mockCreateExportSurface).toHaveBeenCalledWith(30, 20, capabilities);
    expect(outputSurface.context.drawImage).toHaveBeenCalledWith(session.resource.image, 10, 12, 30, 20, 0, 0, 30, 20);
    expect(outputSurface.toBlob).toHaveBeenCalledWith('image/png', undefined);
    expect(outputSurface.dispose).toHaveBeenCalledTimes(1);
    expect(result.mimeType).toBe('image/png');
  });

  it('renders rotated and flipped crops from a transformed original-pixel surface', async () => {
    const session = createMockSession(100, 60);

    await renderCropExport({
      session,
      exportRect: {
        sourceRect: { x: 5, y: 7, width: 20, height: 30 },
        rotation: 90,
        flipX: true,
        flipY: false
      },
      format: 'webp',
      quality: 0.8
    });

    const outputSurface = mockCreateExportSurface.mock.results[0].value as MockSurface;
    const transformedSurface = mockCreateExportSurface.mock.results[1].value as MockSurface;

    expect(mockCreateExportSurface).toHaveBeenNthCalledWith(1, 20, 30, capabilities);
    expect(mockCreateExportSurface).toHaveBeenNthCalledWith(2, 60, 100, capabilities);
    expect(transformedSurface.context.translate).toHaveBeenCalledWith(30, 50);
    expect(transformedSurface.context.rotate).toHaveBeenCalledWith(Math.PI / 2);
    expect(transformedSurface.context.scale).toHaveBeenCalledWith(-1, 1);
    expect(transformedSurface.context.drawImage).toHaveBeenCalledWith(session.resource.image, -50, -30, 100, 60);
    expect(outputSurface.context.drawImage).toHaveBeenCalledWith(transformedSurface.canvas, 5, 7, 20, 30, 0, 0, 20, 30);
    expect(outputSurface.toBlob).toHaveBeenCalledWith('image/webp', 0.8);
    expect(transformedSurface.dispose).toHaveBeenCalledTimes(1);
    expect(outputSurface.dispose).toHaveBeenCalledTimes(1);
  });
});
