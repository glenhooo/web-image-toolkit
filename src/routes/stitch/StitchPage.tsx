import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent
} from 'react';
import { detectImageCapabilities } from '../../shared/image/capabilities';
import { downloadBlob } from '../../shared/image/download';
import { validateImageFile } from '../../shared/image/fileValidation';
import { openImageSession } from '../../shared/image/session';
import type { ExportRequestKind, ImageSession, ImageSize } from '../../shared/image/types';
import { getFallbackErrorMessage, getImageValidationErrorMessage } from '../../shared/i18n/imageErrorMessages';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { BottomToolbar } from '../../shared/ui/BottomToolbar';
import { EditorTopBar } from '../../shared/ui/EditorTopBar';
import { ExportSheet, type ExportSheetSubmitPayload } from '../../shared/ui/ExportSheet';
import { ImageDropzone } from '../../shared/ui/ImageDropzone';
import { PreviewDialog } from '../../shared/ui/PreviewDialog';
import { useBlobPreview } from '../../shared/ui/useBlobPreview';
import { useUnsavedChangesGuard } from '../../shared/ui/useUnsavedChangesGuard';
import { renderStitchExport } from './renderStitchExport';
import { clampStitchCrop, getStitchLayout } from './state/stitchMath';
import { DEFAULT_STITCH_CROP, type StitchCrop, type StitchDirection } from './state/stitchTypes';
import styles from './StitchPage.module.css';

const ACCEPTED_IMAGE_TYPES = 'image/jpeg,image/png,image/webp';
const STITCH_LOG_PREFIX = '[stitch]';

type StitchImageItem = {
  id: string;
  session: ImageSession;
  crop: StitchCrop;
};

type CropEdge = keyof StitchCrop;

type CropDrag = {
  itemId: string;
  edge: CropEdge;
  rect: DOMRect;
  sourceSize: ImageSize;
  startCrop: StitchCrop;
};

type CropDragStartEvent = ReactPointerEvent<HTMLButtonElement> | ReactMouseEvent<HTMLButtonElement>;

type AddImagesButtonProps = {
  label: string;
  inputLabel: string;
  disabled?: boolean;
  onPickFiles: (files: File[]) => void;
};

function getFileLogPayload(file: File) {
  return {
    name: file.name,
    type: file.type,
    size: file.size,
    lastModified: file.lastModified
  };
}

function logStitch(step: string, details: Record<string, unknown> = {}) {
  console.info(STITCH_LOG_PREFIX, step, details);
}

function warnStitch(step: string, details: Record<string, unknown> = {}) {
  console.warn(STITCH_LOG_PREFIX, step, details);
}

function errorStitch(step: string, details: Record<string, unknown> = {}) {
  console.error(STITCH_LOG_PREFIX, step, details);
}

function AddImagesButton({ label, inputLabel, disabled = false, onPickFiles }: AddImagesButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';

    if (files.length > 0) {
      onPickFiles(files);
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        className={styles.hiddenInput}
        type="file"
        aria-label={inputLabel}
        tabIndex={-1}
        accept={ACCEPTED_IMAGE_TYPES}
        multiple
        onChange={handleInputChange}
      />
      <button className={styles.addButton} type="button" disabled={disabled} onClick={() => inputRef.current?.click()}>
        {label}
      </button>
    </>
  );
}

function getFilename(items: StitchImageItem[], requestKind: ExportRequestKind, mimeType: string) {
  const extensionByMime: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };
  const extension = extensionByMime[mimeType] ?? (requestKind === 'webp' ? 'webp' : 'png');
  const firstName = items[0]?.session.file.name.replace(/\.[^.]+$/, '') || 'stitched-image';
  const safeName = firstName.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'stitched-image';

  return `${safeName}-stitch.${extension}`;
}

function getStitchSources(items: StitchImageItem[]) {
  return items.map((item) => ({
    id: item.id,
    sourceSize: item.session.naturalSize,
    crop: item.crop
  }));
}

function getResolutionLabel(items: StitchImageItem[], direction: StitchDirection, emptyLabel: string) {
  const layout = getStitchLayout(getStitchSources(items), direction);

  if (layout.width <= 0 || layout.height <= 0) {
    return emptyLabel;
  }

  return `${layout.width} x ${layout.height} px`;
}

function getCropLimit(sourceSize: ImageSize, crop: StitchCrop, edge: CropEdge) {
  const normalizedCrop = clampStitchCrop(crop, sourceSize);

  if (edge === 'top') {
    return Math.max(0, Math.round(sourceSize.height) - normalizedCrop.bottom - 1);
  }

  if (edge === 'bottom') {
    return Math.max(0, Math.round(sourceSize.height) - normalizedCrop.top - 1);
  }

  if (edge === 'left') {
    return Math.max(0, Math.round(sourceSize.width) - normalizedCrop.right - 1);
  }

  return Math.max(0, Math.round(sourceSize.width) - normalizedCrop.left - 1);
}

function getCropPercent(sourceSize: ImageSize, crop: StitchCrop, edge: CropEdge) {
  const normalizedCrop = clampStitchCrop(crop, sourceSize);

  if (edge === 'top') {
    return (normalizedCrop.top / Math.max(1, sourceSize.height)) * 100;
  }

  if (edge === 'bottom') {
    return 100 - (normalizedCrop.bottom / Math.max(1, sourceSize.height)) * 100;
  }

  if (edge === 'left') {
    return (normalizedCrop.left / Math.max(1, sourceSize.width)) * 100;
  }

  return 100 - (normalizedCrop.right / Math.max(1, sourceSize.width)) * 100;
}

function parsePixelValue(value: string) {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}

function updateCropEdge(crop: StitchCrop, sourceSize: ImageSize, edge: CropEdge, value: number): StitchCrop {
  return clampStitchCrop(
    {
      ...crop,
      [edge]: value
    },
    sourceSize
  );
}

function getPointerCropValue(drag: CropDrag, clientX: number, clientY: number) {
  const xRatio = (clientX - drag.rect.left) / Math.max(1, drag.rect.width);
  const yRatio = (clientY - drag.rect.top) / Math.max(1, drag.rect.height);

  if (drag.edge === 'top') {
    return yRatio * drag.sourceSize.height;
  }

  if (drag.edge === 'bottom') {
    return drag.sourceSize.height - yRatio * drag.sourceSize.height;
  }

  if (drag.edge === 'left') {
    return xRatio * drag.sourceSize.width;
  }

  return drag.sourceSize.width - xRatio * drag.sourceSize.width;
}

export default function StitchPage() {
  const { copy } = useI18n();
  const itemsRef = useRef<StitchImageItem[]>([]);
  const isMountedRef = useRef(true);
  const nextItemIdRef = useRef(1);
  const cleanupCropDragRef = useRef<(() => void) | null>(null);
  const [items, setItems] = useState<StitchImageItem[]>([]);
  const [direction, setDirection] = useState<StitchDirection>('vertical');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const { preview, openPreview, closePreview } = useBlobPreview();

  useUnsavedChangesGuard(items.length > 0);

  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  useEffect(() => {
    isMountedRef.current = true;
    logStitch('lifecycle:mounted');

    return () => {
      logStitch('lifecycle:unmounted', {
        openItems: itemsRef.current.length
      });
      cleanupCropDragRef.current?.();
      cleanupCropDragRef.current = null;
      isMountedRef.current = false;
      itemsRef.current.forEach((item) => item.session.close());
      itemsRef.current = [];
    };
  }, []);

  const layout = useMemo(() => getStitchLayout(getStitchSources(items), direction), [direction, items]);
  const resolutionLabel = useMemo(
    () => getResolutionLabel(items, direction, copy.common.noImageLoaded),
    [copy.common.noImageLoaded, direction, items]
  );
  const exportFormats = useMemo(
    () => [
      { label: copy.formats.original, value: 'original' as const },
      { label: copy.formats.png, value: 'png' as const },
      { label: copy.formats.webp, value: 'webp' as const }
    ],
    [copy.formats.original, copy.formats.png, copy.formats.webp]
  );

  const handlePickFiles = async (files: File[]) => {
    logStitch('pick:start', {
      count: files.length,
      files: files.map(getFileLogPayload)
    });
    setError(null);
    setIsExportOpen(false);

    const validFiles = files.filter((file) => {
      const validation = validateImageFile(file);

      if (validation.ok === false) {
        warnStitch('pick:validation-rejected', {
          file: getFileLogPayload(file),
          validation
        });
        setError(getImageValidationErrorMessage(validation, copy));
        return false;
      }

      logStitch('pick:validation-ok', {
        file: getFileLogPayload(file)
      });
      return true;
    });

    if (validFiles.length === 0) {
      warnStitch('pick:no-valid-files');
      return;
    }

    logStitch('loading:true', {
      validCount: validFiles.length
    });
    setIsLoading(true);

    try {
      logStitch('capabilities:start');
      const capabilities = detectImageCapabilities();
      logStitch('capabilities:success', {
        capabilities
      });

      for (const file of validFiles) {
        try {
          logStitch('session:open-start', {
            file: getFileLogPayload(file)
          });
          const session = await openImageSession(file, capabilities);
          logStitch('session:open-success', {
            file: getFileLogPayload(file),
            naturalSize: session.naturalSize,
            mimeType: session.mimeType,
            orientation: session.orientation,
            objectUrl: session.resource.objectUrl
          });

          if (!isMountedRef.current) {
            warnStitch('session:component-unmounted-close', {
              file: getFileLogPayload(file)
            });
            session.close();
            return;
          }

          const nextItem: StitchImageItem = {
            id: `stitch-${nextItemIdRef.current}`,
            session,
            crop: { ...DEFAULT_STITCH_CROP }
          };
          nextItemIdRef.current += 1;
          setItems((currentItems) => {
            const nextItems = [...currentItems, nextItem];
            itemsRef.current = nextItems;
            logStitch('items:append', {
              file: getFileLogPayload(file),
              itemId: nextItem.id,
              previousCount: currentItems.length,
              nextCount: nextItems.length
            });

            return nextItems;
          });
        } catch (caughtError) {
          if (isMountedRef.current) {
            errorStitch('session:open-error', {
              file: getFileLogPayload(file),
              error: caughtError
            });
            setError(getFallbackErrorMessage(caughtError, copy.errors.unableOpenImage));
          }
        }
      }
    } catch (caughtError) {
      if (isMountedRef.current) {
        errorStitch('pick:error', {
          error: caughtError
        });
        setError(getFallbackErrorMessage(caughtError, copy.errors.unableOpenImage));
      }
    } finally {
      if (isMountedRef.current) {
        logStitch('loading:false', {
          currentCount: itemsRef.current.length
        });
        setIsLoading(false);
      } else {
        warnStitch('loading:skip-false-unmounted');
      }
    }
  };

  const updateItemCrop = (itemId: string, edge: CropEdge, value: number) => {
    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === itemId
          ? {
              ...item,
              crop: updateCropEdge(item.crop, item.session.naturalSize, edge, value)
            }
          : item
      )
    );
  };

  const cleanupCropDrag = () => {
    cleanupCropDragRef.current?.();
    cleanupCropDragRef.current = null;
  };

  const applyCropDrag = (drag: CropDrag, clientX: number, clientY: number) => {
    const nextValue = getPointerCropValue(drag, clientX, clientY);

    setItems((currentItems) =>
      currentItems.map((item) =>
        item.id === drag.itemId
          ? {
              ...item,
              crop: updateCropEdge(drag.startCrop, item.session.naturalSize, drag.edge, nextValue)
            }
          : item
      )
    );
  };

  const startCropDrag = (item: StitchImageItem, edge: CropEdge, event: CropDragStartEvent, listenerKind: 'pointer' | 'mouse') => {
    const previewFrame = event.currentTarget.closest('[data-preview-frame="true"]');

    if (!(previewFrame instanceof HTMLElement)) {
      return;
    }

    event.preventDefault();
    cleanupCropDrag();

    const drag: CropDrag = {
      itemId: item.id,
      edge,
      rect: previewFrame.getBoundingClientRect(),
      sourceSize: item.session.naturalSize,
      startCrop: item.crop
    };
    const handlePointerMove = (pointerEvent: PointerEvent) => {
      pointerEvent.preventDefault();
      applyCropDrag(drag, pointerEvent.clientX, pointerEvent.clientY);
    };
    const handlePointerEnd = () => {
      cleanupCropDrag();
    };

    applyCropDrag(drag, event.clientX, event.clientY);

    if (listenerKind === 'pointer') {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerEnd);
      window.addEventListener('pointercancel', handlePointerEnd);
      cleanupCropDragRef.current = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerEnd);
        window.removeEventListener('pointercancel', handlePointerEnd);
      };
      return;
    }

    const handleMouseMove = (mouseEvent: MouseEvent) => {
      mouseEvent.preventDefault();
      applyCropDrag(drag, mouseEvent.clientX, mouseEvent.clientY);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handlePointerEnd);
    cleanupCropDragRef.current = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handlePointerEnd);
    };
  };

  const handleCropLinePointerDown = (item: StitchImageItem, edge: CropEdge, event: ReactPointerEvent<HTMLButtonElement>) => {
    startCropDrag(item, edge, event, 'pointer');
  };

  const handleCropLineMouseDown = (item: StitchImageItem, edge: CropEdge, event: ReactMouseEvent<HTMLButtonElement>) => {
    if (typeof window !== 'undefined' && 'PointerEvent' in window) {
      return;
    }

    startCropDrag(item, edge, event, 'mouse');
  };

  const handleRemoveItem = (itemId: string) => {
    const item = itemsRef.current.find((candidate) => candidate.id === itemId);
    item?.session.close();
    cleanupCropDrag();
    setItems((currentItems) => currentItems.filter((candidate) => candidate.id !== itemId));
  };

  const handleClearAll = () => {
    itemsRef.current.forEach((item) => item.session.close());
    itemsRef.current = [];
    cleanupCropDrag();
    setItems([]);
    setIsExportOpen(false);
  };

  const handleResetCrop = () => {
    cleanupCropDrag();
    setItems((currentItems) =>
      currentItems.map((item) => ({
        ...item,
        crop: { ...DEFAULT_STITCH_CROP }
      }))
    );
  };

  const handleExport = async ({ format, quality }: ExportSheetSubmitPayload) => {
    if (items.length === 0 || isExporting) {
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const result = await renderStitchExport({
        items: items.map((item) => ({
          session: item.session,
          crop: item.crop
        })),
        direction,
        format,
        quality
      });

      downloadBlob(result.blob, getFilename(items, format, result.mimeType));
      setIsExportOpen(false);
    } catch (caughtError) {
      setError(getFallbackErrorMessage(caughtError, copy.errors.unableExportStitch));
    } finally {
      setIsExporting(false);
    }
  };

  const handlePreview = async () => {
    if (items.length === 0 || isPreviewing) {
      return;
    }

    setIsPreviewing(true);
    setError(null);

    try {
      const result = await renderStitchExport({
        items: items.map((item) => ({
          session: item.session,
          crop: item.crop
        })),
        direction,
        format: 'png'
      });

      openPreview(result.blob, resolutionLabel);
    } catch (caughtError) {
      setError(getFallbackErrorMessage(caughtError, copy.errors.unablePreviewImage));
    } finally {
      setIsPreviewing(false);
    }
  };

  const renderCropField = (item: StitchImageItem, edge: CropEdge) => {
    const value = clampStitchCrop(item.crop, item.session.naturalSize)[edge];
    const label = copy.stitch.crop[edge];

    return (
      <label className={styles.cropField}>
        <span>{label}</span>
        <input
          type="number"
          min="0"
          max={getCropLimit(item.session.naturalSize, item.crop, edge)}
          value={value}
          aria-label={`${label} ${item.session.file.name}`}
          onChange={(event) => updateItemCrop(item.id, edge, parsePixelValue(event.currentTarget.value))}
        />
      </label>
    );
  };

  const renderCropOverlay = (item: StitchImageItem) => {
    const crop = clampStitchCrop(item.crop, item.session.naturalSize);
    const topPercent = getCropPercent(item.session.naturalSize, crop, 'top');
    const bottomPercent = getCropPercent(item.session.naturalSize, crop, 'bottom');
    const leftPercent = getCropPercent(item.session.naturalSize, crop, 'left');
    const rightPercent = getCropPercent(item.session.naturalSize, crop, 'right');

    if (direction === 'vertical') {
      return (
        <div className={styles.cropOverlay}>
          <div className={styles.cropMask} aria-hidden="true" style={{ top: 0, height: `${topPercent}%` }} />
          <div className={styles.cropMask} aria-hidden="true" style={{ top: `${bottomPercent}%`, bottom: 0 }} />
          <button
            className={styles.cropLine}
            type="button"
            data-edge="top"
            style={{ top: `${topPercent}%` }}
            aria-label={copy.stitch.cropLineAria({ edge: copy.stitch.crop.top, name: item.session.file.name })}
            title={copy.stitch.cropLineAria({ edge: copy.stitch.crop.top, name: item.session.file.name })}
            onPointerDown={(event) => handleCropLinePointerDown(item, 'top', event)}
            onMouseDown={(event) => handleCropLineMouseDown(item, 'top', event)}
          />
          <button
            className={styles.cropLine}
            type="button"
            data-edge="bottom"
            style={{ top: `${bottomPercent}%` }}
            aria-label={copy.stitch.cropLineAria({ edge: copy.stitch.crop.bottom, name: item.session.file.name })}
            title={copy.stitch.cropLineAria({ edge: copy.stitch.crop.bottom, name: item.session.file.name })}
            onPointerDown={(event) => handleCropLinePointerDown(item, 'bottom', event)}
            onMouseDown={(event) => handleCropLineMouseDown(item, 'bottom', event)}
          />
        </div>
      );
    }

    return (
      <div className={styles.cropOverlay}>
        <div className={styles.cropMask} aria-hidden="true" style={{ left: 0, width: `${leftPercent}%` }} />
        <div className={styles.cropMask} aria-hidden="true" style={{ left: `${rightPercent}%`, right: 0 }} />
        <button
          className={styles.cropLine}
          type="button"
          data-edge="left"
          style={{ left: `${leftPercent}%` }}
          aria-label={copy.stitch.cropLineAria({ edge: copy.stitch.crop.left, name: item.session.file.name })}
          title={copy.stitch.cropLineAria({ edge: copy.stitch.crop.left, name: item.session.file.name })}
          onPointerDown={(event) => handleCropLinePointerDown(item, 'left', event)}
          onMouseDown={(event) => handleCropLineMouseDown(item, 'left', event)}
        />
        <button
          className={styles.cropLine}
          type="button"
          data-edge="right"
          style={{ left: `${rightPercent}%` }}
          aria-label={copy.stitch.cropLineAria({ edge: copy.stitch.crop.right, name: item.session.file.name })}
          title={copy.stitch.cropLineAria({ edge: copy.stitch.crop.right, name: item.session.file.name })}
          onPointerDown={(event) => handleCropLinePointerDown(item, 'right', event)}
          onMouseDown={(event) => handleCropLineMouseDown(item, 'right', event)}
        />
      </div>
    );
  };

  return (
    <section className={styles.page}>
      <EditorTopBar
        title={copy.stitch.title}
        canExport={items.length > 0 && !isExporting && !isPreviewing}
        canPreview={items.length > 0 && !isExporting && !isPreviewing}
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

        {items.length === 0 ? (
          <div className={styles.intro}>
            <ImageDropzone
              title={copy.stitch.dropzoneTitle}
              hint={copy.stitch.dropzoneHint}
              multiple
              buttonLabel={copy.stitch.addImages}
              inputLabel={copy.stitch.addImagesFile}
              onPickFiles={handlePickFiles}
            />
            {isLoading ? (
              <p className={styles.status} role="status">
                {copy.common.openingImage}
              </p>
            ) : null}
          </div>
        ) : (
          <div className={styles.editorShell}>
            <section className={styles.stagePanel} aria-label={copy.stitch.editorAria}>
              <ol className={styles.sequence} data-direction={direction}>
                {items.map((item, index) => (
                  <li key={item.id} className={styles.imageCard}>
                    <div className={styles.cardHeader}>
                      <span className={styles.orderBadge}>{index + 1}</span>
                      <div className={styles.cardTitleGroup}>
                        <h2 className={styles.cardTitle}>{item.session.file.name}</h2>
                        <p className={styles.cardMeta}>
                          {item.session.naturalSize.width} x {item.session.naturalSize.height} px
                        </p>
                      </div>
                      <button className={styles.removeButton} type="button" onClick={() => handleRemoveItem(item.id)}>
                        {copy.stitch.removeImage}
                      </button>
                    </div>

                    <div
                      className={styles.previewFrame}
                      data-preview-frame="true"
                      style={{ aspectRatio: `${item.session.naturalSize.width} / ${item.session.naturalSize.height}` }}
                    >
                      <img
                        className={styles.previewImage}
                        src={item.session.resource.objectUrl}
                        alt={copy.stitch.previewAlt({ index: index + 1, name: item.session.file.name })}
                        draggable={false}
                      />
                      {renderCropOverlay(item)}
                    </div>

                    <div className={styles.cropFields} aria-label={copy.stitch.cropControlsAria}>
                      {direction === 'vertical' ? (
                        <>
                          {renderCropField(item, 'top')}
                          {renderCropField(item, 'bottom')}
                        </>
                      ) : (
                        <>
                          {renderCropField(item, 'left')}
                          {renderCropField(item, 'right')}
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <aside className={styles.controlPanel}>
              <p className={styles.eyebrow}>{copy.stitch.metaEyebrow}</p>
              <h2 className={styles.metaTitle}>{copy.stitch.metaTitle({ count: items.length })}</h2>
              <p className={styles.metaText}>
                {copy.stitch.metaOutput({
                  count: items.length,
                  direction: copy.stitch.directions[direction],
                  resolution: resolutionLabel
                })}
              </p>
              <AddImagesButton
                label={copy.stitch.addImages}
                inputLabel={copy.stitch.addImagesFile}
                disabled={isLoading}
                onPickFiles={handlePickFiles}
              />
              {isLoading ? (
                <p className={styles.status} role="status">
                  {copy.common.openingImage}
                </p>
              ) : null}
            </aside>
          </div>
        )}
      </main>

      {items.length > 0 ? (
        <BottomToolbar ariaLabel={copy.stitch.actionsAria}>
          <div className={styles.toolGroup} role="group" aria-label={copy.stitch.directionGroupAria}>
            <button
              className={`${styles.toolButton} ${direction === 'vertical' ? styles.activeToolButton : ''}`}
              type="button"
              aria-pressed={direction === 'vertical'}
              onClick={() => setDirection('vertical')}
            >
              {copy.stitch.directions.vertical}
            </button>
            <button
              className={`${styles.toolButton} ${direction === 'horizontal' ? styles.activeToolButton : ''}`}
              type="button"
              aria-pressed={direction === 'horizontal'}
              onClick={() => setDirection('horizontal')}
            >
              {copy.stitch.directions.horizontal}
            </button>
          </div>
          <button className={styles.toolButton} type="button" onClick={handleResetCrop}>
            {copy.stitch.resetCrop}
          </button>
          <button className={styles.toolButton} type="button" onClick={handleClearAll}>
            {copy.stitch.clearAll}
          </button>
        </BottomToolbar>
      ) : null}

      <ExportSheet
        open={isExportOpen}
        defaultFormat="png"
        resolutionLabel={layout.width > 0 && layout.height > 0 ? `${layout.width} x ${layout.height} px` : resolutionLabel}
        formats={exportFormats}
        formatHint={copy.stitch.exportHint}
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
