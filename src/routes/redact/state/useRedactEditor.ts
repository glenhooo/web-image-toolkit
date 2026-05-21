import { useEffect, useState } from 'react';
import {
  applyRedactAction,
  areRedactObjectListsEqual,
  cloneRedactObjects,
  createRedactHistory,
  redoRedactAction,
  undoRedactAction
} from './redactHistory';
import type { RedactEffect, RedactHistoryState, RedactMode, RedactObject } from './redactTypes';

type RedactEditorOptions = {
  initialObjects?: RedactObject[];
  resetKey?: string | number;
};

function normalizeOptions(optionsOrObjects: RedactEditorOptions | RedactObject[]): RedactEditorOptions {
  return Array.isArray(optionsOrObjects) ? { initialObjects: optionsOrObjects } : optionsOrObjects;
}

function cloneRedactHistory(history: RedactHistoryState): RedactHistoryState {
  return {
    past: history.past.map(cloneRedactObjects),
    present: cloneRedactObjects(history.present),
    future: history.future.map(cloneRedactObjects)
  };
}

export function useRedactEditor(optionsOrObjects: RedactEditorOptions | RedactObject[] = {}) {
  const options = normalizeOptions(optionsOrObjects);
  const [initialPresent, setInitialPresent] = useState(() => cloneRedactObjects(options.initialObjects ?? []));
  const [history, setHistory] = useState<RedactHistoryState>(() => createRedactHistory(initialPresent));

  const [effect, setEffect] = useState<RedactEffect>('blur');
  const [mode, setMode] = useState<RedactMode>('rectangle');

  useEffect(() => {
    if (options.resetKey === undefined) {
      return;
    }

    const nextInitial = cloneRedactObjects(options.initialObjects ?? []);
    setInitialPresent(nextInitial);
    setHistory(createRedactHistory(nextInitial));
  }, [options.resetKey]);

  return {
    history: cloneRedactHistory(history),
    objects: cloneRedactObjects(history.present),
    effect,
    mode,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    hasEdits: !areRedactObjectListsEqual(history.present, initialPresent),
    setObjects: (objects: RedactObject[]) => {
      setHistory((current) => applyRedactAction(current, { type: 'replace-all', objects }));
    },
    addObject: (object: RedactObject) => {
      setHistory((current) => applyRedactAction(current, { type: 'add-object', object }));
    },
    deleteObject: (id: string) => {
      setHistory((current) => applyRedactAction(current, { type: 'delete-object', id }));
    },
    undo: () => {
      setHistory(undoRedactAction);
    },
    redo: () => {
      setHistory(redoRedactAction);
    },
    reset: () => {
      setHistory(createRedactHistory(initialPresent));
    },
    setEffect,
    setMode
  };
}
