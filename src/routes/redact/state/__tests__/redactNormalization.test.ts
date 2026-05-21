import {
  normalizeBrushForExport,
  normalizeRectangleForExport,
  normalizeRedactObjectsForExport
} from '../redactNormalization';

describe('redact normalization', () => {
  it('maps preview rectangles into source coordinates', () => {
    expect(
      normalizeRectangleForExport({
        rectangle: {
          id: 'rect-1',
          kind: 'rectangle',
          effect: 'blur',
          x: 20,
          y: 10,
          width: 80,
          height: 40
        },
        previewSize: { width: 200, height: 100 },
        sourceSize: { width: 4000, height: 2000 }
      })
    ).toMatchObject({
      id: 'rect-1',
      kind: 'rectangle',
      x: 400,
      y: 200,
      width: 1600,
      height: 800,
      effect: 'blur'
    });
  });

  it('maps brush points into source coordinates', () => {
    expect(
      normalizeBrushForExport({
        stroke: {
          id: 'brush-1',
          kind: 'brush',
          effect: 'mosaic',
          width: 12,
          points: [
            { x: 10, y: 10 },
            { x: 40, y: 30 }
          ]
        },
        previewSize: { width: 100, height: 50 },
        sourceSize: { width: 2000, height: 1000 }
      })
    ).toMatchObject({
      id: 'brush-1',
      kind: 'brush',
      effect: 'mosaic',
      width: 240,
      points: [
        { x: 200, y: 200 },
        { x: 800, y: 600 }
      ]
    });
  });

  it('normalizes mixed redact objects for export', () => {
    expect(
      normalizeRedactObjectsForExport({
        objects: [
          {
            id: 'rect-1',
            kind: 'rectangle',
            effect: 'blur',
            x: 1,
            y: 2,
            width: 3,
            height: 4
          },
          {
            id: 'brush-1',
            kind: 'brush',
            effect: 'mosaic',
            width: 2,
            points: [{ x: 5, y: 6 }]
          }
        ],
        previewSize: { width: 10, height: 10 },
        sourceSize: { width: 100, height: 100 }
      })
    ).toEqual([
      {
        id: 'rect-1',
        kind: 'rectangle',
        effect: 'blur',
        x: 10,
        y: 20,
        width: 30,
        height: 40
      },
      {
        id: 'brush-1',
        kind: 'brush',
        effect: 'mosaic',
        width: 20,
        points: [{ x: 50, y: 60 }]
      }
    ]);
  });

  it('rejects invalid preview dimensions and brush input', () => {
    expect(() =>
      normalizeRectangleForExport({
        rectangle: {
          id: 'rect-1',
          kind: 'rectangle',
          effect: 'blur',
          x: 0,
          y: 0,
          width: 0,
          height: 10
        },
        previewSize: { width: 100, height: 50 },
        sourceSize: { width: 2000, height: 1000 }
      })
    ).toThrow('Rectangle dimensions must be greater than zero.');

    expect(() =>
      normalizeBrushForExport({
        stroke: {
          id: 'brush-1',
          kind: 'brush',
          effect: 'blur',
          width: 0,
          points: [{ x: 1, y: 1 }]
        },
        previewSize: { width: 100, height: 50 },
        sourceSize: { width: 2000, height: 1000 }
      })
    ).toThrow('Brush width must be greater than zero.');

    expect(() =>
      normalizeBrushForExport({
        stroke: {
          id: 'brush-1',
          kind: 'brush',
          effect: 'blur',
          width: 12,
          points: [{ x: Number.NaN, y: 1 }]
        },
        previewSize: { width: 100, height: 50 },
        sourceSize: { width: 2000, height: 1000 }
      })
    ).toThrow('Brush point 1 coordinates must be finite numbers.');
  });

  it('uses average scale for brush width when preview and source scales differ', () => {
    expect(
      normalizeBrushForExport({
        stroke: {
          id: 'brush-1',
          kind: 'brush',
          effect: 'blur',
          width: 10,
          points: [{ x: 1, y: 1 }]
        },
        previewSize: { width: 100, height: 50 },
        sourceSize: { width: 1000, height: 1000 }
      }).width
    ).toBe(150);
  });
});
