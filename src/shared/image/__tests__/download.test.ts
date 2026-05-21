import { downloadBlob } from '../download';

describe('downloadBlob', () => {
  it('defers object URL revocation until after click dispatch', () => {
    vi.useFakeTimers();

    const originalCreateObjectURL = URL.createObjectURL;
    const originalRevokeObjectURL = URL.revokeObjectURL;
    const createObjectURL = vi.fn(() => 'blob:download-url');
    const revokeObjectURL = vi.fn();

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

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
      expect(revokeObjectURL).not.toHaveBeenCalled();
    });

    try {
      const blob = new Blob(['x'], { type: 'image/png' });

      downloadBlob(blob, 'edited.png');

      expect(createObjectURL).toHaveBeenCalledWith(blob);
      expect(clickSpy).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).not.toHaveBeenCalled();

      vi.runOnlyPendingTimers();

      expect(revokeObjectURL).toHaveBeenCalledWith('blob:download-url');
    } finally {
      clickSpy.mockRestore();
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
      vi.useRealTimers();
    }
  });
});
