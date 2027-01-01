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
import type { CreateRecipeInput, Recipe } from "./recipes";

const api = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  PATCH: vi.fn(),
}));

vi.mock("../api/client", () => ({
  createApiClient: () => api,
  getApiBaseUrl: () => "https://api.example.test",
}));

const recipe: Recipe = {
  id: "d476a63d-e6f8-45ae-8879-695facad443e",
  businessId: "39bf15be-80ab-4b28-a1ef-0f7df0977d0f",
  categoryId: null,
  name: "Bread",
  description: "A simple loaf",
  servingYield: "8",
  notes: null,
  imageUrl: null,
  archivedAt: null,
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
  ingredients: [],
  steps: [],
  expenses: [],
};

const createInput: CreateRecipeInput = {
  name: "Bread",
  description: "A simple loaf",
  servingYield: "8",
  ingredients: [],
  steps: [],
  expenses: [],
};

describe("recipes API", () => {
  beforeEach(() => {
    api.GET.mockReset();
    api.POST.mockReset();
    api.PATCH.mockReset();
  });

  it("uses authenticated recipe operations and returns typed results", async () => {
    const success = (data: unknown, status = 200) => ({
      data,
      response: { ok: true, status },
    });
    api.GET.mockResolvedValueOnce(success([recipe]));
    api.POST.mockResolvedValueOnce(success(recipe, 201));
    api.PATCH.mockResolvedValueOnce(success(recipe));
    api.POST.mockResolvedValueOnce(success(recipe));
    api.POST.mockResolvedValueOnce(success(recipe));

    await expect(fetchRecipes("token", "business-id")).resolves.toEqual([
      recipe,
    ]);
    await expect(
      createRecipe("token", "business-id", createInput),
    ).resolves.toEqual(recipe);
    await expect(
      updateRecipe("token", "business-id", recipe.id, { name: "Bread" }),
    ).resolves.toEqual(recipe);
    await expect(
      archiveRecipe("token", "business-id", recipe.id),
    ).resolves.toEqual(recipe);
    await expect(
      removeRecipeImage("token", "business-id", recipe.id),
    ).resolves.toEqual(recipe);

    expect(api.GET).toHaveBeenCalledWith(
      "/api/v1/businesses/{businessId}/recipes",
      expect.objectContaining({
        params: { path: { businessId: "business-id" } },
        headers: { authorization: "Bearer token" },
      }),
    );
    expect(api.POST).toHaveBeenCalledWith(
      "/api/v1/businesses/{businessId}/recipes",
      expect.objectContaining({ body: createInput }),
    );
  });

  it("includes archived recipes only when requested and reports API failures", async () => {
    api.GET.mockResolvedValueOnce({
      data: [recipe],
      response: { ok: true, status: 200 },
    });
    await fetchRecipes("token", "business-id", true);
    expect(api.GET).toHaveBeenCalledWith(
      "/api/v1/businesses/{businessId}/recipes",
      expect.objectContaining({
        params: {
          path: { businessId: "business-id" },
          query: { includeArchived: true },
        },
      }),
    );

    api.GET.mockResolvedValueOnce({
      data: undefined,
      response: { ok: false, status: 403 },
    });
    await expect(fetchRecipes("token", "business-id")).rejects.toThrow(
      new RecipeRequestError(403),
    );
  });

  it("uploads images as multipart and retrieves private images with the bearer token", async () => {
    const image = new File(["image"], "bread.png", { type: "image/png" });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: () => Promise.resolve(recipe),
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: () => Promise.resolve(new Blob(["image"], { type: "image/png" })),
      });
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      uploadRecipeImage("token", "business-id", recipe.id, image),
    ).resolves.toEqual(recipe);
    const formData = fetchMock.mock.calls[0]?.[1]?.body;
    expect(formData).toBeInstanceOf(FormData);
    expect((formData as FormData).get("image")).toBe(image);
    await expect(
      fetchRecipeImage(
        "token",
        recipe.imageUrl ?? "/image",
        new AbortController().signal,
      ),
    ).resolves.toBeInstanceOf(Blob);
    expect(fetchMock).toHaveBeenLastCalledWith(
      new URL("https://api.example.test/image"),
      expect.objectContaining({
        headers: { authorization: "Bearer token" },
      }),
    );

    vi.unstubAllGlobals();
  });
});
