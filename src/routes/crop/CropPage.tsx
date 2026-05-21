import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type WheelEvent as ReactWheelEvent } from 'react';
import Cropper, { type MediaSize } from 'react-easy-crop';
import { detectImageCapabilities } from '../../shared/image/capabilities';
import { downloadBlob } from '../../shared/image/download';
import { validateImageFile } from '../../shared/image/fileValidation';
import { openImageSession } from '../../shared/image/session';
import type { ExportRequestKind, ImageSession, Rect } from '../../shared/image/types';
import { getFallbackErrorMessage, getImageValidationErrorMessage } from '../../shared/i18n/imageErrorMessages';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { BottomToolbar } from '../../shared/ui/BottomToolbar';
import { EditorTopBar } from '../../shared/ui/EditorTopBar';
import { ExportSheet, type ExportSheetSubmitPayload } from '../../shared/ui/ExportSheet';
import { ImageDropzone } from '../../shared/ui/ImageDropzone';
import { PreviewDialog } from '../../shared/ui/PreviewDialog';
import { useBlobPreview } from '../../shared/ui/useBlobPreview';
import { useUnsavedChangesGuard } from '../../shared/ui/useUnsavedChangesGuard';
import { buildCropExportRect } from './state/cropMath';
import type { CropAspect, CropEditorSnapshot, CropPoint, CropRotation } from './state/cropTypes';
import { useCropEditor } from './state/useCropEditor';
import { renderCropExport } from './renderCropExport';
import styles from './CropPage.module.css';

const ASPECT_VALUES: CropAspect[] = [0, 1, 4 / 3, 16 / 9];
const DEFAULT_FREE_CROP_RATIO = { width: 0.76, height: 0.58 };
const FALLBACK_STAGE_SIZE = { width: 420, height: 320 };
const FREE_CROP_MIN_SIDE = 1;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const WHEEL_ZOOM_STEP = 0.0025;
const CROP_RESIZE_HANDLES = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] as const;

type CropSize = {
  width: number;
  height: number;
};

type FreeCropLimits = {
  baseWidth: number;
  baseHeight: number;
  minWidth: number;
  minHeight: number;
  maxWidth: number;
  maxHeight: number;
};

type CropResizeHandle = (typeof CROP_RESIZE_HANDLES)[number];

type CropResizeGesture = {
  handle: CropResizeHandle;
  startX: number;
  startY: number;
  startRatio: CropSize;
  startSize: CropSize;
  startCrop: CropPoint;
  boundsSize: CropSize;
  mediaSize: MediaSize;
  zoom: number;
  rotation: CropRotation;
};

type CropFrameDragGesture = {
  startX: number;
  startY: number;
  startCrop: CropPoint;
};

type CropInteractionState = {
  crop: CropPoint;
  zoom: number;
};

type FreeCropHistory = {
  past: CropSize[];
  present: CropSize;
  future: CropSize[];
};

type CropActionKind = 'editor' | 'free-crop' | 'free-crop-resize';

type CropActionHistory = {
  past: CropActionKind[];
  future: CropActionKind[];
};

function getFallbackCropRect(session: ImageSession, rotation: CropRotation): Rect {
  return {
    x: 0,
    y: 0,
    width: rotation === 90 || rotation === 270 ? session.naturalSize.height : session.naturalSize.width,
    height: rotation === 90 || rotation === 270 ? session.naturalSize.width : session.naturalSize.height
  };
}

function getStageAspectRatio(session: ImageSession, rotation: CropRotation) {
  const width = rotation === 90 || rotation === 270 ? session.naturalSize.height : session.naturalSize.width;
  const height = rotation === 90 || rotation === 270 ? session.naturalSize.width : session.naturalSize.height;

  return `${width} / ${height}`;
}

function getResolutionLabel(
  session: ImageSession | null,
  croppedAreaPixels: Rect | null,
  rotation: CropRotation,
  emptyLabel: string
) {
  if (!session) {
    return emptyLabel;
  }

  const size = croppedAreaPixels ?? getFallbackCropRect(session, rotation);

  return `${Math.round(size.width)} x ${Math.round(size.height)} px`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getFreeCropLimits(boundsSize: CropSize): FreeCropLimits {
  const availableWidth = boundsSize.width > 0 ? boundsSize.width : FALLBACK_STAGE_SIZE.width;
  const availableHeight = boundsSize.height > 0 ? boundsSize.height : FALLBACK_STAGE_SIZE.height;
  const baseWidth = Math.max(FREE_CROP_MIN_SIDE, availableWidth);
  const baseHeight = Math.max(FREE_CROP_MIN_SIDE, availableHeight);
  const minWidth = Math.min(baseWidth, FREE_CROP_MIN_SIDE);
  const minHeight = Math.min(baseHeight, FREE_CROP_MIN_SIDE);
  const maxWidth = Math.max(minWidth, baseWidth);
  const maxHeight = Math.max(minHeight, baseHeight);

  return {
    baseWidth,
    baseHeight,
    minWidth,
    minHeight,
    maxWidth,
    maxHeight
  };
}

function getFreeCropSize(boundsSize: CropSize, ratio: CropSize): CropSize {
  const limits = getFreeCropLimits(boundsSize);

  return {
    width: Math.round(clamp(limits.baseWidth * ratio.width, limits.minWidth, limits.maxWidth)),
    height: Math.round(clamp(limits.baseHeight * ratio.height, limits.minHeight, limits.maxHeight))
  };
}

function getFreeCropRatioFromSize(boundsSize: CropSize, size: CropSize): CropSize {
  const limits = getFreeCropLimits(boundsSize);

  return {
    width: clamp(size.width, limits.minWidth, limits.maxWidth) / limits.baseWidth,
    height: clamp(size.height, limits.minHeight, limits.maxHeight) / limits.baseHeight
  };
}

function getFilename(session: ImageSession, requestKind: ExportRequestKind, mimeType: string) {
  const extensionByMime: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };
  const extension = extensionByMime[mimeType] ?? (requestKind === 'webp' ? 'webp' : 'png');
  const rawName = session.file.name.replace(/\.[^.]+$/, '') || 'cropped-image';
  const safeName = rawName.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'cropped-image';

  return `${safeName}-crop.${extension}`;
}

function areCropSizesEqual(left: CropSize, right: CropSize) {
  return left.width === right.width && left.height === right.height;
}

function commitFreeCropRatio(history: FreeCropHistory, nextPresent: CropSize): FreeCropHistory {
  if (areCropSizesEqual(history.present, nextPresent)) {
    return history;
  }

  return {
    past: [...history.past, history.present],
    present: nextPresent,
    future: []
  };
}

function undoFreeCropRatio(history: FreeCropHistory): FreeCropHistory {
  const previous = history.past.at(-1);

  if (!previous) {
    return history;
  }

  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future]
  };
}

function redoFreeCropRatio(history: FreeCropHistory): FreeCropHistory {
  const next = history.future[0];

  if (!next) {
    return history;
  }

  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1)
  };
}

function getCropperTransform(crop: { x: number; y: number }, zoom: number, rotation: CropRotation, flipX: boolean, flipY: boolean) {
  return [
    `translate(${crop.x}px, ${crop.y}px)`,
    `rotate(${rotation}deg)`,
    `scale(${zoom})`,
    `scaleX(${flipX ? -1 : 1})`,
    `scaleY(${flipY ? -1 : 1})`
  ].join(' ');
}

function getRotatedSize(size: CropSize, rotation: CropRotation) {
  const radians = (rotation * Math.PI) / 180;

  return {
    width: Math.abs(Math.cos(radians) * size.width) + Math.abs(Math.sin(radians) * size.height),
    height: Math.abs(Math.sin(radians) * size.width) + Math.abs(Math.cos(radians) * size.height)
  };
}

function getFreeCropBoundsSize(mediaSize: MediaSize | null, stageSize: CropSize, rotation: CropRotation): CropSize {
  if (mediaSize) {
    return getRotatedSize({ width: mediaSize.width, height: mediaSize.height }, rotation);
  }

  return {
    width: stageSize.width > 0 ? stageSize.width : FALLBACK_STAGE_SIZE.width,
    height: stageSize.height > 0 ? stageSize.height : FALLBACK_STAGE_SIZE.height
  };
}

function clampCropFrameOffset(offset: CropPoint, mediaSize: MediaSize, cropSize: CropSize, zoom: number, rotation: CropRotation) {
  const rotatedMediaSize = getRotatedSize({ width: mediaSize.width, height: mediaSize.height }, rotation);
  const limitX = Math.abs((rotatedMediaSize.width * zoom) / 2 - cropSize.width / 2);
  const limitY = Math.abs((rotatedMediaSize.height * zoom) / 2 - cropSize.height / 2);

  return {
    x: clamp(offset.x, -limitX, limitX),
    y: clamp(offset.y, -limitY, limitY)
  };
}

function getCroppedAreaPixelsFromFrameOffset({
  frameOffset,
  mediaSize,
  cropSize,
  zoom,
  rotation
}: {
  frameOffset: CropPoint;
  mediaSize: MediaSize;
  cropSize: CropSize;
  zoom: number;
  rotation: CropRotation;
}): Rect {
  const clampedOffset = clampCropFrameOffset(frameOffset, mediaSize, cropSize, zoom, rotation);
  const sourceOffset = {
    x: -clampedOffset.x,
    y: -clampedOffset.y
  };
  const displayedMediaSize = getRotatedSize({ width: mediaSize.width, height: mediaSize.height }, rotation);
  const naturalMediaSize = getRotatedSize({ width: mediaSize.naturalWidth, height: mediaSize.naturalHeight }, rotation);
  const aspect = cropSize.width / cropSize.height;
  const croppedAreaPercentages = {
    x: clamp(
      ((displayedMediaSize.width - cropSize.width / zoom) / 2 - sourceOffset.x / zoom) / displayedMediaSize.width * 100,
      0,
      100
    ),
    y: clamp(
      ((displayedMediaSize.height - cropSize.height / zoom) / 2 - sourceOffset.y / zoom) / displayedMediaSize.height * 100,
      0,
      100
    ),
    width: clamp((cropSize.width / displayedMediaSize.width) * 100 / zoom, 0, 100),
    height: clamp((cropSize.height / displayedMediaSize.height) * 100 / zoom, 0, 100)
  };
  const croppedWidth = Math.round(clamp((croppedAreaPercentages.width * naturalMediaSize.width) / 100, 0, naturalMediaSize.width));
  const croppedHeight = Math.round(clamp((croppedAreaPercentages.height * naturalMediaSize.height) / 100, 0, naturalMediaSize.height));
  const sourceRect =
    naturalMediaSize.width >= naturalMediaSize.height * aspect
      ? { width: Math.round(croppedHeight * aspect), height: croppedHeight }
      : { width: croppedWidth, height: Math.round(croppedWidth / aspect) };

  return {
    x: Math.round(
      clamp((croppedAreaPercentages.x * naturalMediaSize.width) / 100, 0, Math.max(0, naturalMediaSize.width - sourceRect.width))
    ),
    y: Math.round(
      clamp((croppedAreaPercentages.y * naturalMediaSize.height) / 100, 0, Math.max(0, naturalMediaSize.height - sourceRect.height))
    ),
    width: sourceRect.width,
    height: sourceRect.height
  };
}

function getResizeAxis(handle: CropResizeHandle) {
  return {
    x: handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0,
    y: handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0
  };
}

function getResizedFreeCropFrame(gesture: CropResizeGesture, clientX: number, clientY: number) {
  const axis = getResizeAxis(gesture.handle);
  const limits = getFreeCropLimits(gesture.boundsSize);
  const deltaX = clientX - gesture.startX;
  const deltaY = clientY - gesture.startY;
  const startLeft = gesture.startCrop.x - gesture.startSize.width / 2;
  const startRight = gesture.startCrop.x + gesture.startSize.width / 2;
  const startTop = gesture.startCrop.y - gesture.startSize.height / 2;
  const startBottom = gesture.startCrop.y + gesture.startSize.height / 2;
  let nextWidth = gesture.startSize.width;
  let nextHeight = gesture.startSize.height;
  let nextX = gesture.startCrop.x;
  let nextY = gesture.startCrop.y;

  if (axis.x > 0) {
    nextWidth = clamp(gesture.startSize.width + deltaX, limits.minWidth, limits.maxWidth);
    nextX = startLeft + nextWidth / 2;
  } else if (axis.x < 0) {
    nextWidth = clamp(gesture.startSize.width - deltaX, limits.minWidth, limits.maxWidth);
    nextX = startRight - nextWidth / 2;
  }

  if (axis.y > 0) {
    nextHeight = clamp(gesture.startSize.height + deltaY, limits.minHeight, limits.maxHeight);
    nextY = startTop + nextHeight / 2;
  } else if (axis.y < 0) {
    nextHeight = clamp(gesture.startSize.height - deltaY, limits.minHeight, limits.maxHeight);
    nextY = startBottom - nextHeight / 2;
  }

  const size = {
    width: Math.round(nextWidth),
    height: Math.round(nextHeight)
  };

  return {
    size,
    crop: clampCropFrameOffset({ x: Math.round(nextX), y: Math.round(nextY) }, gesture.mediaSize, size, gesture.zoom, gesture.rotation)
  };
}

export default function CropPage() {
  const { copy } = useI18n();
  const editor = useCropEditor();
  const sessionRef = useRef<ImageSession | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const interactionStartRef = useRef<{ crop: { x: number; y: number }; zoom: number } | null>(null);
  const cropFrameDragRef = useRef<CropFrameDragGesture | null>(null);
  const latestCropInteractionRef = useRef<CropInteractionState>({ crop: editor.crop, zoom: editor.zoom });
  const latestSnapshotRef = useRef<CropEditorSnapshot>(editor.snapshot);
  const resizeGestureRef = useRef<CropResizeGesture | null>(null);
  const resizeDraftRatioRef = useRef<CropSize | null>(null);
  const resizeDraftSizeRef = useRef<CropSize | null>(null);
  const resizeDraftCropRef = useRef<CropPoint | null>(null);
  const cleanupResizeListenersRef = useRef<(() => void) | null>(null);
  const wheelCommitTimerRef = useRef<number | null>(null);
  const requestIdRef = useRef(0);
  const [session, setSession] = useState<ImageSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [stageSize, setStageSize] = useState<CropSize>({ width: 0, height: 0 });
  const [mediaSize, setMediaSize] = useState<MediaSize | null>(null);
  const [freeCropDraftRatio, setFreeCropDraftRatio] = useState<CropSize | null>(null);
  const [activeResizeHandle, setActiveResizeHandle] = useState<CropResizeHandle | null>(null);
  const [freeCropHistory, setFreeCropHistory] = useState<FreeCropHistory>({
    past: [],
    present: DEFAULT_FREE_CROP_RATIO,
    future: []
  });
  const [actionHistory, setActionHistory] = useState<CropActionHistory>({ past: [], future: [] });

  const freeCropRatio = freeCropHistory.present;
  const displayedFreeCropRatio = freeCropDraftRatio ?? freeCropRatio;
  const hasFreeCropSizeEdits =
    editor.aspect === 0 &&
    (displayedFreeCropRatio.width !== DEFAULT_FREE_CROP_RATIO.width ||
      displayedFreeCropRatio.height !== DEFAULT_FREE_CROP_RATIO.height);
  const canUndo = actionHistory.past.length > 0;
  const canRedo = actionHistory.future.length > 0;
  const aspectOptions = useMemo(
    () =>
      ASPECT_VALUES.map((value) => ({
        value,
        label: value === 0 ? copy.crop.aspect.free : value === 1 ? '1:1' : value === 4 / 3 ? '4:3' : '16:9'
      })),
    [copy.crop.aspect.free]
  );
  const exportFormats = useMemo(
    () => [
      { label: copy.formats.original, value: 'original' as const },
      { label: copy.formats.png, value: 'png' as const },
      { label: copy.formats.webp, value: 'webp' as const }
    ],
    [copy.formats.original, copy.formats.png, copy.formats.webp]
  );
  const { preview, openPreview, closePreview } = useBlobPreview();

  useEffect(() => {
    latestCropInteractionRef.current = { crop: editor.snapshot.crop, zoom: editor.snapshot.zoom };
    latestSnapshotRef.current = editor.snapshot;
  }, [editor.snapshot]);

  const clearResizeDraft = () => {
    resizeGestureRef.current = null;
    resizeDraftRatioRef.current = null;
    resizeDraftSizeRef.current = null;
    resizeDraftCropRef.current = null;
    setFreeCropDraftRatio(null);
    setActiveResizeHandle(null);
  };

  const cleanupResizeListeners = () => {
    cleanupResizeListenersRef.current?.();
    cleanupResizeListenersRef.current = null;
  };

  const clearWheelCommitTimer = () => {
    if (wheelCommitTimerRef.current !== null) {
      window.clearTimeout(wheelCommitTimerRef.current);
      wheelCommitTimerRef.current = null;
    }
  };

  const cancelCropInteraction = () => {
    clearWheelCommitTimer();
    cropFrameDragRef.current = null;
    interactionStartRef.current = null;
  };

  useUnsavedChangesGuard(Boolean(session) && (editor.hasEdits || hasFreeCropSizeEdits));

  useEffect(() => {
    return () => {
      cleanupResizeListenersRef.current?.();
      if (wheelCommitTimerRef.current !== null) {
        window.clearTimeout(wheelCommitTimerRef.current);
      }
      requestIdRef.current += 1;
      sessionRef.current?.close();
      sessionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!session || !stageRef.current) {
      return undefined;
    }

    const node = stageRef.current;
    const updateStageSize = () => {
      const rect = node.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };

    updateStageSize();

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(updateStageSize);
      observer.observe(node);

      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateStageSize);

    return () => window.removeEventListener('resize', updateStageSize);
  }, [session]);

  const resolutionLabel = useMemo(
    () => getResolutionLabel(session, editor.croppedAreaPixels, editor.rotation, copy.common.noImageLoaded),
    [copy.common.noImageLoaded, editor.croppedAreaPixels, editor.rotation, session]
  );
  const freeCropBoundsSize = useMemo(
    () => getFreeCropBoundsSize(mediaSize, stageSize, editor.rotation),
    [editor.rotation, mediaSize, stageSize]
  );
  const freeCropSize = useMemo(
    () => (editor.aspect === 0 ? getFreeCropSize(freeCropBoundsSize, displayedFreeCropRatio) : undefined),
    [displayedFreeCropRatio, editor.aspect, freeCropBoundsSize]
  );
  const derivedCroppedAreaPixels = useMemo(() => {
    if (!session || !mediaSize || !freeCropSize) {
      return null;
    }

    return getCroppedAreaPixelsFromFrameOffset({
      frameOffset: editor.crop,
      mediaSize,
      cropSize: freeCropSize,
      zoom: editor.zoom,
      rotation: editor.rotation
    });
  }, [editor.crop, editor.rotation, editor.zoom, freeCropSize, mediaSize, session]);

  useEffect(() => {
    editor.setCroppedAreaPixels(derivedCroppedAreaPixels);
  }, [derivedCroppedAreaPixels]);

  const handlePick = async (file: File) => {
    const validation = validateImageFile(file);
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setError(null);

    if (validation.ok === false) {
      setError(getImageValidationErrorMessage(validation, copy));
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const capabilities = detectImageCapabilities();
      const nextSession = await openImageSession(file, capabilities);

      if (requestId !== requestIdRef.current) {
        nextSession.close();
        return;
      }

      sessionRef.current?.close();
      sessionRef.current = nextSession;
      editor.reset();
      cleanupResizeListeners();
      clearWheelCommitTimer();
      clearResizeDraft();
      cropFrameDragRef.current = null;
      interactionStartRef.current = null;
      setMediaSize(null);
      setFreeCropHistory({
        past: [],
        present: DEFAULT_FREE_CROP_RATIO,
        future: []
      });
      setActionHistory({ past: [], future: [] });
      setSession(nextSession);
    } catch (caughtError) {
      if (requestId === requestIdRef.current) {
        setError(getFallbackErrorMessage(caughtError, copy.errors.unableOpenImage));
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  const handleRotate = () => {
    cancelCropInteraction();
    cleanupResizeListeners();
    clearResizeDraft();
    const nextRotation = ((editor.rotation + 90) % 360) as CropRotation;
    editor.setRotation(nextRotation);
    recordAction('editor');
  };

  const handleReset = () => {
    cancelCropInteraction();
    cleanupResizeListeners();
    clearResizeDraft();
    setFreeCropHistory({
      past: [],
      present: DEFAULT_FREE_CROP_RATIO,
      future: []
    });
    setActionHistory({ past: [], future: [] });
    editor.reset();
  };

  const handleUndo = () => {
    cancelCropInteraction();
    cleanupResizeListeners();
    clearResizeDraft();
    const action = actionHistory.past.at(-1);

    if (!action) {
      return;
    }

    setActionHistory((current) => ({
      past: current.past.slice(0, -1),
      future: [action, ...current.future]
    }));

    if (action === 'free-crop') {
      setFreeCropHistory(undoFreeCropRatio);
    } else if (action === 'free-crop-resize') {
      setFreeCropHistory(undoFreeCropRatio);
      editor.undo();
    } else {
      editor.undo();
    }
  };

  const handleRedo = () => {
    cancelCropInteraction();
    cleanupResizeListeners();
    clearResizeDraft();
    const action = actionHistory.future[0];

    if (!action) {
      return;
    }

    setActionHistory((current) => ({
      past: [...current.past, action],
      future: current.future.slice(1)
    }));

    if (action === 'free-crop') {
      setFreeCropHistory(redoFreeCropRatio);
    } else if (action === 'free-crop-resize') {
      setFreeCropHistory(redoFreeCropRatio);
      editor.redo();
    } else {
      editor.redo();
    }
  };

  const recordAction = (kind: CropActionKind) => {
    setActionHistory((current) => ({
      past: [...current.past, kind],
      future: []
    }));
  };

  const setFreeCropRatioValue = (nextRatio: CropSize) => {
    clearResizeDraft();

    if (areCropSizesEqual(freeCropRatio, nextRatio)) {
      return;
    }

    setFreeCropHistory((current) => commitFreeCropRatio(current, nextRatio));
    recordAction('free-crop');
  };

  const handleResizeMouseDown = (handle: CropResizeHandle, event: ReactMouseEvent<HTMLButtonElement>) => {
    if (!freeCropSize || !mediaSize) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    cancelCropInteraction();
    cleanupResizeListeners();

    const gesture: CropResizeGesture = {
      handle,
      startX: event.clientX,
      startY: event.clientY,
      startRatio: displayedFreeCropRatio,
      startSize: freeCropSize,
      startCrop: latestCropInteractionRef.current.crop,
      boundsSize: freeCropBoundsSize,
      mediaSize,
      zoom: latestCropInteractionRef.current.zoom,
      rotation: editor.rotation
    };
    resizeGestureRef.current = gesture;
    resizeDraftRatioRef.current = displayedFreeCropRatio;
    resizeDraftSizeRef.current = freeCropSize;
    resizeDraftCropRef.current = gesture.startCrop;
    setFreeCropDraftRatio(displayedFreeCropRatio);
    setActiveResizeHandle(handle);

    const handleMouseMove = (mouseEvent: MouseEvent) => {
      const activeGesture = resizeGestureRef.current;

      if (!activeGesture) {
        return;
      }

      mouseEvent.preventDefault();
      const nextFrame = getResizedFreeCropFrame(activeGesture, mouseEvent.clientX, mouseEvent.clientY);
      const nextRatio = getFreeCropRatioFromSize(activeGesture.boundsSize, nextFrame.size);
      resizeDraftRatioRef.current = nextRatio;
      resizeDraftSizeRef.current = nextFrame.size;
      resizeDraftCropRef.current = nextFrame.crop;
      latestCropInteractionRef.current = {
        crop: nextFrame.crop,
        zoom: latestCropInteractionRef.current.zoom
      };
      editor.setCrop(nextFrame.crop);
      setFreeCropDraftRatio(nextRatio);
    };

    const handleMouseEnd = (mouseEvent: MouseEvent) => {
      mouseEvent.preventDefault();
      cleanupResizeListeners();

      const activeGesture = resizeGestureRef.current;
      const nextRatio = resizeDraftRatioRef.current ?? activeGesture?.startRatio;
      const nextSize = resizeDraftSizeRef.current ?? activeGesture?.startSize;
      const nextCrop = resizeDraftCropRef.current ?? activeGesture?.startCrop;

      if (activeGesture && nextRatio && nextSize && !areCropSizesEqual(activeGesture.startSize, nextSize)) {
        setFreeCropHistory((current) => commitFreeCropRatio(current, nextRatio));
        if (
          nextCrop &&
          (nextCrop.x !== activeGesture.startCrop.x || nextCrop.y !== activeGesture.startCrop.y)
        ) {
          const committedSnapshot = {
            ...latestSnapshotRef.current,
            crop: nextCrop
          };
          latestSnapshotRef.current = committedSnapshot;
          editor.commitSnapshot(committedSnapshot);
          recordAction('free-crop-resize');
        } else {
          recordAction('free-crop');
        }
      }

      clearResizeDraft();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseEnd);
    cleanupResizeListenersRef.current = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseEnd);
    };
  };

  const handleToggleFlipX = () => {
    cancelCropInteraction();
    cleanupResizeListeners();
    clearResizeDraft();
    editor.toggleFlipX();
    recordAction('editor');
  };

  const handleToggleFlipY = () => {
    cancelCropInteraction();
    cleanupResizeListeners();
    clearResizeDraft();
    editor.toggleFlipY();
    recordAction('editor');
  };

  const handleAspectChange = (aspect: CropAspect) => {
    cancelCropInteraction();
    cleanupResizeListeners();
    clearResizeDraft();

    if (editor.aspect === aspect) {
      return;
    }

    editor.setAspect(aspect);
    recordAction('editor');
  };

  const handleInteractionStart = () => {
    interactionStartRef.current = {
      crop: latestCropInteractionRef.current.crop,
      zoom: latestCropInteractionRef.current.zoom
    };
  };

  const handleInteractionEnd = () => {
    const interactionStart = interactionStartRef.current;
    const currentInteraction = latestCropInteractionRef.current;
    const currentSnapshot = latestSnapshotRef.current;
    interactionStartRef.current = null;
    const committedSnapshot = {
      ...currentSnapshot,
      crop: currentInteraction.crop,
      zoom: currentInteraction.zoom
    };
    latestSnapshotRef.current = committedSnapshot;
    editor.commitSnapshot(committedSnapshot);

    if (
      interactionStart &&
      (interactionStart.zoom !== currentInteraction.zoom ||
        interactionStart.crop.x !== currentInteraction.crop.x ||
        interactionStart.crop.y !== currentInteraction.crop.y)
    ) {
      recordAction('editor');
    }
  };

  const handleCropFrameMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!mediaSize || !freeCropSize || editor.aspect !== 0) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    cleanupResizeListeners();
    clearResizeDraft();
    clearWheelCommitTimer();
    handleInteractionStart();

    const dragGesture: CropFrameDragGesture = {
      startX: event.clientX,
      startY: event.clientY,
      startCrop: latestCropInteractionRef.current.crop
    };
    cropFrameDragRef.current = dragGesture;

    const handleMouseMove = (mouseEvent: MouseEvent) => {
      const activeDrag = cropFrameDragRef.current;

      if (!activeDrag) {
        return;
      }

      mouseEvent.preventDefault();
      const nextCrop = clampCropFrameOffset(
        {
          x: activeDrag.startCrop.x + mouseEvent.clientX - activeDrag.startX,
          y: activeDrag.startCrop.y + mouseEvent.clientY - activeDrag.startY
        },
        mediaSize,
        freeCropSize,
        latestCropInteractionRef.current.zoom,
        editor.rotation
      );
      latestCropInteractionRef.current = {
        crop: nextCrop,
        zoom: latestCropInteractionRef.current.zoom
      };
      editor.setCrop({ x: nextCrop.x, y: nextCrop.y });
    };

    const handleMouseUp = (mouseEvent: MouseEvent) => {
      mouseEvent.preventDefault();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      cropFrameDragRef.current = null;
      handleInteractionEnd();
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleCropOverlayWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!mediaSize || !freeCropSize || editor.aspect !== 0) {
      return;
    }

    const currentInteraction = latestCropInteractionRef.current;

    if (!interactionStartRef.current) {
      handleInteractionStart();
    }

    const nextZoom = clamp(currentInteraction.zoom - event.deltaY * WHEEL_ZOOM_STEP, MIN_ZOOM, MAX_ZOOM);

    if (nextZoom !== currentInteraction.zoom) {
      latestCropInteractionRef.current = {
        crop: currentInteraction.crop,
        zoom: nextZoom
      };
      editor.setZoom(nextZoom);
    }

    clearWheelCommitTimer();
    wheelCommitTimerRef.current = window.setTimeout(() => {
      wheelCommitTimerRef.current = null;
      handleInteractionEnd();
    }, 250);
  };

  const handleExport = async ({ format, quality }: ExportSheetSubmitPayload) => {
    if (!session || isExporting) {
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const exportRect = buildCropExportRect({
        croppedAreaPixels: editor.croppedAreaPixels ?? getFallbackCropRect(session, editor.rotation),
        sourceSize: session.naturalSize,
        rotation: editor.rotation,
        flipX: editor.flipX,
        flipY: editor.flipY
      });
      const result = await renderCropExport({
        session,
        exportRect,
        format,
        quality
      });

      downloadBlob(result.blob, getFilename(session, format, result.mimeType));
      setIsExportOpen(false);
    } catch (caughtError) {
      setError(getFallbackErrorMessage(caughtError, copy.errors.unableExportCrop));
    } finally {
      setIsExporting(false);
    }
  };

  const handlePreview = async () => {
    if (!session || isPreviewing) {
      return;
    }

    setIsPreviewing(true);
    setError(null);

    try {
      const exportRect = buildCropExportRect({
        croppedAreaPixels: editor.croppedAreaPixels ?? getFallbackCropRect(session, editor.rotation),
        sourceSize: session.naturalSize,
        rotation: editor.rotation,
        flipX: editor.flipX,
        flipY: editor.flipY
      });
      const result = await renderCropExport({
        session,
        exportRect,
        format: 'png'
      });

      openPreview(result.blob, resolutionLabel);
    } catch (caughtError) {
      setError(getFallbackErrorMessage(caughtError, copy.errors.unablePreviewImage));
    } finally {
      setIsPreviewing(false);
    }
  };

  return (
    <section className={styles.page}>
      <EditorTopBar
        title={copy.crop.title}
        canExport={Boolean(session) && !isExporting && !isPreviewing}
        canPreview={Boolean(session) && !isExporting && !isPreviewing}
        isPreviewing={isPreviewing}
        onPreview={handlePreview}
        onExport={() => setIsExportOpen(true)}
      />

      <main className={styles.main}>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}

        {!session ? (
          <div className={styles.intro}>
            <ImageDropzone
              title={copy.crop.dropzoneTitle}
              hint={copy.crop.dropzoneHint}
              onPick={handlePick}
            />
            {isLoading ? (
              <p className={styles.status} role="status">
                {copy.common.openingImage}
              </p>
            ) : null}
          </div>
        ) : (
          <div className={styles.editorShell}>
            <div
              ref={stageRef}
              className={styles.stage}
              style={{ aspectRatio: getStageAspectRatio(session, editor.rotation) }}
              aria-label={copy.crop.editorAria}
            >
              <Cropper
                image={session.resource.objectUrl}
                crop={{ x: 0, y: 0 }}
                zoom={editor.zoom}
                rotation={editor.rotation}
                transform={getCropperTransform({ x: 0, y: 0 }, editor.zoom, editor.rotation, editor.flipX, editor.flipY)}
                aspect={editor.aspect > 0 ? editor.aspect : 1}
                cropSize={freeCropSize}
                onCropChange={() => undefined}
                onZoomChange={() => undefined}
                onCropComplete={() => undefined}
                onInteractionStart={() => undefined}
                onInteractionEnd={() => undefined}
                setMediaSize={setMediaSize}
                mediaProps={{ draggable: false }}
                style={{
                  containerStyle: {
                    pointerEvents: 'none'
                  },
                  cropAreaStyle: {
                    display: 'none'
                  }
                }}
                objectFit="contain"
                showGrid={false}
              />
              <div className={styles.cropInteractionLayer} onWheel={handleCropOverlayWheel}>
                {freeCropSize && mediaSize ? (
                  <div
                    className={styles.cropResizeFrame}
                    style={{
                      width: `${freeCropSize.width}px`,
                      height: `${freeCropSize.height}px`,
                      transform: `translate(-50%, -50%) translate(${editor.crop.x}px, ${editor.crop.y}px)`
                    }}
                    data-crop-offset={`${editor.crop.x},${editor.crop.y}`}
                    onMouseDown={handleCropFrameMouseDown}
                  >
                    {CROP_RESIZE_HANDLES.map((handle) => (
                      <button
                        key={handle}
                        className={styles.cropResizeHandle}
                        type="button"
                        data-handle={handle}
                        data-active={activeResizeHandle === handle ? 'true' : undefined}
                        aria-label={copy.crop.resizeCropHandleAria}
                        title={copy.crop.resizeCropHandleAria}
                        onMouseDown={(event) => handleResizeMouseDown(handle, event)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className={styles.metaPanel}>
              <p className={styles.eyebrow}>{copy.crop.metaEyebrow}</p>
              <h2 className={styles.metaTitle}>{session.file.name}</h2>
              <p className={styles.metaText}>
                {copy.crop.metaSourceExport({
                  sourceWidth: session.naturalSize.width,
                  sourceHeight: session.naturalSize.height,
                  resolution: resolutionLabel
                })}
              </p>
            </div>
          </div>
        )}
      </main>

      {session ? (
        <BottomToolbar ariaLabel={copy.crop.actionsAria}>
          <button className={styles.toolButton} type="button" onClick={handleRotate}>
            {copy.crop.rotate}
          </button>
          <button className={styles.toolButton} type="button" aria-pressed={editor.flipX} onClick={handleToggleFlipX}>
            {copy.crop.flipHorizontal}
          </button>
          <button className={styles.toolButton} type="button" aria-pressed={editor.flipY} onClick={handleToggleFlipY}>
            {copy.crop.flipVertical}
          </button>
          {aspectOptions.map((option) => (
            <button
              key={option.value}
              className={`${styles.toolButton} ${editor.aspect === option.value ? styles.activeToolButton : ''}`}
              type="button"
              aria-pressed={editor.aspect === option.value}
              onClick={() => handleAspectChange(option.value)}
            >
              {option.label}
            </button>
          ))}
          {editor.aspect === 0 ? (
            <div className={styles.freeCropControls} aria-label={copy.crop.freeCropDimensionsAria}>
              <label className={styles.rangeLabel}>
                <span>{copy.crop.freeWidth}</span>
                <input
                  aria-label={copy.crop.freeWidthAria}
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(displayedFreeCropRatio.width * 100)}
                  onChange={(event) =>
                    setFreeCropRatioValue({
                      ...displayedFreeCropRatio,
                      width: Number(event.currentTarget.value) / 100
                    })
                  }
                />
              </label>
              <label className={styles.rangeLabel}>
                <span>{copy.crop.freeHeight}</span>
                <input
                  aria-label={copy.crop.freeHeightAria}
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(displayedFreeCropRatio.height * 100)}
                  onChange={(event) =>
                    setFreeCropRatioValue({
                      ...displayedFreeCropRatio,
                      height: Number(event.currentTarget.value) / 100
                    })
                  }
                />
              </label>
            </div>
          ) : null}
          <button className={styles.toolButton} type="button" disabled={!canUndo} onClick={handleUndo}>
            {copy.common.undo}
          </button>
          <button className={styles.toolButton} type="button" disabled={!canRedo} onClick={handleRedo}>
            {copy.common.redo}
          </button>
          <button className={styles.toolButton} type="button" onClick={handleReset}>
            {copy.common.reset}
          </button>
        </BottomToolbar>
      ) : null}

      <ExportSheet
        open={isExportOpen}
        defaultFormat="original"
        resolutionLabel={resolutionLabel}
        formats={exportFormats}
        formatHint={copy.crop.exportHint}
        onClose={() => setIsExportOpen(false)}
        onSubmit={handleExport}
      />
      <PreviewDialog
        open={Boolean(preview)}
        imageUrl={preview?.objectUrl}
        resolutionLabel={preview?.resolutionLabel ?? resolutionLabel}
        onClose={closePreview}
      />
    </section>
  );
}
