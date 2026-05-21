import { resolveExportFormat } from '../exportFormats';
import { DEFAULT_LOSSY_EXPORT_QUALITY } from '../types';

describe('resolveExportFormat', () => {
  it('keeps original MIME when requested and supported', () => {
    expect(resolveExportFormat('original', 'image/jpeg', ['image/jpeg', 'image/png'])).toEqual({
      mime: 'image/jpeg',
      quality: DEFAULT_LOSSY_EXPORT_QUALITY
    });
  });

  it('falls back to PNG when the original export format is unsupported', () => {
    expect(resolveExportFormat('original', 'image/heic', ['image/png'])).toEqual({
      mime: 'image/png'
    });
  });

  it('uses PNG without quality and WEBP with default quality', () => {
    expect(resolveExportFormat('png', 'image/jpeg', ['image/png'])).toEqual({ mime: 'image/png' });
    expect(resolveExportFormat('webp', 'image/jpeg', ['image/png', 'image/webp'])).toEqual({
      mime: 'image/webp',
      quality: DEFAULT_LOSSY_EXPORT_QUALITY
    });
  });

  it('falls back to PNG when webp is requested but unsupported', () => {
    expect(resolveExportFormat('webp', 'image/jpeg', ['image/png'])).toEqual({ mime: 'image/png' });
  });
});
