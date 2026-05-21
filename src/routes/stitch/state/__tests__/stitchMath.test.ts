import { getStitchLayout } from '../stitchMath';

describe('stitch math helpers', () => {
  it('centers narrower images in vertical stitches after top and bottom crops', () => {
    expect(
      getStitchLayout(
        [
          {
            id: 'a',
            sourceSize: { width: 100, height: 80 },
            crop: { top: 10, bottom: 20, left: 0, right: 0 }
          },
          {
            id: 'b',
            sourceSize: { width: 60, height: 120 },
            crop: { top: 5, bottom: 15, left: 0, right: 0 }
          }
        ],
        'vertical'
      )
    ).toEqual({
      width: 100,
      height: 150,
      items: [
        {
          id: 'a',
          sourceRect: { x: 0, y: 10, width: 100, height: 50 },
          targetRect: { x: 0, y: 0, width: 100, height: 50 }
        },
        {
          id: 'b',
          sourceRect: { x: 0, y: 5, width: 60, height: 100 },
          targetRect: { x: 20, y: 50, width: 60, height: 100 }
        }
      ]
    });
  });

  it('centers shorter images in horizontal stitches after left and right crops', () => {
    expect(
      getStitchLayout(
        [
          {
            id: 'a',
            sourceSize: { width: 100, height: 80 },
            crop: { top: 0, bottom: 0, left: 10, right: 20 }
          },
          {
            id: 'b',
            sourceSize: { width: 60, height: 120 },
            crop: { top: 0, bottom: 0, left: 5, right: 15 }
          }
        ],
        'horizontal'
      )
    ).toEqual({
      width: 110,
      height: 120,
      items: [
        {
          id: 'a',
          sourceRect: { x: 10, y: 0, width: 70, height: 80 },
          targetRect: { x: 0, y: 20, width: 70, height: 80 }
        },
        {
          id: 'b',
          sourceRect: { x: 5, y: 0, width: 40, height: 120 },
          targetRect: { x: 70, y: 0, width: 40, height: 120 }
        }
      ]
    });
  });
});
