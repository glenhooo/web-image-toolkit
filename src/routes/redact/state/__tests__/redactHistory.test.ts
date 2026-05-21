import { applyRedactAction, createRedactHistory, redoRedactAction, undoRedactAction } from '../redactHistory';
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

const replacement: RedactRectangle = {
  ...rectangle,
  id: 'rect-2',
  effect: 'mosaic',
  x: 40
};

describe('redact history', () => {
  it('stores rectangle additions as actions', () => {
    const next = applyRedactAction(
      { past: [], present: [], future: [] },
      { type: 'add-object', object: rectangle }
    );

    expect(next.present).toEqual([rectangle]);
    expect(next.past).toHaveLength(1);
    expect(next.future).toEqual([]);
  });

  it('undoes the latest action', () => {
    const next = undoRedactAction({
      past: [[]],
      present: [rectangle],
      future: []
    });

    expect(next.present).toHaveLength(0);
    expect(next.future).toEqual([[rectangle]]);
  });

  it('redoes an undone action', () => {
    const history = undoRedactAction(applyRedactAction(createRedactHistory(), { type: 'add-object', object: rectangle }));

    const redone = redoRedactAction(history);

    expect(redone.present).toEqual([rectangle]);
    expect(redone.past).toEqual([[]]);
    expect(redone.future).toEqual([]);
  });

  it('clears redo future when applying a new action after undo', () => {
    const undone = undoRedactAction(applyRedactAction(createRedactHistory(), { type: 'add-object', object: rectangle }));

    const next = applyRedactAction(undone, { type: 'add-object', object: replacement });

    expect(next.present).toEqual([replacement]);
    expect(next.future).toEqual([]);
  });

  it('deletes objects and no-ops missing deletes', () => {
    const history = createRedactHistory([rectangle, replacement]);

    const deleted = applyRedactAction(history, { type: 'delete-object', id: 'rect-1' });
    const noOp = applyRedactAction(deleted, { type: 'delete-object', id: 'missing' });

    expect(deleted.present).toEqual([replacement]);
    expect(noOp).toBe(deleted);
  });

  it('no-ops value-identical replace-all actions', () => {
    const history = createRedactHistory([rectangle]);

    const next = applyRedactAction(history, { type: 'replace-all', objects: [{ ...rectangle }] });

    expect(next).toBe(history);
  });

  it('clones snapshots so caller mutations cannot corrupt history', () => {
    const history = createRedactHistory([rectangle]);
    const next = applyRedactAction(history, { type: 'add-object', object: replacement });

    rectangle.x = 999;
    (next.present[0] as RedactRectangle).x = 555;

    const undone = undoRedactAction(next);

    expect(undone.present[0]).toMatchObject({ id: 'rect-1', x: 10 });
    expect(next.past[0][0]).toMatchObject({ id: 'rect-1', x: 10 });
  });

  it('no-ops undo and redo when unavailable', () => {
    const history = createRedactHistory();

    expect(undoRedactAction(history)).toBe(history);
    expect(redoRedactAction(history)).toBe(history);
  });
});
