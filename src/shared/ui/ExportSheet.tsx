import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import styles from './ExportSheet.module.css';

export type ExportSheetFormat = 'original' | 'png' | 'webp';

export type ExportSheetSubmitPayload = {
  format: ExportSheetFormat;
  quality?: number;
};

export type ExportSheetFormatOption = {
  label: string;
  value: ExportSheetFormat;
};

type ExportSheetProps = {
  open: boolean;
  defaultFormat?: ExportSheetFormat;
  resolutionLabel: string;
  formats: ExportSheetFormatOption[];
  formatHint: string;
  transparencyWarning?: string;
  onClose: () => void;
  onSubmit: (payload: ExportSheetSubmitPayload) => void;
};

const DEFAULT_QUALITY = 92;
const FALLBACK_FORMATS: ExportSheetFormatOption[] = [{ label: 'PNG', value: 'png' }];
const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'select:not([disabled])',
  'input:not([disabled])',
  'textarea:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

function isLossyFormat(format: ExportSheetFormat) {
  return format !== 'png';
}

function getEffectiveFormats(formats: ExportSheetFormatOption[]) {
  return formats.length > 0 ? formats : FALLBACK_FORMATS;
}

function resolveFormat(preferred: ExportSheetFormat | undefined, formats: ExportSheetFormatOption[]) {
  return formats.some((option) => option.value === preferred) ? preferred : formats[0].value;
}

function getFocusableElements(container: HTMLElement | null) {
  if (!container) {
    return [];
  }

  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hasAttribute('hidden') && element.getAttribute('aria-hidden') !== 'true'
  );
}

export function ExportSheet({
  open,
  defaultFormat,
  resolutionLabel,
  formats,
  formatHint,
  transparencyWarning,
  onClose,
  onSubmit
}: ExportSheetProps) {
  const { copy } = useI18n();
  const titleId = useId();
  const hintId = useId();
  const sheetRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const effectiveFormats = getEffectiveFormats(formats);
  const formatValuesKey = effectiveFormats.map((option) => option.value).join('|');
  const [format, setFormat] = useState<ExportSheetFormat>(() => resolveFormat(defaultFormat, effectiveFormats));
  const [quality, setQuality] = useState(DEFAULT_QUALITY);
  const showQuality = isLossyFormat(format);

  useEffect(() => {
    if (open) {
      setFormat(resolveFormat(defaultFormat, effectiveFormats));
      setQuality(DEFAULT_QUALITY);
    }
  }, [defaultFormat, formatValuesKey, open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTarget = getFocusableElements(sheetRef.current)[0] ?? sheetRef.current;
    focusTarget?.focus();

    return () => {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [open]);

  if (!open) {
    return null;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit({
      format,
      quality: showQuality ? quality / 100 : undefined
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }

    if (event.key !== 'Tab') {
      return;
    }

    const focusableElements = getFocusableElements(sheetRef.current);

    if (focusableElements.length === 0) {
      event.preventDefault();
      sheetRef.current?.focus();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements.at(-1);
    const activeElement = document.activeElement;

    if (event.shiftKey && (activeElement === firstElement || !sheetRef.current?.contains(activeElement))) {
      event.preventDefault();
      lastElement?.focus();
      return;
    }

    if (!event.shiftKey && activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  };

  const handleBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div className={styles.backdrop} role="presentation" onMouseDown={handleBackdropMouseDown}>
      <section
        ref={sheetRef}
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={hintId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.header}>
            <p className={styles.eyebrow}>{copy.exportSheet.eyebrow}</p>
            <h2 id={titleId} className={styles.title}>
              {copy.exportSheet.title}
            </h2>
            <p id={hintId} className={styles.hint}>
              {formatHint}
            </p>
          </div>

          <div className={styles.grid}>
            <label className={styles.field}>
              <span className={styles.label}>{copy.exportSheet.format}</span>
              <select
                className={styles.select}
                value={format}
                onChange={(event) => setFormat(event.currentTarget.value as ExportSheetFormat)}
              >
                {effectiveFormats.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <div className={styles.metric}>
              <span className={styles.label}>{copy.exportSheet.resolution}</span>
              <span className={styles.value}>{resolutionLabel}</span>
            </div>
          </div>

          {transparencyWarning ? (
            <p className={styles.warning} role="note">
              {transparencyWarning}
            </p>
          ) : null}

          {showQuality ? (
            <label className={styles.field}>
              <span className={styles.qualityHeader}>
                <span className={styles.label}>{copy.exportSheet.quality}</span>
                <span className={styles.value}>{quality}%</span>
              </span>
              <input
                className={styles.range}
                type="range"
                min="1"
                max="100"
                value={quality}
                aria-valuetext={`${quality}%`}
                onChange={(event) => setQuality(Number(event.currentTarget.value))}
              />
            </label>
          ) : null}

          <div className={styles.actions}>
            <button className={styles.secondaryButton} type="button" onClick={onClose}>
              {copy.exportSheet.cancel}
            </button>
            <button className={styles.primaryButton} type="submit">
              {copy.exportSheet.download}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
