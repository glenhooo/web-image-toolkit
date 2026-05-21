import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import styles from './PreviewDialog.module.css';

type PreviewDialogProps = {
  open: boolean;
  imageUrl?: string;
  resolutionLabel: string;
  onClose: () => void;
};

export function PreviewDialog({ open, imageUrl, resolutionLabel, onClose }: PreviewDialogProps) {
  const { copy } = useI18n();
  const titleId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialogRef.current?.focus();

    return () => {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [open]);

  if (!open || !imageUrl) {
    return null;
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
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
        ref={dialogRef}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
      >
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>{copy.previewDialog.eyebrow}</p>
            <h2 id={titleId} className={styles.title}>
              {copy.previewDialog.title}
            </h2>
          </div>
          <button className={styles.closeButton} type="button" onClick={onClose}>
            {copy.previewDialog.close}
          </button>
        </header>

        <div className={styles.metric}>
          <span>{copy.previewDialog.resolution}</span>
          <strong>{resolutionLabel}</strong>
        </div>

        <div className={styles.previewFrame}>
          <img className={styles.previewImage} src={imageUrl} alt={copy.previewDialog.alt} />
        </div>
      </section>
    </div>
  );
}
