import { useEffect, useMemo, useRef, useState } from 'react';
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
import { RedactCanvas } from './fabric/RedactCanvas';
import { renderRedactExport } from './renderRedactExport';
import { normalizeRedactObjectsForExport } from './state/redactNormalization';
import type { RedactEffect, RedactMode } from './state/redactTypes';
import { useRedactEditor } from './state/useRedactEditor';
import styles from './RedactPage.module.css';

const MAX_PREVIEW_SIZE: ImageSize = { width: 1120, height: 720 };

function getPreviewSize(sourceSize: ImageSize): ImageSize {
  const sourceWidth = Math.max(1, sourceSize.width);
  const sourceHeight = Math.max(1, sourceSize.height);
  const scale = Math.min(MAX_PREVIEW_SIZE.width / sourceWidth, MAX_PREVIEW_SIZE.height / sourceHeight, 1);

  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale))
  };
}

function getResolutionLabel(session: ImageSession | null, emptyLabel: string) {
  if (!session) {
    return emptyLabel;
  }

  return `${session.naturalSize.width} x ${session.naturalSize.height} px`;
}

function getToolButtonClass(isActive: boolean) {
  return `${styles.toolButton} ${isActive ? styles.activeToolButton : ''}`;
}

function getFilename(session: ImageSession, requestKind: ExportRequestKind, mimeType: string) {
  const extensionByMime: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };
  const extension = extensionByMime[mimeType] ?? (requestKind === 'webp' ? 'webp' : 'png');
  const rawName = session.file.name.replace(/\.[^.]+$/, '') || 'redacted-image';
  const safeName = rawName.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'redacted-image';

  return `${safeName}-redacted.${extension}`;
}

export default function RedactPage() {
  const { copy } = useI18n();
  const sessionRef = useRef<ImageSession | null>(null);
  const requestIdRef = useRef(0);
  const [session, setSession] = useState<ImageSession | null>(null);
  const editor = useRedactEditor({ resetKey: session?.resource.objectUrl ?? 'empty-redact-session' });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const { preview, openPreview, closePreview } = useBlobPreview();

  useUnsavedChangesGuard(Boolean(session) && editor.hasEdits);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      sessionRef.current?.close();
      sessionRef.current = null;
    };
  }, []);

  const previewSize = useMemo(() => (session ? getPreviewSize(session.naturalSize) : null), [session]);
  const resolutionLabel = useMemo(() => getResolutionLabel(session, copy.common.noImageLoaded), [copy.common.noImageLoaded, session]);
  const exportFormats = useMemo(
    () => [
      { label: copy.formats.original, value: 'original' as const },
      { label: copy.formats.png, value: 'png' as const },
      { label: copy.formats.webp, value: 'webp' as const }
    ],
    [copy.formats.original, copy.formats.png, copy.formats.webp]
  );

  const handlePick = async (file: File) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setError(null);
    setIsExportOpen(false);

    const validation = validateImageFile(file);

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
      editor.setMode('rectangle');
      editor.setEffect('blur');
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

  const handleModeChange = (mode: RedactMode) => {
    editor.setMode(mode);
  };

  const handleEffectChange = (effect: RedactEffect) => {
    editor.setEffect(effect);
  };

  const handleExport = async ({ format, quality }: ExportSheetSubmitPayload) => {
    if (!session || !previewSize || isExporting) {
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const result = await renderRedactExport({
        session,
        instructions: normalizeRedactObjectsForExport({
          objects: editor.objects,
          previewSize,
          sourceSize: session.naturalSize
        }),
        format,
        quality
      });

      downloadBlob(result.blob, getFilename(session, format, result.mimeType));
      setIsExportOpen(false);
    } catch (caughtError) {
      setError(getFallbackErrorMessage(caughtError, copy.errors.unableExportRedact));
    } finally {
      setIsExporting(false);
    }
  };

  const handlePreview = async () => {
    if (!session || !previewSize || isPreviewing) {
      return;
    }

    setIsPreviewing(true);
    setError(null);

    try {
      const result = await renderRedactExport({
        session,
        instructions: normalizeRedactObjectsForExport({
          objects: editor.objects,
          previewSize,
          sourceSize: session.naturalSize
        }),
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
        title={copy.redact.title}
        canExport={Boolean(session) && !isExporting && !isPreviewing}
        canPreview={Boolean(session && previewSize) && !isExporting && !isPreviewing}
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

        {!session || !previewSize ? (
          <div className={styles.intro}>
            <ImageDropzone
              title={copy.redact.dropzoneTitle}
              hint={copy.redact.dropzoneHint}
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
            <section className={styles.stagePanel} aria-label={copy.redact.editorAria}>
              <div
                className={styles.canvasViewport}
                style={{
                  aspectRatio: `${previewSize.width} / ${previewSize.height}`,
                  maxWidth: `${previewSize.width}px`
                }}
              >
                <RedactCanvas
                  key={session.resource.objectUrl}
                  className={styles.canvas}
                  imageElement={session.resource.image}
                  sourceSize={session.naturalSize}
                  previewSize={previewSize}
                  mode={editor.mode}
                  effect={editor.effect}
                  objects={editor.objects}
                  onObjectsChange={editor.setObjects}
                  ariaLabel={copy.redact.canvasAria}
                />
              </div>
            </section>

            <aside className={styles.metaPanel}>
              <p className={styles.eyebrow}>{copy.redact.metaEyebrow}</p>
              <h2 className={styles.metaTitle}>{session.file.name}</h2>
              <p className={styles.metaText}>
                {copy.redact.metaSourcePreview({
                  sourceWidth: session.naturalSize.width,
                  sourceHeight: session.naturalSize.height,
                  previewWidth: previewSize.width,
                  previewHeight: previewSize.height
                })}
              </p>
              <p className={styles.metaText}>
                {copy.redact.metaActiveInstruction({
                  mode: copy.redact.modes[editor.mode],
                  effect: copy.redact.effects[editor.effect],
                  resolution: resolutionLabel
                })}
              </p>
            </aside>
          </div>
        )}
      </main>

      {session ? (
        <BottomToolbar ariaLabel={copy.redact.actionsAria}>
          <div className={styles.toolGroup} role="group" aria-label={copy.redact.modeGroupAria}>
            <span className={styles.toolGroupLabel}>{copy.redact.modeLabel}</span>
            <button
              className={getToolButtonClass(editor.mode === 'rectangle')}
              type="button"
              aria-pressed={editor.mode === 'rectangle'}
              onClick={() => handleModeChange('rectangle')}
            >
              {copy.redact.modes.rectangle}
            </button>
            <button
              className={getToolButtonClass(editor.mode === 'brush')}
              type="button"
              aria-pressed={editor.mode === 'brush'}
              onClick={() => handleModeChange('brush')}
            >
              {copy.redact.modes.brush}
            </button>
          </div>

          <div className={styles.toolGroup} role="group" aria-label={copy.redact.effectGroupAria}>
            <span className={styles.toolGroupLabel}>{copy.redact.effectLabel}</span>
            <button
              className={getToolButtonClass(editor.effect === 'blur')}
              type="button"
              aria-pressed={editor.effect === 'blur'}
              onClick={() => handleEffectChange('blur')}
            >
              {copy.redact.effects.blur}
            </button>
            <button
              className={getToolButtonClass(editor.effect === 'mosaic')}
              type="button"
              aria-pressed={editor.effect === 'mosaic'}
              onClick={() => handleEffectChange('mosaic')}
            >
              {copy.redact.effects.mosaic}
            </button>
          </div>

          <div className={styles.toolGroup} role="group" aria-label={copy.redact.historyAria}>
            <button className={styles.toolButton} type="button" disabled={!editor.canUndo} onClick={editor.undo}>
              {copy.common.undo}
            </button>
            <button className={styles.toolButton} type="button" disabled={!editor.canRedo} onClick={editor.redo}>
              {copy.common.redo}
            </button>
            <button className={styles.toolButton} type="button" disabled={!editor.hasEdits} onClick={editor.reset}>
              {copy.common.reset}
            </button>
          </div>
        </BottomToolbar>
      ) : null}

      <ExportSheet
        open={isExportOpen}
        defaultFormat="original"
        resolutionLabel={resolutionLabel}
        formats={exportFormats}
        formatHint={copy.redact.exportHint}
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
