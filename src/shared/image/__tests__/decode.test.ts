import { decodeImageFile } from '../decode';

describe('decodeImageFile', () => {
  const originalImage = globalThis.Image;

  afterEach(() => {
    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: originalImage
    });
  });

  it('revokes the object URL when image loading fails', async () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    const createObjectURL = vi.fn(() => 'blob:mock-url');
    const revokeObjectURL = vi.fn(() => undefined);

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL
    });

    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL
    });

    class ImageMock {
      naturalWidth = 0;
      naturalHeight = 0;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private currentSrc = '';

      set src(value: string) {
        this.currentSrc = value;
        this.onerror?.();
      }

      get src() {
        return this.currentSrc;
      }
    }

    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: ImageMock
    });

    try {
      const file = new File(['x'], 'broken.png', { type: 'image/png' });

      await expect(decodeImageFile(file)).rejects.toThrow('Image failed to load.');
      expect(createObjectURL).toHaveBeenCalledWith(file);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        writable: true,
        value: originalCreateObjectURL
      });

      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        writable: true,
        value: originalRevokeObjectURL
      });
    }
  });

  it('continues when load fires even if image.decode stays pending', async () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:loaded-url')
    });

    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn()
    });

    class ImageMock {
      naturalWidth = 320;
      naturalHeight = 240;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private currentSrc = '';

      set src(value: string) {
        this.currentSrc = value;
        window.setTimeout(() => this.onload?.(), 0);
      }

      get src() {
        return this.currentSrc;
      }

      async decode() {
        await new Promise(() => undefined);
      }
    }

    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: ImageMock
    });

    try {
      const file = new File(['x'], 'loaded.png', { type: 'image/png' });
      const decoded = await decodeImageFile(file);

      expect(decoded.objectUrl).toBe('blob:loaded-url');
      expect(decoded.naturalSize).toEqual({ width: 320, height: 240 });
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        writable: true,
        value: originalCreateObjectURL
      });

      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        writable: true,
        value: originalRevokeObjectURL
      });
    }
  });

  it('registers legacy load handlers before assigning the object URL', async () => {
    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;

    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:legacy-url')
    });

    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn()
    });

    const srcAssignments: string[] = [];

    class ImageMock {
      naturalWidth = 640;
      naturalHeight = 480;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      private currentSrc = '';

      set src(value: string) {
        this.currentSrc = value;
        srcAssignments.push(this.onload ? 'handler-ready' : 'handler-missing');
        this.onload?.();
      }

      get src() {
        return this.currentSrc;
      }
    }

    Object.defineProperty(globalThis, 'Image', {
      configurable: true,
      writable: true,
      value: ImageMock
    });

    try {
      const file = new File(['x'], 'legacy.png', { type: 'image/png' });
      const decoded = await decodeImageFile(file);

      expect(srcAssignments).toEqual(['handler-ready']);
      expect(decoded.objectUrl).toBe('blob:legacy-url');
      expect(decoded.naturalSize).toEqual({ width: 640, height: 480 });
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        writable: true,
        value: originalCreateObjectURL
      });

      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        writable: true,
        value: originalRevokeObjectURL
      });
    }
  });
});
