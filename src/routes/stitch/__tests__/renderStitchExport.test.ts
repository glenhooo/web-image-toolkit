import { renderStitchExport } from '../renderStitchExport';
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
    fillRect: vi.fn(),
    fillStyle: '#000'
  } as unknown as CanvasRenderingContext2D;
}

function createMockSurface(width: number, height: number): MockSurface {
  return {
    kind: 'html-canvas',
    canvas: { width, height } as HTMLCanvasElement,
    context: createMockContext(),
    dispose: vi.fn(),
    toBlob: vi.fn(async (type?: string) => new Blob(['stitch'], { type }))
  };
}

function createMockSession(name: string, width: number, height: number): ImageSession {
  return {
    file: new File(['x'], name, { type: 'image/jpeg' }),
    mimeType: 'image/jpeg',
    naturalSize: { width, height },
    orientation: 1,
    capabilities,
    resource: {
      image: document.createElement('img'),
      objectUrl: `blob:${name}`,
      orientation: 1,
      naturalSize: { width, height }
    },
    close: vi.fn()
  };
}

describe('renderStitchExport', () => {
  beforeEach(() => {
    mockCreateExportSurface.mockImplementation((width: number, height: number) => createMockSurface(width, height));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('draws vertical stitches in add order with centered narrower images', async () => {
    const first = createMockSession('first.jpg', 100, 80);
    const second = createMockSession('second.jpg', 60, 120);

    const result = await renderStitchExport({
      items: [
        { session: first, crop: { top: 10, bottom: 20, left: 0, right: 0 } },
        { session: second, crop: { top: 5, bottom: 15, left: 0, right: 0 } }
      ],
      direction: 'vertical',
      format: 'png'
    });

    const outputSurface = mockCreateExportSurface.mock.results[0].value as MockSurface;

    expect(mockCreateExportSurface).toHaveBeenCalledWith(100, 150, capabilities);
    expect(outputSurface.context.drawImage).toHaveBeenNthCalledWith(1, first.resource.image, 0, 10, 100, 50, 0, 0, 100, 50);
    expect(outputSurface.context.drawImage).toHaveBeenNthCalledWith(2, second.resource.image, 0, 5, 60, 100, 20, 50, 60, 100);
    expect(outputSurface.toBlob).toHaveBeenCalledWith('image/png', undefined);
    expect(outputSurface.dispose).toHaveBeenCalledTimes(1);
    expect(result.mimeType).toBe('image/png');
  });

  it('fills a white background for original JPEG exports', async () => {
    const session = createMockSession('source.jpg', 100, 80);

    await renderStitchExport({
      items: [{ session, crop: { top: 0, bottom: 0, left: 10, right: 20 } }],
      direction: 'horizontal',
      format: 'original'
    });

    const outputSurface = mockCreateExportSurface.mock.results[0].value as MockSurface;

    expect(outputSurface.context.fillStyle).toBe('#ffffff');
    expect(outputSurface.context.fillRect).toHaveBeenCalledWith(0, 0, 70, 80);
    expect(outputSurface.context.drawImage).toHaveBeenCalledWith(session.resource.image, 10, 0, 70, 80, 0, 0, 70, 80);
    expect(outputSurface.toBlob).toHaveBeenCalledWith('image/jpeg', 0.92);
  });
});
