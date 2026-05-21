import { useRef, useState } from 'react';
import {
  commitCropSnapshot,
  createCropHistory,
  redoCropSnapshot,
  undoCropSnapshot
} from './cropHistory';
import type { CropAspect, CropEditorSnapshot, CroppedAreaPixels, CropHistory, CropPoint, CropRotation } from './cropTypes';
import { DEFAULT_CROP_EDITOR_SNAPSHOT } from './cropTypes';

type CropEditorOptions = {
  initialSnapshot?: Partial<CropEditorSnapshot>;
};

function createInitialSnapshot(initialSnapshot?: Partial<CropEditorSnapshot>): CropEditorSnapshot {
  return {
    ...DEFAULT_CROP_EDITOR_SNAPSHOT,
    ...initialSnapshot,
    crop: {
      ...DEFAULT_CROP_EDITOR_SNAPSHOT.crop,
      ...initialSnapshot?.crop
    }
  };
}

function areCropSnapshotsEqual(left: CropEditorSnapshot, right: CropEditorSnapshot, includeDerived = true) {
  return (
    left.zoom === right.zoom &&
    left.aspect === right.aspect &&
    left.rotation === right.rotation &&
    left.flipX === right.flipX &&
    left.flipY === right.flipY &&
    left.crop.x === right.crop.x &&
    left.crop.y === right.crop.y &&
    (!includeDerived ||
      (left.croppedAreaPixels?.x === right.croppedAreaPixels?.x &&
        left.croppedAreaPixels?.y === right.croppedAreaPixels?.y &&
        left.croppedAreaPixels?.width === right.croppedAreaPixels?.width &&
        left.croppedAreaPixels?.height === right.croppedAreaPixels?.height))
  );
}

export function useCropEditor(options: CropEditorOptions = {}) {
  const [initialSnapshot] = useState(() => createInitialSnapshot(options.initialSnapshot));
  const [history, setHistory] = useState<CropHistory>(() => createCropHistory(initialSnapshot));
  const pendingCommitBaseRef = useRef<CropEditorSnapshot | null>(null);
  const snapshot = history.present;

  const commitPresent = (currentHistory: CropHistory, nextPresent: CropEditorSnapshot) => {
    const baseSnapshot = pendingCommitBaseRef.current ?? currentHistory.present;
    pendingCommitBaseRef.current = null;

    if (areCropSnapshotsEqual(baseSnapshot, nextPresent)) {
      return currentHistory;
    }

    return commitCropSnapshot(
      {
        ...currentHistory,
        present: baseSnapshot
      },
      nextPresent
    );
  };

  const updateSnapshot = (
    updater: (snapshot: CropEditorSnapshot) => CropEditorSnapshot,
    mode: 'committed' | 'transient' | 'derived'
  ) => {
    setHistory((currentHistory) => {
      const nextPresent = updater(currentHistory.present);

      if (areCropSnapshotsEqual(currentHistory.present, nextPresent)) {
        return currentHistory;
      }

      if (mode === 'committed') {
        return commitPresent(currentHistory, nextPresent);
      }

      if (mode === 'transient' && !pendingCommitBaseRef.current) {
        pendingCommitBaseRef.current = currentHistory.present;
      }

      return {
        ...currentHistory,
        present: nextPresent
      };
    });
  };

  return {
    history,
    snapshot,
    crop: snapshot.crop,
    zoom: snapshot.zoom,
    aspect: snapshot.aspect,
    rotation: snapshot.rotation,
    flipX: snapshot.flipX,
    flipY: snapshot.flipY,
    croppedAreaPixels: snapshot.croppedAreaPixels,
    canUndo: Boolean(pendingCommitBaseRef.current) || history.past.length > 0,
    canRedo: !pendingCommitBaseRef.current && history.future.length > 0,
    hasEdits: !areCropSnapshotsEqual(snapshot, initialSnapshot, false),
    setCrop: (crop: CropPoint) => {
      updateSnapshot((current) => ({ ...current, crop }), 'transient');
    },
    setZoom: (zoom: number) => {
      updateSnapshot((current) => ({ ...current, zoom }), 'transient');
    },
    setAspect: (aspect: CropAspect) => {
      updateSnapshot((current) => ({ ...current, aspect }), 'committed');
    },
    setRotation: (rotation: CropRotation) => {
      updateSnapshot((current) => ({ ...current, rotation }), 'committed');
    },
    setCroppedAreaPixels: (croppedAreaPixels: CroppedAreaPixels | null) => {
      updateSnapshot((current) => ({ ...current, croppedAreaPixels }), 'derived');
    },
    toggleFlipX: () => {
      updateSnapshot((current) => ({ ...current, flipX: !current.flipX }), 'committed');
    },
    toggleFlipY: () => {
      updateSnapshot((current) => ({ ...current, flipY: !current.flipY }), 'committed');
    },
    commitSnapshot: (nextSnapshot?: CropEditorSnapshot) => {
      setHistory((currentHistory) => commitPresent(currentHistory, nextSnapshot ?? currentHistory.present));
    },
    undo: () => {
      setHistory((currentHistory) => {
        if (pendingCommitBaseRef.current) {
          const baseSnapshot = pendingCommitBaseRef.current;
          pendingCommitBaseRef.current = null;

          return {
            ...currentHistory,
            present: baseSnapshot
          };
        }

        return undoCropSnapshot(currentHistory);
      });
    },
    redo: () => {
      pendingCommitBaseRef.current = null;
      setHistory(redoCropSnapshot);
    },
    reset: () => {
      pendingCommitBaseRef.current = null;
      setHistory(createCropHistory(initialSnapshot));
    }
  };
}
