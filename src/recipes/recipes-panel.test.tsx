import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  archiveRecipe,
  createRecipe,
  fetchRecipeImage,
  fetchRecipes,
  RecipeRequestError,
  removeRecipeImage,
  updateRecipe,
  uploadRecipeImage,
} from "./recipes";
import type { Recipe } from "./recipes";
import { fetchCategories, fetchIngredients } from "../catalog/catalog";
import type { Business } from "../businesses/businesses";
import { RecipesPanel } from "./recipes-panel";
import i18n from "../i18n";

vi.mock("./recipes", () => ({
  archiveRecipe: vi.fn(),
  createRecipe: vi.fn(),
  fetchRecipeImage: vi.fn(),
  fetchRecipes: vi.fn(),
  removeRecipeImage: vi.fn(),
  updateRecipe: vi.fn(),
  uploadRecipeImage: vi.fn(),
  RecipeRequestError: class RecipeRequestError extends Error {
    status = 500;
  },
}));

vi.mock("../catalog/catalog", () => ({
  CatalogRequestError: class CatalogRequestError extends Error {
    status = 500;
  },
  fetchCategories: vi.fn(),
  fetchIngredients: vi.fn(),
}));

const business: Business = {
  id: "39bf15be-80ab-4b28-a1ef-0f7df0977d0f",
  name: "Existing bakery",
  currencyCode: "ARS",
  timeZone: "America/Argentina/Buenos_Aires",
  createdAt: "2027-01-01T00:00:00.000Z",
  role: "ADMINISTRATOR",
};

const ingredient = {
  id: "b98bcd70-f898-4c1b-9998-15160c91110c",
  name: "Bread flour",
  purchaseUnit: "kg" as const,
  code: null,
  brand: null,
  description: "A simple loaf",
  categoryId: null,
  archivedAt: null,
  currentPrice: null,
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
};

const liquidIngredient = {
  ...ingredient,
  id: "ee1cded8-2c47-40ca-a01b-bdb9f856e361",
  name: "Milk",
  purchaseUnit: "L" as const,
};

const recipe: Recipe = {
  id: "d476a63d-e6f8-45ae-8879-695facad443e",
  businessId: business.id,
  categoryId: null,
  name: "Country bread",
  description: "A simple loaf",
  servingYield: "8",
  notes: null,
  imageUrl: null,
  archivedAt: null,
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
  ingredients: [
    {
      id: "0e7e64b8-3a13-4da4-9e6b-1d02180b1bd9",
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      quantity: "250",
      unit: "g",
      position: 0,
    },
  ],
  steps: [{ instruction: "Mix ingredients.", position: 0 }],
  expenses: [
    {
      id: "22455ff6-e5d9-4c6e-859d-c5c3ec372995",
      description: "Box",
      amount: "0",
      position: 0,
    },
  ],
};

describe("RecipesPanel", () => {
  beforeEach(async () => {
    vi.mocked(fetchRecipes).mockReset().mockResolvedValue([recipe]);
    vi.mocked(fetchCategories).mockReset().mockResolvedValue([]);
    vi.mocked(fetchIngredients)
      .mockReset()
      .mockResolvedValue([ingredient, liquidIngredient]);
    vi.mocked(createRecipe).mockReset().mockResolvedValue(recipe);
    vi.mocked(updateRecipe).mockReset().mockResolvedValue(recipe);
    vi.mocked(archiveRecipe)
      .mockReset()
      .mockResolvedValue({
        ...recipe,
        archivedAt: "2027-01-01T01:00:00.000Z",
      });
    vi.mocked(fetchRecipeImage).mockReset();
    vi.mocked(removeRecipeImage).mockReset();
    vi.mocked(uploadRecipeImage).mockReset();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("loads recipes and saves an ordered recipe using exact decimal strings", async () => {
    const user = userEvent.setup();
    render(<RecipesPanel accessToken="access-token" business={business} />);

    expect(await screen.findByText("Country bread")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Recipes for Existing bakery" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Recipe workspace")).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Create and update recipes, steps/),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Recipe name")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New recipe" }));
    await user.type(screen.getByLabelText("Recipe name"), "New bread");
    await user.type(
      screen.getByLabelText("Description"),
      "A newly created loaf",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Ingredient 1" }),
      ingredient.id,
    );
    await user.clear(screen.getByRole("textbox", { name: "Usage quantity 1" }));
    await user.type(
      screen.getByRole("textbox", { name: "Usage quantity 1" }),
      "125.5",
    );
    await user.click(screen.getByRole("button", { name: "Add ingredient" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Ingredient 2" }),
      liquidIngredient.id,
    );
    await user.type(
      screen.getByRole("textbox", { name: "Usage quantity 2" }),
      "0.5",
    );
    await user.click(screen.getByRole("button", { name: "Add step" }));
    await user.type(screen.getByRole("textbox", { name: "Step 1" }), "Bake.");
    await user.click(screen.getByRole("button", { name: "Add expense" }));
    await user.type(
      screen.getByRole("textbox", { name: "Expense description" }),
      "Packaging",
    );
    await user.type(
      screen.getByRole("textbox", { name: "Amount (ARS)" }),
      "12.5",
    );
    await user.click(screen.getByRole("button", { name: "Save recipe" }));

    expect(createRecipe).toHaveBeenCalledWith(
      "access-token",
      business.id,
      expect.objectContaining({
        name: "New bread",
        servingYield: "1",
        ingredients: [
          { ingredientId: ingredient.id, quantity: "125.5", unit: "kg" },
          {
            ingredientId: liquidIngredient.id,
            quantity: "0.5",
            unit: "L",
          },
        ],
        steps: [{ instruction: "Bake." }],
        expenses: [{ description: "Packaging", amount: "12.5" }],
      }),
    );
    await waitFor(() =>
      expect(screen.queryByLabelText("Recipe name")).not.toBeInTheDocument(),
    );
  });

  it("allows editing and archiving recipes for writers", async () => {
    const user = userEvent.setup();
    render(<RecipesPanel accessToken="access-token" business={business} />);

    expect(screen.queryByLabelText("Recipe name")).not.toBeInTheDocument();
    const recipeCard = await screen
      .findByText("Country bread")
      .then((title) => title.closest("li"));
    expect(recipeCard).not.toBeNull();
    await user.click(
      within(recipeCard as HTMLElement).getByRole("button", { name: "Edit" }),
    );
    expect(screen.getByLabelText("Recipe name")).toHaveValue("Country bread");
    await user.clear(screen.getByLabelText("Recipe name"));
    await user.type(screen.getByLabelText("Recipe name"), "Updated bread");
    await user.click(screen.getByRole("button", { name: "Save recipe" }));
    expect(updateRecipe).toHaveBeenCalledWith(
      "access-token",
      business.id,
      recipe.id,
      expect.objectContaining({ name: "Updated bread" }),
    );

    await user.click(
      within(recipeCard as HTMLElement).getByRole("button", {
        name: "Archive",
      }),
    );
    expect(archiveRecipe).toHaveBeenCalledWith(
      "access-token",
      business.id,
      recipe.id,
    );
  });

  it("keeps the recipe form open after a save failure and lets users cancel", async () => {
    vi.mocked(updateRecipe).mockRejectedValueOnce(new RecipeRequestError(500));
    const user = userEvent.setup();
    render(<RecipesPanel accessToken="access-token" business={business} />);

    const recipeCard = await screen
      .findByText("Country bread")
      .then((title) => title.closest("li"));
    if (!recipeCard) throw new Error("Recipe card was not rendered");
    await user.click(within(recipeCard).getByRole("button", { name: "Edit" }));
    await user.clear(screen.getByLabelText("Recipe name"));
    await user.type(screen.getByLabelText("Recipe name"), "Updated bread");
    await user.click(screen.getByRole("button", { name: "Save recipe" }));

    expect(
      await screen.findByText("The API could not save the recipe (500)."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Recipe name")).toHaveValue("Updated bread");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Recipe name")).not.toBeInTheDocument();
  });

  it("keeps recipe mutations hidden from viewers and translates the panel", async () => {
    await act(async () => {
      await i18n.changeLanguage("es");
    });
    render(
      <RecipesPanel
        accessToken="access-token"
        business={{ ...business, role: "VIEWER" }}
      />,
    );

    expect(await screen.findByText("Country bread")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Recetas de Existing bakery" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Nueva receta" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Editar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Archivar" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Nombre de la receta"),
    ).not.toBeInTheDocument();
  });

  it("uploads a selected image after creating the recipe", async () => {
    const user = userEvent.setup();
    const recipeWithImage = {
      ...recipe,
      imageUrl: `/recipes/${recipe.id}/image`,
    };
    vi.mocked(uploadRecipeImage).mockResolvedValue(recipeWithImage);
    render(<RecipesPanel accessToken="access-token" business={business} />);

    await screen.findByText("Country bread");
    await user.click(screen.getByRole("button", { name: "New recipe" }));
    await user.type(screen.getByLabelText("Recipe name"), "New bread");
    await user.type(
      screen.getByLabelText("Description"),
      "A newly created loaf",
    );
    await user.selectOptions(
      screen.getByRole("combobox", { name: "Ingredient 1" }),
      ingredient.id,
    );
    await user.type(
      screen.getByRole("textbox", { name: "Usage quantity 1" }),
      "100",
    );
    const file = new File(["image"], "bread.png", { type: "image/png" });
    await user.upload(screen.getByLabelText(/Recipe image/), file);
    await user.click(screen.getByRole("button", { name: "Save recipe" }));

    expect(uploadRecipeImage).toHaveBeenCalledWith(
      "access-token",
      business.id,
      recipe.id,
      file,
    );
  });

  it("previews and removes an existing private image", async () => {
    const user = userEvent.setup();
    const recipeWithImage = {
      ...recipe,
      imageUrl: `/api/v1/businesses/${business.id}/recipes/${recipe.id}/image`,
    };
    vi.mocked(fetchRecipes).mockResolvedValue([recipeWithImage]);
    vi.mocked(fetchRecipeImage).mockResolvedValue(
      new Blob(["image"], { type: "image/png" }),
    );
    vi.mocked(removeRecipeImage).mockResolvedValue(recipe);
    vi.stubGlobal("URL", {
      createObjectURL: vi.fn(() => "blob:recipe-image"),
      revokeObjectURL: vi.fn(),
    });
    render(<RecipesPanel accessToken="access-token" business={business} />);

    const title = await screen.findByText("Country bread");
    const recipeCard = title.closest("li");
    if (!recipeCard) throw new Error("Recipe card was not rendered");
    await user.click(within(recipeCard).getByRole("button", { name: "Edit" }));
    expect(
      await screen.findByAltText("Recipe image for Country bread"),
    ).toHaveAttribute("src", "blob:recipe-image");
    await user.click(screen.getByRole("button", { name: "Remove image" }));
    expect(removeRecipeImage).toHaveBeenCalledWith(
      "access-token",
      business.id,
      recipe.id,
    );
    vi.unstubAllGlobals();
  });

  it("reports recipe loading and archive failures", async () => {
    vi.mocked(fetchRecipes).mockRejectedValueOnce(new Error("offline"));
    const { unmount } = render(
      <RecipesPanel accessToken="access-token" business={business} />,
    );
    expect(
      await screen.findByText("Could not reach the API to load recipes."),
    ).toBeInTheDocument();
    unmount();

    vi.mocked(fetchRecipes).mockResolvedValueOnce([recipe]);
    vi.mocked(archiveRecipe).mockRejectedValueOnce(new RecipeRequestError(500));
    const user = userEvent.setup();
    render(<RecipesPanel accessToken="access-token" business={business} />);
    const title = await screen.findByText("Country bread");
    const recipeCard = title.closest("li");
    if (!recipeCard) throw new Error("Recipe card was not rendered");
    await user.click(
      within(recipeCard).getByRole("button", { name: "Archive" }),
    );
    expect(
      await screen.findByText("The API could not archive the recipe (500)."),
    ).toBeInTheDocument();
  });
});
