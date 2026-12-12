import { beforeEach, describe, expect, it, vi } from "vitest";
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
import type {
  Category,
  CreateIngredientInput,
  Ingredient,
  IngredientPrice,
} from "./catalog";

const api = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PATCH: vi.fn(),
}));

vi.mock("../api/client", () => ({
  createApiClient: () => api,
}));

const category: Category = {
  id: "c1aaae21-2450-461a-a74b-88116a62fc70",
  name: "Dry goods",
  type: "INGREDIENT",
  createdAt: "2026-12-10T12:00:00.000Z",
  updatedAt: "2026-12-10T12:00:00.000Z",
};

const price: IngredientPrice = {
  id: "ae432ba8-46a1-44ed-b0ef-3095637e5d6e",
  purchaseUnit: "kg",
  packageQuantity: "1",
  packagePrice: "1250",
  unitCost: "1250",
  currencyCode: "ARS",
  effectiveAt: "2026-12-10T12:00:00.000Z",
  createdAt: "2026-12-10T12:00:00.000Z",
};

const ingredient: Ingredient = {
  id: "2b113b4f-7019-436e-a5ab-dd565c59fb18",
  name: "Bread flour",
  purchaseUnit: "kg",
  code: null,
  brand: null,
  description: null,
  categoryId: null,
  archivedAt: null,
  currentPrice: price,
  createdAt: "2026-12-10T12:00:00.000Z",
  updatedAt: "2026-12-10T12:00:00.000Z",
};

const createIngredientInput: CreateIngredientInput = {
  name: "Bread flour",
  purchaseUnit: "kg",
  packageQuantity: "1",
  packagePrice: "1250",
};

describe("catalog API", () => {
  beforeEach(() => {
    api.GET.mockReset();
    api.POST.mockReset();
    api.PATCH.mockReset();
  });

  it("uses authenticated catalog endpoints and returns typed response data", async () => {
    const success = (data: unknown) => ({
      data,
      response: { ok: true, status: 200 },
    });
    api.GET.mockResolvedValueOnce(success([category]));
    api.POST.mockResolvedValueOnce(success(category));
    api.PATCH.mockResolvedValueOnce(success(category));
    api.GET.mockResolvedValueOnce(success([ingredient]));
    api.POST.mockResolvedValueOnce(success(ingredient));
    api.GET.mockResolvedValueOnce(success(ingredient));
    api.PATCH.mockResolvedValueOnce(success(ingredient));
    api.POST.mockResolvedValueOnce(success(price));
    api.GET.mockResolvedValueOnce(success([price]));

    await expect(fetchCategories("token", "business-id")).resolves.toEqual([
      category,
    ]);
    await expect(
      createCategory("token", "business-id", {
        name: "Dry goods",
        type: "INGREDIENT",
      }),
    ).resolves.toEqual(category);
    await expect(
      renameCategory("token", "business-id", "category-id", "Dry goods"),
    ).resolves.toEqual(category);
    await expect(fetchIngredients("token", "business-id")).resolves.toEqual([
      ingredient,
    ]);
    await expect(
      createIngredient("token", "business-id", createIngredientInput),
    ).resolves.toEqual(ingredient);
    await expect(
      fetchIngredient("token", "business-id", "ingredient-id"),
    ).resolves.toEqual(ingredient);
    await expect(
      updateIngredient("token", "business-id", "ingredient-id", {
        name: "Bread flour",
      }),
    ).resolves.toEqual(ingredient);
    await expect(
      addIngredientPrice("token", "business-id", "ingredient-id", {
        purchaseUnit: "kg",
        packageQuantity: "1",
        packagePrice: "1250",
      }),
    ).resolves.toEqual(price);
    await expect(
      fetchIngredientPrices("token", "business-id", "ingredient-id"),
    ).resolves.toEqual([price]);

    api.GET.mockResolvedValueOnce(success([ingredient]));
    api.GET.mockResolvedValueOnce(success({ units: ["kg", "g"] }));
    api.POST.mockResolvedValueOnce(
      success({ ...ingredient, archivedAt: "2026-12-12T12:00:00.000Z" }),
    );
    api.POST.mockResolvedValueOnce(success(ingredient));

    await expect(
      fetchIngredients("token", "business-id", undefined, true),
    ).resolves.toEqual([ingredient]);
    await expect(
      fetchCompatibleUnits("token", "business-id", "ingredient-id"),
    ).resolves.toEqual(["kg", "g"]);
    await expect(
      archiveIngredient("token", "business-id", "ingredient-id"),
    ).resolves.toMatchObject({ archivedAt: "2026-12-12T12:00:00.000Z" });
    await expect(
      restoreIngredient("token", "business-id", "ingredient-id"),
    ).resolves.toEqual(ingredient);

    expect(api.GET.mock.calls.map(([path]) => path)).toEqual([
      "/api/v1/businesses/{businessId}/categories",
      "/api/v1/businesses/{businessId}/ingredients",
      "/api/v1/businesses/{businessId}/ingredients/{ingredientId}",
      "/api/v1/businesses/{businessId}/ingredients/{ingredientId}/prices",
      "/api/v1/businesses/{businessId}/ingredients",
      "/api/v1/businesses/{businessId}/ingredients/{ingredientId}/compatible-units",
    ]);
    expect(api.GET).toHaveBeenNthCalledWith(
      5,
      "/api/v1/businesses/{businessId}/ingredients",
      expect.objectContaining({
        params: {
          path: { businessId: "business-id" },
          query: { includeArchived: true },
        },
      }),
    );
    expect(api.POST).toHaveBeenNthCalledWith(
      1,
      "/api/v1/businesses/{businessId}/categories",
      expect.objectContaining({
        params: { path: { businessId: "business-id" } },
        headers: { authorization: "Bearer token" },
      }),
    );
    expect(api.PATCH).toHaveBeenNthCalledWith(
      1,
      "/api/v1/businesses/{businessId}/categories/{categoryId}",
      expect.objectContaining({
        params: {
          path: { businessId: "business-id", categoryId: "category-id" },
        },
      }),
    );
  });

  it("reports unsuccessful and empty API responses explicitly", async () => {
    api.GET.mockResolvedValueOnce({
      data: undefined,
      response: { ok: false, status: 404 },
    });
    await expect(fetchCategories("token", "business-id")).rejects.toEqual(
      new CatalogRequestError(404),
    );

    api.GET.mockResolvedValueOnce({
      data: undefined,
      response: { ok: true, status: 200 },
    });
    await expect(fetchCategories("token", "business-id")).rejects.toEqual(
      new CatalogRequestError(200),
    );
  });
});
