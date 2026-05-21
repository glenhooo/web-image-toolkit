import type { RedactHistoryState, RedactObject } from './redactTypes';

export type RedactAction =
  | { type: 'add-object'; object: RedactObject }
  | { type: 'replace-all'; objects: RedactObject[] }
  | { type: 'delete-object'; id: string };

export function createRedactHistory(initialObjects: RedactObject[] = []): RedactHistoryState {
  return {
    past: [],
    present: cloneRedactObjects(initialObjects),
    future: []
  };
}

export function cloneRedactObject(object: RedactObject): RedactObject {
  if (object.kind === 'rectangle') {
    return { ...object };
  }

  return {
    ...object,
    points: object.points.map((point) => ({ ...point }))
  };
}

export function cloneRedactObjects(objects: RedactObject[]): RedactObject[] {
  return objects.map(cloneRedactObject);
}

export function areRedactObjectsEqual(left: RedactObject, right: RedactObject) {
  if (left.kind !== right.kind || left.id !== right.id || left.effect !== right.effect) {
    return false;
  }

  if (left.kind === 'rectangle' && right.kind === 'rectangle') {
    return left.x === right.x && left.y === right.y && left.width === right.width && left.height === right.height;
  }

  if (left.kind === 'brush' && right.kind === 'brush') {
    return (
      left.width === right.width &&
      left.points.length === right.points.length &&
      left.points.every((point, index) => point.x === right.points[index].x && point.y === right.points[index].y)
    );
  }

  return false;
}

export function areRedactObjectListsEqual(left: RedactObject[], right: RedactObject[]) {
  return left.length === right.length && left.every((item, index) => areRedactObjectsEqual(item, right[index]));
}

function commitRedactObjects(history: RedactHistoryState, nextPresent: RedactObject[]): RedactHistoryState {
  if (areRedactObjectListsEqual(history.present, nextPresent)) {
    return history;
  }

  return {
    past: [...history.past, cloneRedactObjects(history.present)],
    present: cloneRedactObjects(nextPresent),
    future: []
  };
}

export function applyRedactAction(history: RedactHistoryState, action: RedactAction): RedactHistoryState {
  if (action.type === 'add-object') {
    return commitRedactObjects(history, [...history.present, action.object]);
  }

  if (action.type === 'replace-all') {
    return commitRedactObjects(history, action.objects);
  }

  const nextPresent = history.present.filter((item) => item.id !== action.id);
  return commitRedactObjects(history, nextPresent);
}

export function undoRedactAction(history: RedactHistoryState): RedactHistoryState {
  const previous = history.past.at(-1);

  if (!previous) {
    return history;
  }

  return {
    past: history.past.slice(0, -1),
    present: cloneRedactObjects(previous),
    future: [cloneRedactObjects(history.present), ...history.future.map(cloneRedactObjects)]
  };
}

export function redoRedactAction(history: RedactHistoryState): RedactHistoryState {
  const next = history.future[0];

  if (!next) {
    return history;
  }

  return {
    past: [...history.past.map(cloneRedactObjects), cloneRedactObjects(history.present)],
    present: cloneRedactObjects(next),
    future: history.future.slice(1).map(cloneRedactObjects)
  };
}
