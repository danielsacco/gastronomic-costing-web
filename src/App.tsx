import { useEffect, useState } from "react";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";
import { AuthSessionRequestError, fetchAuthSession } from "./auth/auth-session";
import type { AuthSession } from "./auth/auth-session";
import { BusinessesPanel } from "./businesses/businesses-panel";
import { formatNumber } from "./format-number";

type SessionState =
  | { status: "ready"; accessToken: string; session: AuthSession }
  | {
      status: "error";
      accessToken: string;
      reason: "api" | "network" | "missing-token";
      statusCode?: number;
    };

function App() {
  const auth = useAuth();
  const { i18n, t } = useTranslation();
  const locale = i18n.language.startsWith("es") ? "es-AR" : "en-AR";
  const accessToken = auth.user?.access_token;
  const [sessionState, setSessionState] = useState<SessionState | null>(null);
  const [authActionFailed, setAuthActionFailed] = useState(false);

  const visibleSessionState = !auth.isAuthenticated
    ? { status: "idle" as const }
    : !accessToken
      ? { status: "error" as const, reason: "missing-token" as const }
      : sessionState?.accessToken === accessToken
        ? sessionState
        : { status: "loading" as const };

  useEffect(() => {
    if (!auth.isAuthenticated || !accessToken) {
      return;
    }

    const controller = new AbortController();

    void fetchAuthSession(accessToken, controller.signal)
      .then((session) =>
        setSessionState({ status: "ready", accessToken, session }),
      )
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        if (error instanceof AuthSessionRequestError) {
          setSessionState({
            status: "error",
            accessToken,
            reason: "api",
            statusCode: error.status,
          });
          return;
        }

        setSessionState({ status: "error", accessToken, reason: "network" });
      });

    return () => controller.abort();
  }, [accessToken, auth.isAuthenticated]);

  function signIn() {
    setAuthActionFailed(false);
    void auth.signinRedirect().catch(() => setAuthActionFailed(true));
  }

  function signOut() {
    setAuthActionFailed(false);
    void auth.signoutRedirect().catch(() => setAuthActionFailed(true));
  }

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
      <section className="auth-panel" aria-labelledby="auth-title">
        <div>
          <p className="eyebrow">{t("auth.eyebrow")}</p>
          <h2 id="auth-title">{t("auth.title")}</h2>
        </div>
        <div className="auth-actions">
          {auth.isAuthenticated ? (
            <button
              className="auth-button"
              type="button"
              disabled={auth.isLoading || Boolean(auth.activeNavigator)}
              onClick={signOut}
            >
              {t("auth.signOut")}
            </button>
          ) : (
            <button
              className="auth-button"
              type="button"
              disabled={auth.isLoading || Boolean(auth.activeNavigator)}
              onClick={signIn}
            >
              {t("auth.signIn")}
            </button>
          )}
        </div>
        {auth.isLoading && <p role="status">{t("auth.initializing")}</p>}
        {auth.isAuthenticated && visibleSessionState.status === "loading" && (
          <p role="status">{t("auth.checkingSession")}</p>
        )}
        {auth.isAuthenticated && visibleSessionState.status === "ready" && (
          <p className="auth-session">
            {t("auth.signedInAs")}{" "}
            <strong>
              {visibleSessionState.session.email ??
                visibleSessionState.session.subject}
            </strong>
          </p>
        )}
        {auth.isAuthenticated && visibleSessionState.status === "error" && (
          <p className="auth-error" role="alert">
            {visibleSessionState.reason === "api"
              ? t("auth.sessionApiError", {
                  status: visibleSessionState.statusCode,
                })
              : t(
                  visibleSessionState.reason === "missing-token"
                    ? "auth.missingToken"
                    : "auth.sessionNetworkError",
                )}
          </p>
        )}
        {(auth.error || authActionFailed) && (
          <p className="auth-error" role="alert">
            {t("auth.identityProviderError")}
          </p>
        )}
      </section>
      <section className="welcome-panel" aria-labelledby="welcome-title">
        <p className="eyebrow">{t("app.eyebrow")}</p>
        <h1 id="welcome-title">{t("app.welcome")}</h1>
        <p className="welcome-copy">{t("app.description")}</p>
        <div className="locale-example">
          <span>{t("app.numberExample")}</span>
          <strong>{formatNumber(12345.6, locale)}</strong>
        </div>
      </section>
      {auth.isAuthenticated && visibleSessionState.status === "ready" && (
        <BusinessesPanel
          key={visibleSessionState.accessToken}
          accessToken={visibleSessionState.accessToken}
        />
      )}
    </main>
  );
}

export default App;
