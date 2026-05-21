import { act, renderHook } from '@testing-library/react';
import { useRedactEditor } from '../useRedactEditor';
import type { RedactRectangle } from '../redactTypes';

const rectangle: RedactRectangle = {
  id: 'rect-1',
  kind: 'rectangle',
  effect: 'blur',
  x: 10,
  y: 10,
  width: 120,
  height: 80
};

describe('useRedactEditor', () => {
  it('reports no edits initially and after reset', () => {
    const { result } = renderHook(() => useRedactEditor());

    expect(result.current.hasEdits).toBe(false);

    act(() => {
      result.current.addObject(rectangle);
    });

    expect(result.current.hasEdits).toBe(true);

    act(() => {
      result.current.reset();
    });

    expect(result.current.objects).toEqual([]);
    expect(result.current.hasEdits).toBe(false);
  });

  it('compares initial objects by value rather than array identity', () => {
    const { result } = renderHook(() => useRedactEditor([rectangle]));

    expect(result.current.objects).toEqual([rectangle]);
    expect(result.current.hasEdits).toBe(false);

    act(() => {
      result.current.deleteObject('rect-1');
    });

    expect(result.current.hasEdits).toBe(true);
  });

  it('resets its baseline when resetKey changes', () => {
    const updated = { ...rectangle, id: 'rect-2', x: 30 };
    const { result, rerender } = renderHook(
      ({ initialObjects, resetKey }: { initialObjects: RedactRectangle[]; resetKey: string }) =>
        useRedactEditor({ initialObjects, resetKey }),
      {
        initialProps: { initialObjects: [rectangle], resetKey: 'image-a' }
      }
    );

    expect(result.current.objects).toEqual([rectangle]);
    expect(result.current.hasEdits).toBe(false);

    rerender({ initialObjects: [updated], resetKey: 'image-b' });

    expect(result.current.objects).toEqual([updated]);
    expect(result.current.hasEdits).toBe(false);
  });

  it('does not expose mutable history state', () => {
    const { result } = renderHook(() => useRedactEditor());

    act(() => {
      result.current.addObject(rectangle);
    });

    (result.current.history.present[0] as RedactRectangle).x = 999;
    result.current.history.past[0].push({ ...rectangle, id: 'mutated' });

    expect(result.current.objects).toEqual([rectangle]);

    act(() => {
      result.current.undo();
    });

    expect(result.current.objects).toEqual([]);
  });
});
