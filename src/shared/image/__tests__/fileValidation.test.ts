import { validateImageFile } from '../fileValidation';

describe('validateImageFile', () => {
  it('accepts browser-native raster formats such as image/jpeg', () => {
    const file = new File(['jpeg-bytes'], 'photo.jpg', { type: 'image/jpeg' });

    expect(validateImageFile(file)).toEqual({ ok: true });
  });

  it('accepts browser-native raster formats such as image/png', () => {
    const file = new File(['png-bytes'], 'photo.png', { type: 'image/png' });

    expect(validateImageFile(file)).toEqual({ ok: true });
  });

  it('accepts browser-native raster formats such as image/webp', () => {
    const file = new File(['webp-bytes'], 'photo.webp', { type: 'image/webp' });

    expect(validateImageFile(file)).toEqual({ ok: true });
  });

  it('rejects HEIC with the unsupported type message', () => {
    const file = new File(['heic-bytes'], 'photo.heic', { type: 'image/heic' });

    expect(validateImageFile(file)).toEqual({
      ok: false,
      code: 'unsupported-type',
      message: 'This browser cannot decode that image format reliably.'
    });
  });

  it('rejects other unsupported raster formats with the unsupported type message', () => {
    const file = new File(['bmp-bytes'], 'photo.bmp', { type: 'image/bmp' });

    expect(validateImageFile(file)).toEqual({
      ok: false,
      code: 'unsupported-type',
      message: 'This browser cannot decode that image format reliably.'
    });
  });
});
