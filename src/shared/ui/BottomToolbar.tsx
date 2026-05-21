import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import styles from './BottomToolbar.module.css';

type BottomToolbarProps = {
  children: ReactNode;
  ariaLabel?: string;
};

export function BottomToolbar({ children, ariaLabel }: BottomToolbarProps) {
  const { copy } = useI18n();

  return (
    <div className={styles.shell}>
      <div className={styles.toolbar} role="toolbar" aria-label={ariaLabel ?? copy.common.editorActions}>
        {children}
      </div>
    </div>
  );
}
