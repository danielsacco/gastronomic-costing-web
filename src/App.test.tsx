import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import App from "./App";
import i18n from "./i18n";

describe("App", () => {
  beforeEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("renders the English content and Argentina number formatting", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Know the cost behind every dish." }),
    ).toBeInTheDocument();
    expect(screen.getByText("12,345.6")).toBeInTheDocument();
  });

  it("switches all visible content to Spanish", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Español" }));

    expect(
      screen.getByRole("heading", {
        name: "Conocé el costo detrás de cada plato.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("12.345,6")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Español" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "English" }));

    expect(
      screen.getByRole("heading", { name: "Know the cost behind every dish." }),
    ).toBeInTheDocument();
  });
});
