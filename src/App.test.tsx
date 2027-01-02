import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { AuthSessionRequestError, fetchAuthSession } from "./auth/auth-session";
import type { BusinessesPanelContent } from "./businesses/businesses-panel";
import App from "./App";
import i18n from "./i18n";

const authState = vi.hoisted(() => ({
  isLoading: false,
  isAuthenticated: false,
  user: null as {
    access_token: string;
    profile: {
      email?: string;
      name?: string;
      preferred_username?: string;
      sub?: string;
    };
  } | null,
  error: undefined as Error | undefined,
  activeNavigator: undefined as string | undefined,
  signinRedirect: vi.fn(),
  signoutRedirect: vi.fn(),
}));

vi.mock("react-oidc-context", () => ({
  useAuth: () => authState,
}));

vi.mock("./auth/auth-session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./auth/auth-session")>();
  return { ...actual, fetchAuthSession: vi.fn() };
});

vi.mock("./businesses/businesses-panel", () => ({
  BusinessesPanel: ({
    accessToken,
    children,
  }: {
    accessToken: string;
    children: (content: BusinessesPanelContent) => ReactNode;
  }) =>
    children({
      businessSelector: (
        <select aria-label="Business">
          <option value="">Select a business</option>
        </select>
      ),
      createBusinessButton: <button type="button">New business</button>,
      createBusinessForm: null,
      workspace: <div>Businesses for {accessToken}</div>,
    }),
}));

describe("App", () => {
  beforeEach(async () => {
    Object.assign(authState, {
      isLoading: false,
      isAuthenticated: false,
      user: null,
      error: undefined,
      activeNavigator: undefined,
    });
    authState.signinRedirect.mockReset().mockResolvedValue(undefined);
    authState.signoutRedirect.mockReset().mockResolvedValue(undefined);
    vi.mocked(fetchAuthSession).mockReset();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("renders a compact header without the marketing introduction", () => {
    render(<App />);

    expect(
      screen.getByRole("banner").querySelector(".brand"),
    ).toHaveTextContent("Gastronomic Costing");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByText("Know the cost behind every dish.")).toBeNull();
    expect(screen.queryByText("Argentina locale example")).toBeNull();
    expect(screen.queryByText("Sign in to continue")).toBeNull();
  });

  it("switches all visible content to Spanish", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Español" }));

    expect(
      screen.getByRole("banner").querySelector(".brand"),
    ).toHaveTextContent("Costeo Gastronómico");
    expect(screen.getByRole("button", { name: "Español" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "English" }));

    expect(
      screen.getByRole("banner").querySelector(".brand"),
    ).toHaveTextContent("Gastronomic Costing");
  });

  it("starts sign-in through the OIDC provider", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(authState.signinRedirect).toHaveBeenCalledOnce();
  });

  it("verifies the authenticated session with the access token", async () => {
    authState.isAuthenticated = true;
    authState.user = {
      access_token: "local-access-token",
      profile: { name: "Chef Maria", sub: "local-user" },
    };
    vi.mocked(fetchAuthSession).mockResolvedValue({
      subject: "local-user",
      email: "chef@example.test",
    });

    render(<App />);

    await screen.findByRole("button", { name: "Sign out" });
    await screen.findByText("Businesses for local-access-token");
    expect(
      screen.getByRole("banner").querySelector(".auth-user-name"),
    ).toHaveTextContent("Chef Maria");
    expect(fetchAuthSession).toHaveBeenCalledWith(
      "local-access-token",
      expect.any(AbortSignal),
    );
    expect(
      screen.getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("banner")).getByRole("combobox", {
        name: "Business",
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("banner")).getByRole("button", {
        name: "New business",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Businesses for local-access-token"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Sign in to continue")).toBeNull();
  });

  it("shows an API error when session validation fails", async () => {
    authState.isAuthenticated = true;
    authState.user = {
      access_token: "expired-access-token",
      profile: { name: "Chef Maria", sub: "local-user" },
    };
    vi.mocked(fetchAuthSession).mockRejectedValue(
      new AuthSessionRequestError(401),
    );

    render(<App />);

    expect(
      await screen.findByText("The API rejected the session request (401)."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New business" })).toBeNull();
    expect(screen.queryByText("Sign in to continue")).toBeNull();
  });

  it("reports missing access tokens and API connectivity failures", async () => {
    authState.isAuthenticated = true;
    const { rerender } = render(<App />);

    expect(
      screen.getByText("No access token is available for this session."),
    ).toBeInTheDocument();

    authState.user = {
      access_token: "local-access-token",
      profile: { name: "Chef Maria", sub: "local-user" },
    };
    vi.mocked(fetchAuthSession).mockRejectedValue(new Error("network error"));
    rerender(<App />);

    expect(
      await screen.findByText(
        "Could not reach the API to verify your session.",
      ),
    ).toBeInTheDocument();
  });

  it("reports identity provider failures", async () => {
    const user = userEvent.setup();
    authState.signinRedirect.mockRejectedValue(new Error("sign-in failed"));
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("The identity provider request failed."),
    ).toBeInTheDocument();
  });

  it("logs out through the OIDC provider", async () => {
    const user = userEvent.setup();
    authState.isAuthenticated = true;
    authState.user = {
      access_token: "local-access-token",
      profile: { name: "Chef Maria", sub: "local-user" },
    };
    vi.mocked(fetchAuthSession).mockResolvedValue({ subject: "local-user" });
    render(<App />);

    await screen.findByText("Businesses for local-access-token");
    await user.click(await screen.findByRole("button", { name: "Sign out" }));

    expect(authState.signoutRedirect).toHaveBeenCalledOnce();
  });
});
