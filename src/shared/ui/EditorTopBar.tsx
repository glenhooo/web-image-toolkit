import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nProvider';
import styles from './EditorTopBar.module.css';

type EditorTopBarProps = {
  title: string;
  canExport: boolean;
  canPreview?: boolean;
  isPreviewing?: boolean;
  onPreview?: () => void;
  onExport: () => void;
};

export function EditorTopBar({ title, canExport, canPreview = canExport, isPreviewing = false, onPreview, onExport }: EditorTopBarProps) {
  const { copy } = useI18n();

  return (
    <header className={styles.topBar}>
      <Link className={styles.backLink} to="/">
        {copy.common.home}
      </Link>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.actions}>
        {onPreview ? (
          <button className={styles.previewButton} type="button" disabled={!canPreview || isPreviewing} onClick={onPreview}>
            {isPreviewing ? copy.common.previewing : copy.common.preview}
          </button>
        ) : null}
        <button className={styles.exportButton} type="button" disabled={!canExport} onClick={onExport}>
          {copy.common.export}
        </button>
      </div>
    </header>
  );
}
