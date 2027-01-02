import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Business } from "../businesses/businesses";
import {
  addIngredientPrice,
  archiveIngredient,
  CatalogRequestError,
  createCategory,
  createIngredient,
  fetchCategories,
  fetchCompatibleUnits,
  fetchIngredient,
  fetchIngredientPrices,
  fetchIngredients,
  renameCategory,
  restoreIngredient,
  updateIngredient,
} from "./catalog";
import type { Category, Ingredient, IngredientPrice } from "./catalog";
import { CatalogPanel } from "./catalog-panel";
import i18n from "../i18n";

vi.mock("./catalog", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./catalog")>();
  return {
    ...actual,
    addIngredientPrice: vi.fn(),
    archiveIngredient: vi.fn(),
    createCategory: vi.fn(),
    createIngredient: vi.fn(),
    fetchCategories: vi.fn(),
    fetchCompatibleUnits: vi.fn(),
    fetchIngredient: vi.fn(),
    fetchIngredientPrices: vi.fn(),
    fetchIngredients: vi.fn(),
    renameCategory: vi.fn(),
    restoreIngredient: vi.fn(),
    updateIngredient: vi.fn(),
  };
});

const business: Business = {
  id: "39bf15be-80ab-4b28-a1ef-0f7df0977d0f",
  name: "Existing bakery",
  currencyCode: "ARS",
  timeZone: "America/Argentina/Buenos_Aires",
  createdAt: "2026-12-10T12:00:00.000Z",
  role: "ADMINISTRATOR",
};

const ingredientCategory: Category = {
  id: "bfe1e525-99bf-4809-8a09-166eb3df42f7",
  name: "Dry goods",
  type: "INGREDIENT",
  createdAt: "2026-12-10T12:00:00.000Z",
  updatedAt: "2026-12-10T12:00:00.000Z",
};

const currentPrice: IngredientPrice = {
  id: "ae432ba8-46a1-44ed-b0ef-3095637e5d6e",
  purchaseUnit: "kg",
  packageQuantity: "1",
  packagePrice: "1250.00",
  unitCost: "1250",
  currencyCode: "ARS",
  effectiveAt: "2026-12-10T12:00:00.000Z",
  createdAt: "2026-12-10T12:00:00.000Z",
  source: "Supplier invoice",
};

const ingredient: Ingredient = {
  id: "2b113b4f-7019-436e-a5ab-dd565c59fb18",
  name: "Bread flour",
  purchaseUnit: "kg",
  code: "FLOUR-01",
  brand: "Local mill",
  description: "High-protein flour",
  categoryId: ingredientCategory.id,
  archivedAt: null,
  currentPrice,
  createdAt: "2026-12-10T12:00:00.000Z",
  updatedAt: "2026-12-10T12:00:00.000Z",
};

describe("CatalogPanel", () => {
  beforeEach(async () => {
    vi.mocked(fetchCategories).mockReset().mockResolvedValue([]);
    vi.mocked(fetchIngredients).mockReset().mockResolvedValue([]);
    vi.mocked(fetchCompatibleUnits).mockReset().mockResolvedValue(["kg", "g"]);
    vi.mocked(fetchIngredient).mockReset();
    vi.mocked(createCategory).mockReset();
    vi.mocked(createIngredient).mockReset();
    vi.mocked(renameCategory).mockReset();
    vi.mocked(updateIngredient).mockReset();
    vi.mocked(archiveIngredient).mockReset();
    vi.mocked(restoreIngredient).mockReset();
    vi.mocked(addIngredientPrice).mockReset();
    vi.mocked(fetchIngredientPrices).mockReset().mockResolvedValue([]);
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("creates categories and ingredients with their initial package prices", async () => {
    const newCategory: Category = {
      ...ingredientCategory,
      id: "bfe1e525-99bf-4809-8a09-166eb3df42f8",
    };
    const recipeCategory: Category = {
      ...ingredientCategory,
      id: "bfe1e525-99bf-4809-8a09-166eb3df42f9",
      name: "Breads",
      type: "RECIPE",
    };
    const newIngredient: Ingredient = {
      ...ingredient,
      id: "2b113b4f-7019-436e-a5ab-dd565c59fb19",
      categoryId: newCategory.id,
      currentPrice: { ...currentPrice, packagePrice: "12.50", unitCost: "5" },
    };
    vi.mocked(createCategory)
      .mockResolvedValueOnce(recipeCategory)
      .mockResolvedValueOnce(newCategory);
    vi.mocked(createIngredient).mockResolvedValue(newIngredient);
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    expect(screen.queryByLabelText("Ingredient name")).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Categories" }));
    expect(screen.queryByLabelText("Category name")).not.toBeInTheDocument();
    await user.click(
      await screen.findByRole("button", { name: "Add category" }),
    );
    await screen.findByLabelText("Category name");
    await user.selectOptions(screen.getByLabelText("Category type"), "RECIPE");
    await user.type(screen.getByLabelText("Category name"), "Breads");
    await user.click(screen.getByRole("button", { name: "Create category" }));
    expect(createCategory).toHaveBeenNthCalledWith(
      1,
      "access-token",
      business.id,
      { name: "Breads", type: "RECIPE" },
    );

    await user.click(screen.getByRole("button", { name: "Add category" }));
    await user.selectOptions(
      screen.getByLabelText("Category type"),
      "INGREDIENT",
    );
    await user.type(screen.getByLabelText("Category name"), "Dry goods");
    await user.click(screen.getByRole("button", { name: "Create category" }));
    expect(createCategory).toHaveBeenNthCalledWith(
      2,
      "access-token",
      business.id,
      { name: "Dry goods", type: "INGREDIENT" },
    );

    await user.click(screen.getByRole("tab", { name: "Ingredients" }));
    expect(screen.queryByLabelText("Ingredient name")).not.toBeInTheDocument();
    await user.click(
      await screen.findByRole("button", { name: "Add ingredient" }),
    );
    await user.type(screen.getByLabelText("Ingredient name"), "Bread flour");
    await user.selectOptions(
      screen.getByLabelText("Ingredient category"),
      newCategory.id,
    );
    await user.selectOptions(screen.getByLabelText("Purchase unit"), "kg");
    await user.type(screen.getByLabelText("Package quantity"), "2.5");
    await user.type(screen.getByLabelText("Total package price"), "12.50");
    await user.type(screen.getByLabelText("Code"), "FLOUR-01");
    await user.type(screen.getByLabelText("Brand"), "Local mill");
    await user.type(screen.getByLabelText("Description"), "High-protein flour");
    await user.type(screen.getByLabelText("Source"), "Supplier invoice");
    await user.type(screen.getByLabelText("Note"), "Organic harvest");
    await user.click(screen.getByRole("button", { name: "Create ingredient" }));

    expect(createIngredient).toHaveBeenCalledWith("access-token", business.id, {
      name: "Bread flour",
      purchaseUnit: "kg",
      packageQuantity: "2.5",
      packagePrice: "12.50",
      categoryId: newCategory.id,
      code: "FLOUR-01",
      brand: "Local mill",
      description: "High-protein flour",
      source: "Supplier invoice",
      note: "Organic harvest",
    });
    expect(await screen.findByText("Bread flour")).toBeInTheDocument();
    expect(screen.getByText("5 ARS/kg")).toBeInTheDocument();
  });

  it("keeps the ingredient draft when switching catalog tabs", async () => {
    const user = userEvent.setup();
    render(<CatalogPanel accessToken="access-token" business={business} />);

    await user.click(
      await screen.findByRole("button", { name: "Add ingredient" }),
    );
    expect(
      screen.getByRole("region", { name: "Catalog for Existing bakery" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Business catalog")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Manage ingredient and recipe categories/),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Package sizes and prices are retained as an auditable history.",
      ),
    ).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("Ingredient name"), "Draft flour");
    await user.click(screen.getByRole("tab", { name: "Categories" }));
    expect(screen.getByRole("tabpanel", { name: "Categories" })).toBeVisible();
    expect(
      screen.queryByRole("button", { name: "Close catalog" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Ingredients" }));
    expect(screen.getByLabelText("Ingredient name")).toHaveValue("Draft flour");
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Categories" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByLabelText("Ingredient name")).toHaveValue("Draft flour");
  });

  it("renames categories and edits ingredient metadata", async () => {
    const renamedCategory = { ...ingredientCategory, name: "Baking supplies" };
    const updatedIngredient = {
      ...ingredient,
      name: "Organic bread flour",
      categoryId: null,
    };
    vi.mocked(fetchCategories).mockResolvedValue([ingredientCategory]);
    vi.mocked(fetchIngredients).mockResolvedValue([ingredient]);
    vi.mocked(renameCategory).mockResolvedValue(renamedCategory);
    vi.mocked(updateIngredient).mockResolvedValue(updatedIngredient);
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    await screen.findByRole("heading", { name: "Bread flour" });
    const ingredientTable = await screen.findByRole("table", {
      name: "Ingredients",
    });
    expect(
      within(ingredientTable).getByRole("columnheader", {
        name: "Package price",
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Categories" }));
    await screen.findByRole("heading", { name: "Categories" });
    await user.click(screen.getByRole("button", { name: "Rename" }));
    const categoryNameInputs = screen.getAllByLabelText("Category name");
    await user.clear(categoryNameInputs[0]);
    await user.type(categoryNameInputs[0], "Baking supplies");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(renameCategory).toHaveBeenCalledWith(
      "access-token",
      business.id,
      ingredientCategory.id,
      "Baking supplies",
    );

    await user.click(screen.getByRole("tab", { name: "Ingredients" }));
    await user.click(screen.getByRole("button", { name: "Edit details" }));
    await user.clear(screen.getByLabelText("Ingredient name"));
    await user.type(
      screen.getByLabelText("Ingredient name"),
      "Organic bread flour",
    );
    await user.selectOptions(screen.getByLabelText("Ingredient category"), "");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(updateIngredient).toHaveBeenCalledWith(
      "access-token",
      business.id,
      ingredient.id,
      expect.objectContaining({
        name: "Organic bread flour",
        categoryId: null,
      }),
    );
    expect(
      await screen.findByRole("heading", { name: "Organic bread flour" }),
    ).toBeInTheDocument();
  });

  it("shows price history and lets writers append another package price", async () => {
    const updatedPrice: IngredientPrice = {
      ...currentPrice,
      id: "ca6b04b7-670f-4262-95e3-7d6428d37a44",
      packageQuantity: "2",
      packagePrice: "1500",
      unitCost: "750",
      effectiveAt: "2026-12-11T12:00:00.000Z",
    };
    vi.mocked(fetchCategories).mockResolvedValue([ingredientCategory]);
    vi.mocked(fetchIngredients).mockResolvedValue([ingredient]);
    vi.mocked(fetchIngredientPrices).mockResolvedValue([currentPrice]);
    vi.mocked(addIngredientPrice).mockResolvedValue(updatedPrice);
    vi.mocked(fetchIngredient).mockResolvedValue({
      ...ingredient,
      currentPrice: updatedPrice,
    });
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    const card = (
      await screen.findByRole("heading", { name: "Bread flour" })
    ).closest("tr");
    if (!card) {
      throw new Error("Expected ingredient row");
    }

    await user.click(
      within(card).getByRole("button", { name: "View price history" }),
    );
    expect(
      await within(card).findByText("Supplier invoice"),
    ).toBeInTheDocument();

    await user.click(within(card).getByRole("button", { name: "Add price" }));
    const unitSelect = await within(card).findByLabelText("Purchase unit");
    expect(
      within(unitSelect)
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["kg", "g"]);
    await user.clear(within(card).getByLabelText("Package quantity"));
    await user.type(within(card).getByLabelText("Package quantity"), "2");
    await user.clear(within(card).getByLabelText("Total package price"));
    await user.type(within(card).getByLabelText("Total package price"), "1500");
    await user.type(within(card).getByLabelText("Source"), "Updated invoice");
    await user.type(within(card).getByLabelText("Note"), "New supplier");
    const effectiveAtInput = within(card).getByLabelText(
      "Effective date and time",
    );
    await user.type(effectiveAtInput, "2026-12-10T09:30");
    await user.click(within(card).getByRole("button", { name: "Save price" }));

    expect(addIngredientPrice).toHaveBeenCalledWith(
      "access-token",
      business.id,
      ingredient.id,
      {
        purchaseUnit: "kg",
        packageQuantity: "2",
        packagePrice: "1500",
        effectiveAt: new Date("2026-12-10T09:30").toISOString(),
        source: "Updated invoice",
        note: "New supplier",
      },
    );
    expect(fetchIngredient).toHaveBeenCalledWith(
      "access-token",
      business.id,
      ingredient.id,
    );
    expect(await screen.findByText("1500 ARS")).toBeInTheDocument();
  });

  it("keeps viewer access read-only while allowing history review", async () => {
    vi.mocked(fetchCategories).mockResolvedValue([ingredientCategory]);
    vi.mocked(fetchIngredients).mockResolvedValue([ingredient]);
    vi.mocked(fetchIngredientPrices).mockResolvedValue([currentPrice]);
    const user = userEvent.setup();

    render(
      <CatalogPanel
        accessToken="access-token"
        business={{ ...business, role: "VIEWER" }}
      />,
    );

    const card = (
      await screen.findByRole("heading", { name: "Bread flour" })
    ).closest("tr");
    if (!card) {
      throw new Error("Expected ingredient row");
    }

    expect(
      screen.queryByRole("button", { name: "Add category" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Add ingredient" }),
    ).not.toBeInTheDocument();
    expect(
      within(card).queryByRole("button", { name: "Add price" }),
    ).not.toBeInTheDocument();
    expect(
      within(card).queryByRole("button", { name: "Edit details" }),
    ).not.toBeInTheDocument();

    await user.click(
      within(card).getByRole("button", { name: "View price history" }),
    );
    expect(
      await within(card).findByText("Supplier invoice"),
    ).toBeInTheDocument();

    await user.click(
      within(card).getByRole("button", { name: "Hide price history" }),
    );
    await user.click(
      within(card).getByRole("button", { name: "View price history" }),
    );
    expect(fetchIngredientPrices).toHaveBeenCalledTimes(1);
  });

  it("explains an unpriced ingredient and an empty price history", async () => {
    vi.mocked(fetchIngredients).mockResolvedValue([
      {
        ...ingredient,
        categoryId: "unavailable-category",
        currentPrice: null,
      },
    ]);
    vi.mocked(fetchIngredientPrices).mockResolvedValue([]);
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    const card = (
      await screen.findByRole("heading", { name: "Bread flour" })
    ).closest("tr");
    if (!card) {
      throw new Error("Expected ingredient row");
    }

    expect(within(card).getByText(/Category unavailable/)).toBeInTheDocument();
    expect(
      within(card).getByText("No applicable price is available."),
    ).toBeInTheDocument();
    await user.click(
      within(card).getByRole("button", { name: "View price history" }),
    );
    expect(
      await within(card).findByText("No price history is available."),
    ).toBeInTheDocument();
  });

  it("reports catalog load failures instead of showing an empty catalog", async () => {
    vi.mocked(fetchCategories).mockRejectedValue(new Error("network error"));

    render(<CatalogPanel accessToken="access-token" business={business} />);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not reach the API to load this catalog.",
    );
    expect(
      screen.queryByRole("heading", { name: "Categories" }),
    ).not.toBeInTheDocument();
  });

  it("can retry loading a price history after an API error", async () => {
    vi.mocked(fetchIngredients).mockResolvedValue([ingredient]);
    vi.mocked(fetchIngredientPrices)
      .mockRejectedValueOnce(new CatalogRequestError(503))
      .mockResolvedValueOnce([currentPrice]);
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    const card = (
      await screen.findByRole("heading", { name: "Bread flour" })
    ).closest("tr");
    if (!card) {
      throw new Error("Expected ingredient row");
    }

    await user.click(
      within(card).getByRole("button", { name: "View price history" }),
    );
    expect(
      await within(card).findByText(
        "Price history could not be loaded. Try again.",
      ),
    ).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The API could not load this ingredient's price history (503).",
    );

    await user.click(
      within(card).getByRole("button", { name: "Hide price history" }),
    );
    await user.click(
      within(card).getByRole("button", { name: "View price history" }),
    );
    expect(
      await within(card).findByText("Supplier invoice"),
    ).toBeInTheDocument();
    expect(fetchIngredientPrices).toHaveBeenCalledTimes(2);
  });

  it("renders catalog actions in Spanish", async () => {
    await act(async () => {
      await i18n.changeLanguage("es");
    });

    render(<CatalogPanel accessToken="access-token" business={business} />);

    expect(
      await screen.findByRole("heading", { name: "Ingredientes" }),
    ).toBeInTheDocument();
    await userEvent
      .setup()
      .click(screen.getByRole("tab", { name: "Categorías" }));
    expect(
      await screen.findByRole("heading", { name: "Categorías" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Agregar categoría" }),
    ).toBeInTheDocument();
  });

  it("surfaces API errors when category creation fails", async () => {
    vi.mocked(createCategory).mockRejectedValue(new CatalogRequestError(409));
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    await user.click(screen.getByRole("tab", { name: "Categories" }));
    await user.click(
      await screen.findByRole("button", { name: "Add category" }),
    );
    await screen.findByLabelText("Category name");
    await user.type(screen.getByLabelText("Category name"), "Dry goods");
    await user.click(screen.getByRole("button", { name: "Create category" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The API could not create the category (409).",
    );
  });

  it("blocks price submission while compatible units are loading or fail to load", async () => {
    vi.mocked(fetchIngredients).mockResolvedValue([ingredient]);
    let resolveUnits!: (units: Ingredient["purchaseUnit"][]) => void;
    vi.mocked(fetchCompatibleUnits)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveUnits = resolve;
          }),
      )
      .mockRejectedValueOnce(new CatalogRequestError(500));
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    const card = (
      await screen.findByRole("heading", { name: "Bread flour" })
    ).closest("tr");
    if (!card) {
      throw new Error("Expected ingredient row");
    }

    await user.click(within(card).getByRole("button", { name: "Add price" }));
    expect(
      within(card).getByText("Loading compatible units…"),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Save price" }),
    ).toBeDisabled();

    await act(async () => {
      resolveUnits(["kg", "g"]);
    });
    expect(
      within(card).getByRole("button", { name: "Save price" }),
    ).toBeEnabled();

    await user.click(within(card).getByRole("button", { name: "Cancel" }));
    await user.click(within(card).getByRole("button", { name: "Add price" }));

    expect(
      await within(card).findByText(
        "Compatible units could not be loaded. Try again before saving.",
      ),
    ).toBeInTheDocument();
    expect(
      within(card).getByRole("button", { name: "Save price" }),
    ).toBeDisabled();
  });

  it("archives, filters, and restores ingredients while keeping history readable", async () => {
    const archivedIngredient: Ingredient = {
      ...ingredient,
      archivedAt: "2026-12-12T10:00:00.000Z",
    };
    vi.mocked(fetchIngredients)
      .mockResolvedValueOnce([ingredient])
      .mockResolvedValueOnce([archivedIngredient]);
    vi.mocked(archiveIngredient).mockResolvedValue(archivedIngredient);
    vi.mocked(restoreIngredient).mockResolvedValue(ingredient);
    const user = userEvent.setup();

    render(<CatalogPanel accessToken="access-token" business={business} />);

    const card = (
      await screen.findByRole("heading", { name: "Bread flour" })
    ).closest("tr");
    if (!card) {
      throw new Error("Expected ingredient row");
    }

    await user.click(within(card).getByRole("button", { name: "Archive" }));
    expect(archiveIngredient).toHaveBeenCalledWith(
      "access-token",
      business.id,
      ingredient.id,
    );
    expect(await screen.findByText("No ingredients yet.")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Include archived ingredients"));
    expect(fetchIngredients).toHaveBeenLastCalledWith(
      "access-token",
      business.id,
      expect.any(AbortSignal),
      true,
    );
    const archivedCard = (
      await screen.findByRole("heading", { name: "Bread flour" })
    ).closest("tr");
    if (!archivedCard) {
      throw new Error("Expected archived ingredient row");
    }
    expect(within(archivedCard).getByText("Archived")).toBeInTheDocument();
    expect(
      within(archivedCard).queryByRole("button", { name: "Add price" }),
    ).not.toBeInTheDocument();

    await user.click(
      within(archivedCard).getByRole("button", { name: "Restore" }),
    );
    expect(restoreIngredient).toHaveBeenCalledWith(
      "access-token",
      business.id,
      ingredient.id,
    );
    expect(
      within(archivedCard).queryByText("Archived"),
    ).not.toBeInTheDocument();
    expect(
      within(archivedCard).getByRole("button", { name: "Add price" }),
    ).toBeInTheDocument();
  });
});
