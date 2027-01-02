import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  BusinessRequestError,
  createBusiness,
  fetchBusinesses,
} from "./businesses";
import type { Business } from "./businesses";
import { BusinessesPanel } from "./businesses-panel";
import i18n from "../i18n";

vi.mock("./businesses", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./businesses")>();
  return {
    ...actual,
    createBusiness: vi.fn(),
    fetchBusinesses: vi.fn(),
  };
});

vi.mock("../catalog/catalog-panel", async () => {
  const { useState } = await import("react");
  return {
    CatalogPanel: ({ business }: { business: Business }) => {
      const [draft, setDraft] = useState("");
      return (
        <section aria-label="Catalog mock">
          <p>Catalog for {business.name}</p>
          <label>
            Catalog draft
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          </label>
        </section>
      );
    },
  };
});

vi.mock("../energy-rates/energy-rates-panel", () => ({
  EnergyRatesPanel: ({
    business,
    onBusinessUpdated,
  }: {
    business: Business;
    onBusinessUpdated?: (updated: Business) => void;
  }) => (
    <section aria-label="Energy rates mock">
      <p>
        Energy rates for {business.name} ({business.timeZone})
      </p>
      <button
        type="button"
        onClick={() =>
          onBusinessUpdated?.({
            ...business,
            timeZone: "America/Argentina/Cordoba",
          })
        }
      >
        Update mock timezone
      </button>
    </section>
  ),
}));

vi.mock("../recipes/recipes-panel", () => ({
  RecipesPanel: ({ business }: { business: Business }) => (
    <section aria-label="Recipes mock">Recipes for {business.name}</section>
  ),
}));

const existingBusiness: Business = {
  id: "39bf15be-80ab-4b28-a1ef-0f7df0977d0f",
  name: "Existing bakery",
  currencyCode: "ARS",
  timeZone: "America/Argentina/Buenos_Aires",
  createdAt: "2026-12-10T12:00:00.000Z",
  role: "ADMINISTRATOR",
};

const createdBusiness: Business = {
  id: "bf0a3ab2-53a7-4e16-bc85-c509fe3a25da",
  name: "New bakery",
  currencyCode: "USD",
  timeZone: "America/Argentina/Buenos_Aires",
  createdAt: "2026-12-10T12:30:00.000Z",
  role: "ADMINISTRATOR",
};

describe("BusinessesPanel", () => {
  beforeEach(async () => {
    vi.mocked(fetchBusinesses).mockReset().mockResolvedValue([]);
    vi.mocked(createBusiness).mockReset();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  function renderBusinessesPanel() {
    return render(
      <BusinessesPanel accessToken="access-token">
        {({
          businessSelector,
          createBusinessButton,
          createBusinessForm,
          workspace,
        }) => (
          <>
            <header>
              {businessSelector}
              {createBusinessButton}
            </header>
            {createBusinessForm}
            {workspace}
          </>
        )}
      </BusinessesPanel>,
    );
  }

  it("lists businesses that belong to the authenticated user", async () => {
    vi.mocked(fetchBusinesses).mockResolvedValue([existingBusiness]);

    renderBusinessesPanel();

    expect(
      await screen.findByRole("option", { name: "Existing bakery (ARS)" }),
    ).toBeInTheDocument();
    expect(fetchBusinesses).toHaveBeenCalledWith(
      "access-token",
      expect.any(AbortSignal),
    );
  });

  it("opens and closes the catalog for a selected business", async () => {
    vi.mocked(fetchBusinesses).mockResolvedValue([existingBusiness]);
    const user = userEvent.setup();

    renderBusinessesPanel();

    await screen.findByRole("option", { name: "Existing bakery (ARS)" });
    await user.selectOptions(
      screen.getByLabelText("Business"),
      existingBusiness.id,
    );
    expect(screen.getByText("Catalog for Existing bakery")).toBeVisible();
    expect(
      screen.getByText(
        "Energy rates for Existing bakery (America/Argentina/Buenos_Aires)",
      ),
    ).not.toBeVisible();

    await user.click(screen.getByRole("button", { name: "Energy rates" }));
    expect(
      screen.getByText(
        "Energy rates for Existing bakery (America/Argentina/Buenos_Aires)",
      ),
    ).toBeVisible();

    await user.click(
      screen.getByRole("button", { name: "Update mock timezone" }),
    );
    expect(
      screen.getByText(
        "Energy rates for Existing bakery (America/Argentina/Cordoba)",
      ),
    ).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText("Business"), "");
    expect(
      screen.queryByText("Catalog for Existing bakery"),
    ).not.toBeInTheDocument();
  });

  it("opens the selected business in its recipes section and allows switching sections", async () => {
    vi.mocked(fetchBusinesses).mockResolvedValue([existingBusiness]);
    const user = userEvent.setup();

    renderBusinessesPanel();

    await screen.findByRole("option", { name: "Existing bakery (ARS)" });
    await user.selectOptions(
      screen.getByLabelText("Business"),
      existingBusiness.id,
    );

    const sectionButtons = screen
      .getByRole("navigation", { name: "Business sections" })
      .querySelectorAll("button");
    expect(Array.from(sectionButtons, (button) => button.textContent)).toEqual([
      "Catalog",
      "Recipes",
      "Energy rates",
    ]);

    await user.click(screen.getByRole("button", { name: "Recipes" }));
    expect(screen.getByText("Recipes for Existing bakery")).toBeVisible();
    expect(screen.getByText("Catalog for Existing bakery")).not.toBeVisible();

    await user.click(screen.getByRole("button", { name: "Catalog" }));

    expect(screen.getByText("Catalog for Existing bakery")).toBeVisible();
    expect(screen.getByText("Recipes for Existing bakery")).not.toBeVisible();
  });

  it("preserves the catalog state when switching business sections", async () => {
    vi.mocked(fetchBusinesses).mockResolvedValue([existingBusiness]);
    const user = userEvent.setup();

    renderBusinessesPanel();

    await screen.findByRole("option", { name: "Existing bakery (ARS)" });
    await user.selectOptions(
      screen.getByLabelText("Business"),
      existingBusiness.id,
    );
    await user.type(screen.getByLabelText("Catalog draft"), "Unsaved entry");
    await user.click(screen.getByRole("button", { name: "Recipes" }));
    expect(screen.getByLabelText("Catalog draft")).not.toBeVisible();

    await user.click(screen.getByRole("button", { name: "Catalog" }));
    expect(screen.getByLabelText("Catalog draft")).toHaveValue("Unsaved entry");
  });

  it("translates business controls into Spanish", async () => {
    const user = userEvent.setup();
    await act(async () => {
      await i18n.changeLanguage("es");
    });

    renderBusinessesPanel();

    expect(screen.getByLabelText("Negocio")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Nuevo negocio" }));
    expect(screen.getByLabelText("Nombre del negocio")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Crear negocio" }),
    ).toBeInTheDocument();
  });

  it("creates a business with its explicit currency and selects it", async () => {
    vi.mocked(createBusiness).mockResolvedValue(createdBusiness);
    const user = userEvent.setup();

    renderBusinessesPanel();

    await user.click(screen.getByRole("button", { name: "New business" }));

    await user.type(screen.getByLabelText("Business name"), "New bakery");
    await user.type(screen.getByLabelText("Currency code"), "usd");
    await user.click(screen.getByRole("button", { name: "Create business" }));

    expect(
      await screen.findByRole("option", { name: "New bakery (USD)" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Business")).toHaveValue(createdBusiness.id);
    expect(createBusiness).toHaveBeenCalledWith("access-token", {
      name: "New bakery",
      currencyCode: "USD",
    });
  });

  it("shows API failures instead of silently ignoring them", async () => {
    vi.mocked(createBusiness).mockRejectedValue(new BusinessRequestError(400));
    const user = userEvent.setup();

    renderBusinessesPanel();

    await user.click(screen.getByRole("button", { name: "New business" }));

    await user.type(screen.getByLabelText("Business name"), "New bakery");
    await user.type(screen.getByLabelText("Currency code"), "ARS");
    await user.click(screen.getByRole("button", { name: "Create business" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The API could not create the business (400).",
    );
  });

  it("submits an explicit IANA time zone when supplied during business creation", async () => {
    const madridBusiness: Business = {
      ...createdBusiness,
      name: "Madrid bakery",
      currencyCode: "EUR",
      timeZone: "Europe/Madrid",
    };
    vi.mocked(createBusiness).mockResolvedValue(madridBusiness);
    const user = userEvent.setup();

    renderBusinessesPanel();

    await user.click(screen.getByRole("button", { name: "New business" }));

    await user.type(screen.getByLabelText("Business name"), "Madrid bakery");
    await user.type(screen.getByLabelText("Currency code"), "EUR");
    await user.type(screen.getByLabelText("Time zone"), "Europe/Madrid");
    await user.click(screen.getByRole("button", { name: "Create business" }));

    expect(createBusiness).toHaveBeenCalledWith("access-token", {
      name: "Madrid bakery",
      currencyCode: "EUR",
      timeZone: "Europe/Madrid",
    });
    expect(
      await screen.findByRole("option", { name: "Madrid bakery (EUR)" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Business")).toHaveValue(madridBusiness.id);
  });
});
