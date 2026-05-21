import type { CropEditorSnapshot, CropHistory } from './cropTypes';

export function createCropHistory(initialPresent: CropEditorSnapshot): CropHistory {
  return {
    past: [],
    present: initialPresent,
    future: []
  };
}

export function commitCropSnapshot(history: CropHistory, nextPresent: CropEditorSnapshot): CropHistory {
  return {
    past: [...history.past, history.present],
    present: nextPresent,
    future: []
  };
}

export function undoCropSnapshot(history: CropHistory): CropHistory {
  if (history.past.length === 0) {
    return history;
  }

  const previousPresent = history.past[history.past.length - 1];

  return {
    past: history.past.slice(0, -1),
    present: previousPresent,
    future: [history.present, ...history.future]
  };
}

export function redoCropSnapshot(history: CropHistory): CropHistory {
  if (history.future.length === 0) {
    return history;
  }

  const nextPresent = history.future[0];

  return {
    past: [...history.past, history.present],
    present: nextPresent,
    future: history.future.slice(1)
  };
}
