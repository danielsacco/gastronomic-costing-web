import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "react-oidc-context";
import { useTranslation } from "react-i18next";
import { AuthSessionRequestError, fetchAuthSession } from "./auth/auth-session";
import type { AuthSession } from "./auth/auth-session";
import { BusinessesPanel } from "./businesses/businesses-panel";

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

  const signedInName =
    auth.user?.profile.name?.trim() ||
    auth.user?.profile.preferred_username?.trim() ||
    auth.user?.profile.email?.trim() ||
    (visibleSessionState.status === "ready"
      ? (visibleSessionState.session.email ??
        visibleSessionState.session.subject)
      : undefined) ||
    auth.user?.profile.sub;

  function renderHeader(
    businessSelector?: ReactNode,
    createBusinessButton?: ReactNode,
  ) {
    return (
      <header className="app-header">
        <a className="brand" href="/" aria-label={t("app.name")}>
          <span className="brand-mark" aria-hidden="true">
            GC
          </span>
          <span>{t("app.name")}</span>
        </a>
        <div className="app-header-tools">
          {businessSelector && (
            <div className="business-header-controls">
              {businessSelector}
              {createBusinessButton}
            </div>
          )}
          <div className="auth-actions">
            {auth.isAuthenticated && signedInName && (
              <span className="auth-user-name" title={signedInName}>
                {t("auth.signedInAs")} <strong>{signedInName}</strong>
              </span>
            )}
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
        </div>
        {(auth.error || authActionFailed) && (
          <p className="auth-error auth-header-error" role="alert">
            {t("auth.identityProviderError")}
          </p>
        )}
      </header>
    );
  }

  const sessionFeedback = (
    <>
      {auth.isLoading && (
        <p className="session-feedback" role="status">
          {t("auth.initializing")}
        </p>
      )}
      {auth.isAuthenticated && visibleSessionState.status === "loading" && (
        <p className="session-feedback" role="status">
          {t("auth.checkingSession")}
        </p>
      )}
      {auth.isAuthenticated && visibleSessionState.status === "error" && (
        <p className="auth-error session-feedback" role="alert">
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
    </>
  );

  return (
    <main className="app-shell">
      {auth.isAuthenticated && visibleSessionState.status === "ready" ? (
        <BusinessesPanel
          key={visibleSessionState.accessToken}
          accessToken={visibleSessionState.accessToken}
        >
          {({
            businessSelector,
            createBusinessButton,
            createBusinessForm,
            workspace,
          }) => (
            <>
              {renderHeader(businessSelector, createBusinessButton)}
              {sessionFeedback}
              {createBusinessForm}
              {workspace}
            </>
          )}
        </BusinessesPanel>
      ) : (
        <>
          {renderHeader()}
          {sessionFeedback}
        </>
      )}
    </main>
  );
}

export default App;
