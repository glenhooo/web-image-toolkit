import { Link } from 'react-router-dom';
import { useI18n } from '../../shared/i18n/I18nProvider';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  const { copy } = useI18n();

  return (
    <section className={styles.page}>
      <h1 className={styles.title}>{copy.notFound.title}</h1>
      <p className={styles.copy}>
        {copy.notFound.copy}
      </p>
      <Link className={styles.link} to="/">
        {copy.notFound.returnHome}
      </Link>
    </section>
  );
}
