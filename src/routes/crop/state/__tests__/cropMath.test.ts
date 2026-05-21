import { buildCropExportRect } from '../cropMath';

describe('buildCropExportRect', () => {
  it('returns rounded source-pixel crop instructions with transforms', () => {
    expect(
      buildCropExportRect({
        sourceSize: { width: 4000, height: 3000 },
        croppedAreaPixels: { x: 10.4, y: 20.5, width: 100.6, height: 200.2 },
        rotation: 90,
        flipX: true,
        flipY: false
      })
    ).toEqual({
      sourceRect: { x: 10, y: 21, width: 101, height: 200 },
      rotation: 90,
      flipX: true,
      flipY: false
    });
  });

  it('clamps crop rect to the source dimensions', () => {
    expect(
      buildCropExportRect({
        sourceSize: { width: 100, height: 80 },
        croppedAreaPixels: { x: -10, y: 20, width: 130, height: 100 }
      }).sourceRect
    ).toEqual({ x: 0, y: 20, width: 100, height: 60 });
  });

  it('clamps rotated crop rects to the rotated source bounds', () => {
    expect(
      buildCropExportRect({
        sourceSize: { width: 100, height: 80 },
        croppedAreaPixels: { x: 70, y: 90, width: 40, height: 20 },
        rotation: 90
      }).sourceRect
    ).toEqual({ x: 70, y: 90, width: 10, height: 10 });
  });

  it('rejects invalid source dimensions', () => {
    expect(() =>
      buildCropExportRect({
        sourceSize: { width: 0, height: 80 },
        croppedAreaPixels: { x: 0, y: 0, width: 10, height: 10 }
      })
    ).toThrow('Source dimensions must be greater than zero.');

    expect(() =>
      buildCropExportRect({
        sourceSize: { width: Number.POSITIVE_INFINITY, height: 80 },
        croppedAreaPixels: { x: 0, y: 0, width: 10, height: 10 }
      })
    ).toThrow('Source dimensions must be greater than zero.');
  });

  it('rejects invalid cropped area values', () => {
    expect(() =>
      buildCropExportRect({
        sourceSize: { width: 100, height: 80 },
        croppedAreaPixels: { x: Number.NaN, y: 0, width: 10, height: 10 }
      })
    ).toThrow('Cropped area values must be finite numbers.');

    expect(() =>
      buildCropExportRect({
        sourceSize: { width: 100, height: 80 },
        croppedAreaPixels: { x: 0, y: 0, width: -1, height: 10 }
      })
    ).toThrow('Cropped area dimensions must be greater than zero.');
  });

  it('rejects crop rects that do not overlap the source image', () => {
    expect(() =>
      buildCropExportRect({
        sourceSize: { width: 100, height: 80 },
        croppedAreaPixels: { x: 120, y: 0, width: 10, height: 10 }
      })
    ).toThrow('Cropped area must overlap the source image.');
  });
});
