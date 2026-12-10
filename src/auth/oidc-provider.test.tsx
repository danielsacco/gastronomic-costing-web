import { render } from "@testing-library/react";
import { WebStorageStateStore } from "oidc-client-ts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OidcProvider } from "./oidc-provider";

const providerProps = vi.hoisted(() => ({
  value: {} as Record<string, unknown>,
}));

vi.mock("react-oidc-context", () => ({
  AuthProvider: (props: Record<string, unknown>) => {
    providerProps.value = props;
    return null;
  },
}));

describe("OidcProvider", () => {
  beforeEach(() => {
    vi.stubEnv(
      "VITE_OIDC_AUTHORITY",
      "http://localhost:8180/realms/gastronomic-costing-local",
    );
    vi.stubEnv("VITE_OIDC_CLIENT_ID", "gastronomic-costing-web");
    vi.stubEnv("VITE_OIDC_REDIRECT_URI", "http://localhost:5173/");
    vi.stubEnv("VITE_OIDC_POST_LOGOUT_REDIRECT_URI", "http://localhost:5173/");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it("uses authorization code flow and session storage", async () => {
    render(
      <OidcProvider>
        <div>Application</div>
      </OidcProvider>,
    );

    expect(providerProps.value).toMatchObject({
      authority: "http://localhost:8180/realms/gastronomic-costing-local",
      client_id: "gastronomic-costing-web",
      redirect_uri: "http://localhost:5173/",
      post_logout_redirect_uri: "http://localhost:5173/",
      response_type: "code",
      scope: "openid profile email",
      disablePKCE: false,
    });
    const userStore = providerProps.value.userStore as WebStorageStateStore;
    expect(userStore).toBeInstanceOf(WebStorageStateStore);
    const stateStore = providerProps.value.stateStore as WebStorageStateStore;
    expect(stateStore).toBeInstanceOf(WebStorageStateStore);
    window.sessionStorage.clear();
    window.localStorage.clear();
    await userStore.set("storage-check", "persisted");
    await stateStore.set("state-check", "temporary");
    expect(window.sessionStorage.length).toBe(2);
    expect(window.localStorage.length).toBe(0);

    const replaceState = vi
      .spyOn(window.history, "replaceState")
      .mockImplementation(() => undefined);
    const callback = providerProps.value.onSigninCallback as () => void;
    callback();
    expect(replaceState).toHaveBeenCalledWith(
      {},
      document.title,
      window.location.pathname,
    );
  });

  it("rejects incomplete OIDC settings", () => {
    vi.stubEnv("VITE_OIDC_CLIENT_ID", "");

    expect(() => render(<OidcProvider />)).toThrow(
      "All VITE_OIDC_* settings must be configured",
    );
  });
});
