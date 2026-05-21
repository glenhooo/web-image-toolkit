import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { detectImageCapabilities } from '../../shared/image/capabilities';
import { downloadBlob } from '../../shared/image/download';
import { validateImageFile } from '../../shared/image/fileValidation';
import { openImageSession } from '../../shared/image/session';
import type { ExportRequestKind, ImageSession, ImageSize } from '../../shared/image/types';
import { getFallbackErrorMessage, getImageValidationErrorMessage } from '../../shared/i18n/imageErrorMessages';
import { useI18n } from '../../shared/i18n/I18nProvider';
import { EditorTopBar } from '../../shared/ui/EditorTopBar';
import { ExportSheet, type ExportSheetSubmitPayload } from '../../shared/ui/ExportSheet';
import { ImageDropzone } from '../../shared/ui/ImageDropzone';
import { PreviewDialog } from '../../shared/ui/PreviewDialog';
import { useBlobPreview } from '../../shared/ui/useBlobPreview';
import { useUnsavedChangesGuard } from '../../shared/ui/useUnsavedChangesGuard';
import { renderWatermarkExport } from './renderWatermarkExport';
import {
  DEFAULT_TEXT_WATERMARK_SETTINGS,
  WATERMARK_POSITION_PRESETS,
  areWatermarkSettingsEqual,
  type TextWatermarkSettings,
  type WatermarkPositionPreset
} from './state/watermarkTypes';
import styles from './WatermarkPage.module.css';

const MAX_PREVIEW_SIZE: ImageSize = { width: 1120, height: 720 };
const MAX_PREVIEW_TILES = 360;

type PreviewPoint = {
  x: number;
  y: number;
};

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

function getFilename(session: ImageSession, requestKind: ExportRequestKind, mimeType: string) {
  const extensionByMime: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp'
  };
  const extension = extensionByMime[mimeType] ?? (requestKind === 'webp' ? 'webp' : 'png');
  const rawName = session.file.name.replace(/\.[^.]+$/, '') || 'watermarked-image';
  const safeName = rawName.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'watermarked-image';

  return `${safeName}-watermark.${extension}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function toNumber(value: string, fallback: number) {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
}

function getPreviewPoints(settings: TextWatermarkSettings, sourceSize: ImageSize, previewSize: ImageSize): PreviewPoint[] {
  const originX = previewSize.width * (settings.xPercent / 100);
  const originY = previewSize.height * (settings.yPercent / 100);

  if (!settings.repeat) {
    return [{ x: originX, y: originY }];
  }

  const scaleX = previewSize.width / Math.max(1, sourceSize.width);
  const scaleY = previewSize.height / Math.max(1, sourceSize.height);
  const spacingX = Math.max(12, settings.spacingX * scaleX);
  const spacingY = Math.max(12, settings.spacingY * scaleY);
  const columnsBefore = Math.ceil(originX / spacingX) + 1;
  const rowsBefore = Math.ceil(originY / spacingY) + 1;
  const startX = originX - columnsBefore * spacingX;
  const startY = originY - rowsBefore * spacingY;
  const endX = previewSize.width + spacingX;
  const endY = previewSize.height + spacingY;
  const points: PreviewPoint[] = [];

  for (let y = startY; y <= endY && points.length < MAX_PREVIEW_TILES; y += spacingY) {
    for (let x = startX; x <= endX && points.length < MAX_PREVIEW_TILES; x += spacingX) {
      points.push({ x, y });
    }
  }

  return points;
}

function getPresetButtonClass(isActive: boolean) {
  return `${styles.presetButton} ${isActive ? styles.activePresetButton : ''}`;
}

export default function WatermarkPage() {
  const { copy } = useI18n();
  const sessionRef = useRef<ImageSession | null>(null);
  const requestIdRef = useRef(0);
  const [session, setSession] = useState<ImageSession | null>(null);
  const [settings, setSettings] = useState<TextWatermarkSettings>(DEFAULT_TEXT_WATERMARK_SETTINGS);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const { preview, openPreview, closePreview } = useBlobPreview();

  const hasSettingsEdits = !areWatermarkSettingsEqual(settings, DEFAULT_TEXT_WATERMARK_SETTINGS);
  useUnsavedChangesGuard(Boolean(session) && hasSettingsEdits);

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
  const previewText = settings.text.trim();
  const previewPoints = useMemo(
    () => (session && previewSize && previewText ? getPreviewPoints(settings, session.naturalSize, previewSize) : []),
    [previewSize, previewText, session, settings]
  );
  const previewTextStyle = useMemo<CSSProperties>(() => {
    if (!session || !previewSize) {
      return {};
    }

    const scale = previewSize.width / Math.max(1, session.naturalSize.width);

    return {
      color: settings.color,
      opacity: settings.opacity,
      fontSize: `${Math.max(9, settings.fontSize * scale)}px`,
      transform: `translate(-50%, -50%) rotate(${settings.angle}deg)`
    };
  }, [previewSize, session, settings.angle, settings.color, settings.fontSize, settings.opacity]);

  const updateSettings = <Key extends keyof TextWatermarkSettings>(key: Key, value: TextWatermarkSettings[Key]) => {
    setSettings((currentSettings) => ({
      ...currentSettings,
      [key]: value
    }));
  };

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
      setSettings(DEFAULT_TEXT_WATERMARK_SETTINGS);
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

  const handlePositionPreset = (presetId: WatermarkPositionPreset) => {
    const preset = WATERMARK_POSITION_PRESETS.find((candidate) => candidate.id === presetId);

    if (!preset) {
      return;
    }

    setSettings((currentSettings) => ({
      ...currentSettings,
      xPercent: preset.xPercent,
      yPercent: preset.yPercent
    }));
  };

  const handleExport = async ({ format, quality }: ExportSheetSubmitPayload) => {
    if (!session || isExporting) {
      return;
    }

    setIsExporting(true);
    setError(null);

    try {
      const result = await renderWatermarkExport({
        session,
        settings,
        format,
        quality
      });

      downloadBlob(result.blob, getFilename(session, format, result.mimeType));
      setIsExportOpen(false);
    } catch (caughtError) {
      setError(getFallbackErrorMessage(caughtError, copy.errors.unableExportWatermark));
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
      const result = await renderWatermarkExport({
        session,
        settings,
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
        title={copy.watermark.title}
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

        {!session || !previewSize ? (
          <div className={styles.intro}>
            <ImageDropzone
              title={copy.watermark.dropzoneTitle}
              hint={copy.watermark.dropzoneHint}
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
            <section className={styles.stagePanel} aria-label={copy.watermark.editorAria}>
              <div
                className={styles.previewViewport}
                style={{
                  aspectRatio: `${previewSize.width} / ${previewSize.height}`,
                  maxWidth: `${previewSize.width}px`
                }}
              >
                <img className={styles.previewImage} src={session.resource.objectUrl} alt={copy.watermark.previewAlt} draggable={false} />
                <div className={styles.watermarkOverlay} aria-hidden="true">
                  {previewPoints.map((point, index) => (
                    <span
                      className={styles.watermarkText}
                      key={`${Math.round(point.x)}-${Math.round(point.y)}-${index}`}
                      style={{
                        ...previewTextStyle,
                        left: `${point.x}px`,
                        top: `${point.y}px`
                      }}
                    >
                      {previewText}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            <aside className={styles.controlPanel} aria-label={copy.watermark.settingsAria}>
              <p className={styles.eyebrow}>{copy.watermark.metaEyebrow}</p>
              <h2 className={styles.metaTitle}>{session.file.name}</h2>
              <p className={styles.metaText}>
                {copy.watermark.metaSourcePreview({
                  sourceWidth: session.naturalSize.width,
                  sourceHeight: session.naturalSize.height,
                  previewWidth: previewSize.width,
                  previewHeight: previewSize.height
                })}
              </p>

              <label className={styles.field}>
                <span className={styles.label}>{copy.watermark.textLabel}</span>
                <input
                  className={styles.textInput}
                  value={settings.text}
                  onChange={(event) => updateSettings('text', event.currentTarget.value)}
                />
              </label>

              <div className={styles.fieldset} role="group" aria-label={copy.watermark.positionGroupAria}>
                <span className={styles.label}>{copy.watermark.positionLabel}</span>
                <div className={styles.presetGrid}>
                  {WATERMARK_POSITION_PRESETS.map((preset) => {
                    const isActive = settings.xPercent === preset.xPercent && settings.yPercent === preset.yPercent;

                    return (
                      <button
                        className={getPresetButtonClass(isActive)}
                        type="button"
                        key={preset.id}
                        aria-pressed={isActive}
                        onClick={() => handlePositionPreset(preset.id)}
                      >
                        {copy.watermark.positions[preset.id]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className={styles.rangeLabel}>
                <span>{copy.watermark.xPosition}</span>
                <input
                  className={styles.range}
                  type="range"
                  min="0"
                  max="100"
                  value={settings.xPercent}
                  aria-valuetext={`${settings.xPercent}%`}
                  onChange={(event) => updateSettings('xPercent', clamp(toNumber(event.currentTarget.value, settings.xPercent), 0, 100))}
                />
                <output>{Math.round(settings.xPercent)}%</output>
              </label>

              <label className={styles.rangeLabel}>
                <span>{copy.watermark.yPosition}</span>
                <input
                  className={styles.range}
                  type="range"
                  min="0"
                  max="100"
                  value={settings.yPercent}
                  aria-valuetext={`${settings.yPercent}%`}
                  onChange={(event) => updateSettings('yPercent', clamp(toNumber(event.currentTarget.value, settings.yPercent), 0, 100))}
                />
                <output>{Math.round(settings.yPercent)}%</output>
              </label>

              <label className={styles.checkLabel}>
                <input
                  type="checkbox"
                  checked={settings.repeat}
                  onChange={(event) => updateSettings('repeat', event.currentTarget.checked)}
                />
                <span>{copy.watermark.repeatLabel}</span>
              </label>

              <label className={styles.rangeLabel}>
                <span>{copy.watermark.spacingX}</span>
                <input
                  className={styles.range}
                  type="range"
                  min="80"
                  max="640"
                  step="10"
                  value={settings.spacingX}
                  disabled={!settings.repeat}
                  onChange={(event) => updateSettings('spacingX', clamp(toNumber(event.currentTarget.value, settings.spacingX), 80, 640))}
                />
                <output>{Math.round(settings.spacingX)}px</output>
              </label>

              <label className={styles.rangeLabel}>
                <span>{copy.watermark.spacingY}</span>
                <input
                  className={styles.range}
                  type="range"
                  min="80"
                  max="640"
                  step="10"
                  value={settings.spacingY}
                  disabled={!settings.repeat}
                  onChange={(event) => updateSettings('spacingY', clamp(toNumber(event.currentTarget.value, settings.spacingY), 80, 640))}
                />
                <output>{Math.round(settings.spacingY)}px</output>
              </label>

              <label className={styles.rangeLabel}>
                <span>{copy.watermark.angle}</span>
                <input
                  className={styles.range}
                  type="range"
                  min="-90"
                  max="90"
                  value={settings.angle}
                  aria-valuetext={`${settings.angle}°`}
                  onChange={(event) => updateSettings('angle', clamp(toNumber(event.currentTarget.value, settings.angle), -90, 90))}
                />
                <output>{Math.round(settings.angle)}°</output>
              </label>

              <label className={styles.rangeLabel}>
                <span>{copy.watermark.fontSize}</span>
                <input
                  className={styles.range}
                  type="range"
                  min="12"
                  max="240"
                  value={settings.fontSize}
                  onChange={(event) => updateSettings('fontSize', clamp(toNumber(event.currentTarget.value, settings.fontSize), 12, 240))}
                />
                <output>{Math.round(settings.fontSize)}px</output>
              </label>

              <label className={styles.rangeLabel}>
                <span>{copy.watermark.opacity}</span>
                <input
                  className={styles.range}
                  type="range"
                  min="0"
                  max="100"
                  value={Math.round(settings.opacity * 100)}
                  aria-valuetext={`${Math.round(settings.opacity * 100)}%`}
                  onChange={(event) =>
                    updateSettings('opacity', clamp(toNumber(event.currentTarget.value, Math.round(settings.opacity * 100)), 0, 100) / 100)
                  }
                />
                <output>{Math.round(settings.opacity * 100)}%</output>
              </label>

              <label className={styles.colorLabel}>
                <span>{copy.watermark.color}</span>
                <input className={styles.colorInput} type="color" value={settings.color} onChange={(event) => updateSettings('color', event.currentTarget.value)} />
              </label>

              <button className={styles.resetButton} type="button" disabled={!hasSettingsEdits} onClick={() => setSettings(DEFAULT_TEXT_WATERMARK_SETTINGS)}>
                {copy.watermark.resetSettings}
              </button>
            </aside>
          </div>
        )}
      </main>

      <ExportSheet
        open={isExportOpen}
        defaultFormat="original"
        resolutionLabel={resolutionLabel}
        formats={exportFormats}
        formatHint={copy.watermark.exportHint}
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
