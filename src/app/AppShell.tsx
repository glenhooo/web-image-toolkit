import { Link, Outlet } from "react-router-dom";
import { I18nProvider, useI18n } from "../shared/i18n/I18nProvider";
import styles from "./AppShell.module.css";

function LocalizedAppShell() {
  const { copy, toggleLocale } = useI18n();

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link className={styles.brand} to="/"></Link>
        <button
          className={styles.languageButton}
          type="button"
          aria-label={copy.app.languageSwitchLabel}
          onClick={toggleLocale}
        >
          {copy.app.languageSwitchText}
        </button>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}

export function AppShell() {
  return (
    <I18nProvider>
      <LocalizedAppShell />
    </I18nProvider>
  );
}
