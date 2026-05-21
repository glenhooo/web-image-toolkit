import { mapRectFromPreviewToSource } from '../coordinateMath';

describe('mapRectFromPreviewToSource', () => {
  it('maps preview rect coordinates back into source pixels', () => {
    expect(
      mapRectFromPreviewToSource(
        { x: 20, y: 10, width: 80, height: 40 },
        { width: 200, height: 100 },
        { width: 4000, height: 2000 }
      )
    ).toEqual({ x: 400, y: 200, width: 1600, height: 800 });
  });

  it('rejects zero preview dimensions', () => {
    expect(() =>
      mapRectFromPreviewToSource(
        { x: 0, y: 0, width: 10, height: 10 },
        { width: 0, height: 100 },
        { width: 400, height: 200 }
      )
    ).toThrow('Preview dimensions must be greater than zero.');
  });

  it('rejects non-finite preview dimensions', () => {
    expect(() =>
      mapRectFromPreviewToSource(
        { x: 0, y: 0, width: 10, height: 10 },
        { width: Number.NaN, height: 100 },
        { width: 400, height: 200 }
      )
    ).toThrow('Preview dimensions must be greater than zero.');

    expect(() =>
      mapRectFromPreviewToSource(
        { x: 0, y: 0, width: 10, height: 10 },
        { width: 200, height: Number.POSITIVE_INFINITY },
        { width: 400, height: 200 }
      )
    ).toThrow('Preview dimensions must be greater than zero.');
  });

  it('rejects invalid source dimensions and preview rectangle values', () => {
    expect(() =>
      mapRectFromPreviewToSource(
        { x: 0, y: 0, width: 10, height: 10 },
        { width: 200, height: 100 },
        { width: Number.NaN, height: 200 }
      )
    ).toThrow('Source dimensions must be greater than zero.');

    expect(() =>
      mapRectFromPreviewToSource(
        { x: 0, y: Number.POSITIVE_INFINITY, width: 10, height: 10 },
        { width: 200, height: 100 },
        { width: 400, height: 200 }
      )
    ).toThrow('Preview rectangle values must be finite numbers.');
  });
});
