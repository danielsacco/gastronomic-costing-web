import { useTranslation } from "react-i18next";
import { formatNumber } from "./format-number";

function App() {
  const { i18n, t } = useTranslation();
  const locale = i18n.language.startsWith("es") ? "es-AR" : "en-AR";

  return (
    <main className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label={t("app.name")}>
          <span className="brand-mark" aria-hidden="true">
            GC
          </span>
          <span>{t("app.name")}</span>
        </a>
        <nav className="language-picker" aria-label={t("language.label")}>
          <button
            type="button"
            aria-pressed={i18n.language === "en"}
            onClick={() => void i18n.changeLanguage("en")}
          >
            {t("language.english")}
          </button>
          <button
            type="button"
            aria-pressed={i18n.language === "es"}
            onClick={() => void i18n.changeLanguage("es")}
          >
            {t("language.spanish")}
          </button>
        </nav>
      </header>
      <section className="welcome-panel" aria-labelledby="welcome-title">
        <p className="eyebrow">{t("app.eyebrow")}</p>
        <h1 id="welcome-title">{t("app.welcome")}</h1>
        <p className="welcome-copy">{t("app.description")}</p>
        <div className="locale-example">
          <span>{t("app.numberExample")}</span>
          <strong>{formatNumber(12345.6, locale)}</strong>
        </div>
      </section>
    </main>
  );
}

export default App;
