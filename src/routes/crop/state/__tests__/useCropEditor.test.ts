import { act, renderHook } from '@testing-library/react';
import { useCropEditor } from '../useCropEditor';

describe('useCropEditor', () => {
  it('commits transient crop edits from their interaction baseline', () => {
    const { result } = renderHook(() => useCropEditor());

    act(() => {
      result.current.setCrop({ x: 24, y: -12 });
      result.current.setZoom(2);
    });

    expect(result.current.canUndo).toBe(true);
    expect(result.current.snapshot.crop).toEqual({ x: 24, y: -12 });

    act(() => {
      result.current.commitSnapshot();
    });

    expect(result.current.history.past).toHaveLength(1);

    act(() => {
      result.current.undo();
    });

    expect(result.current.snapshot.crop).toEqual({ x: 0, y: 0 });
    expect(result.current.snapshot.zoom).toBe(1);
  });

  it('does not mark derived cropped area recalculation as a user edit', () => {
    const { result } = renderHook(() => useCropEditor());

    act(() => {
      result.current.setCroppedAreaPixels({ x: 0, y: 0, width: 800, height: 600 });
    });

    expect(result.current.hasEdits).toBe(false);
    expect(result.current.canUndo).toBe(false);
  });

  it('clears redo when a new committed branch is created', () => {
    const { result } = renderHook(() => useCropEditor());

    act(() => {
      result.current.setRotation(90);
    });
    act(() => {
      result.current.undo();
    });

    expect(result.current.canRedo).toBe(true);

    act(() => {
      result.current.setAspect(1);
    });

    expect(result.current.canRedo).toBe(false);
    expect(result.current.snapshot.aspect).toBe(1);
  });
});
