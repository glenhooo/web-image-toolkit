import { commitCropSnapshot, createCropHistory, redoCropSnapshot, undoCropSnapshot } from '../cropHistory';
import type { CropEditorSnapshot } from '../cropTypes';

function snapshot(overrides: Partial<CropEditorSnapshot> = {}): CropEditorSnapshot {
  return {
    zoom: 1,
    crop: { x: 0, y: 0 },
    aspect: 0,
    rotation: 0,
    flipX: false,
    flipY: false,
    croppedAreaPixels: null,
    ...overrides
  };
}

describe('crop history helpers', () => {
  it('commits current present to past and sets the next present', () => {
    const initial = snapshot();
    const next = snapshot({ zoom: 2 });

    const history = commitCropSnapshot(createCropHistory(initial), next);

    expect(history.past).toEqual([initial]);
    expect(history.present).toBe(next);
    expect(history.future).toEqual([]);
  });

  it('undoes a committed snapshot and makes redo available', () => {
    const initial = snapshot();
    const next = snapshot({ zoom: 2 });

    const undone = undoCropSnapshot(commitCropSnapshot(createCropHistory(initial), next));

    expect(undone.present).toBe(initial);
    expect(undone.past).toEqual([]);
    expect(undone.future).toEqual([next]);
  });

  it('redoes an undone snapshot', () => {
    const initial = snapshot();
    const next = snapshot({ crop: { x: 12, y: -4 } });
    const undone = undoCropSnapshot(commitCropSnapshot(createCropHistory(initial), next));

    const redone = redoCropSnapshot(undone);

    expect(redone.past).toEqual([initial]);
    expect(redone.present).toBe(next);
    expect(redone.future).toEqual([]);
  });

  it('clears redo future when committing after undo', () => {
    const initial = snapshot();
    const next = snapshot({ zoom: 2 });
    const replacement = snapshot({ zoom: 3 });
    const undone = undoCropSnapshot(commitCropSnapshot(createCropHistory(initial), next));

    const committed = commitCropSnapshot(undone, replacement);

    expect(committed.past).toEqual([initial]);
    expect(committed.present).toBe(replacement);
    expect(committed.future).toEqual([]);
  });

  it('no-ops undo and redo when unavailable', () => {
    const history = createCropHistory(snapshot());

    expect(undoCropSnapshot(history)).toBe(history);
    expect(redoCropSnapshot(history)).toBe(history);
  });
});
