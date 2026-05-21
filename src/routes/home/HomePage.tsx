import { Link } from "react-router-dom";
import { useI18n } from "../../shared/i18n/I18nProvider";
import styles from "./HomePage.module.css";

export function HomePage() {
  const { copy } = useI18n();

  return (
    <section className={styles.page}>
      <section className={styles.hero} aria-labelledby="home-title">
        <h1 id="home-title" className={styles.title}>
          {copy.home.title}
        </h1>
        <p className={styles.lead}>{copy.home.lead}</p>
      </section>

      <nav className={styles.actions} aria-label={copy.home.primaryToolsAria}>
        <Link className={styles.card} to="/crop">
          <h2 className={styles.cardTitle}>{copy.home.cropTitle}</h2>
          <p className={styles.cardCopy}>{copy.home.cropCopy}</p>
        </Link>
        <Link className={styles.card} to="/redact">
          <h2 className={styles.cardTitle}>{copy.home.redactTitle}</h2>
          <p className={styles.cardCopy}>{copy.home.redactCopy}</p>
        </Link>
        <Link className={styles.card} to="/watermark">
          <h2 className={styles.cardTitle}>{copy.home.watermarkTitle}</h2>
          <p className={styles.cardCopy}>{copy.home.watermarkCopy}</p>
        </Link>
        <Link className={styles.card} to="/stitch">
          <h2 className={styles.cardTitle}>{copy.home.stitchTitle}</h2>
          <p className={styles.cardCopy}>{copy.home.stitchCopy}</p>
        </Link>
      </nav>

      <ul className={styles.trustRow} aria-label={copy.home.trustSignalsAria}>
        <li className={styles.trustItem}>{copy.home.localOnly}</li>
        <li className={styles.trustItem}>{copy.home.highQualityExport}</li>
        <li className={styles.trustItem}>{copy.home.mobileFriendly}</li>
      </ul>
    </section>
  );
}
