import { AuthProvider } from "react-oidc-context";
import type { AuthProviderProps } from "react-oidc-context";
import { WebStorageStateStore } from "oidc-client-ts";
import type { PropsWithChildren } from "react";

function getOidcSettings(): AuthProviderProps {
  const authority = import.meta.env.VITE_OIDC_AUTHORITY;
  const clientId = import.meta.env.VITE_OIDC_CLIENT_ID;
  const redirectUri = import.meta.env.VITE_OIDC_REDIRECT_URI;
  const postLogoutRedirectUri = import.meta.env
    .VITE_OIDC_POST_LOGOUT_REDIRECT_URI;

  if (!authority || !clientId || !redirectUri || !postLogoutRedirectUri) {
    throw new Error("All VITE_OIDC_* settings must be configured");
  }

  return {
    authority,
    client_id: clientId,
    redirect_uri: redirectUri,
    post_logout_redirect_uri: postLogoutRedirectUri,
    response_type: "code",
    scope: "openid profile email",
    disablePKCE: false,
    stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
    onSigninCallback: () => {
      window.history.replaceState({}, document.title, window.location.pathname);
    },
  };
}

export function OidcProvider({ children }: PropsWithChildren) {
  return <AuthProvider {...getOidcSettings()}>{children}</AuthProvider>;
}
