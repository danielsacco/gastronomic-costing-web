import { createApiClient } from "../api/client";
import type { components } from "../api/schema";

export type Category = components["schemas"]["CategoryResponseDto"];
export type CategoryType = components["schemas"]["CreateCategoryDto"]["type"];
export type Ingredient = components["schemas"]["IngredientResponseDto"];
export type IngredientPrice =
  components["schemas"]["IngredientPriceResponseDto"];
export type IngredientUnit =
  components["schemas"]["CreateIngredientDto"]["purchaseUnit"];
export type CreateCategoryInput = components["schemas"]["CreateCategoryDto"];
export type CreateIngredientInput =
  components["schemas"]["CreateIngredientDto"];
export type UpdateIngredientInput =
  components["schemas"]["UpdateIngredientDto"];
export type AddIngredientPriceInput =
  components["schemas"]["AddIngredientPriceDto"];

export class CatalogRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The catalog request failed with status ${status}`);
    this.name = CatalogRequestError.name;
    this.status = status;
  }
}

function requireResponse<T>(data: T | undefined, response: Response): T {
  if (!response.ok || data === undefined) {
    throw new CatalogRequestError(response.status);
  }

  return data;
}

export async function fetchCategories(
  accessToken: string,
  businessId: string,
  signal?: AbortSignal,
): Promise<Category[]> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/categories",
    {
      params: { path: { businessId } },
      headers: { authorization: `Bearer ${accessToken}` },
      signal,
    },
  );

  return requireResponse(data, response);
}

export async function createCategory(
  accessToken: string,
  businessId: string,
  input: CreateCategoryInput,
): Promise<Category> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/categories",
    {
      params: { path: { businessId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  return requireResponse(data, response);
}

export async function renameCategory(
  accessToken: string,
  businessId: string,
  categoryId: string,
  name: string,
): Promise<Category> {
  const { data, response } = await createApiClient().PATCH(
    "/api/v1/businesses/{businessId}/categories/{categoryId}",
    {
      params: { path: { businessId, categoryId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: { name },
    },
  );

  return requireResponse(data, response);
}

export async function fetchIngredients(
  accessToken: string,
  businessId: string,
  signal?: AbortSignal,
  includeArchived = false,
): Promise<Ingredient[]> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/ingredients",
    {
      params: {
        path: { businessId },
        ...(includeArchived ? { query: { includeArchived: true } } : {}),
      },
      headers: { authorization: `Bearer ${accessToken}` },
      signal,
    },
  );

  return requireResponse(data, response);
}

export async function fetchCompatibleUnits(
  accessToken: string,
  businessId: string,
  ingredientId: string,
  signal?: AbortSignal,
): Promise<IngredientUnit[]> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/ingredients/{ingredientId}/compatible-units",
    {
      params: { path: { businessId, ingredientId } },
      headers: { authorization: `Bearer ${accessToken}` },
      signal,
    },
  );

  return requireResponse(data, response).units;
}

export async function archiveIngredient(
  accessToken: string,
  businessId: string,
  ingredientId: string,
): Promise<Ingredient> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/ingredients/{ingredientId}/archive",
    {
      params: { path: { businessId, ingredientId } },
      headers: { authorization: `Bearer ${accessToken}` },
    },
  );

  return requireResponse(data, response);
}

export async function restoreIngredient(
  accessToken: string,
  businessId: string,
  ingredientId: string,
): Promise<Ingredient> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/ingredients/{ingredientId}/restore",
    {
      params: { path: { businessId, ingredientId } },
      headers: { authorization: `Bearer ${accessToken}` },
    },
  );

  return requireResponse(data, response);
}

export async function createIngredient(
  accessToken: string,
  businessId: string,
  input: CreateIngredientInput,
): Promise<Ingredient> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/ingredients",
    {
      params: { path: { businessId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  return requireResponse(data, response);
}

export async function fetchIngredient(
  accessToken: string,
  businessId: string,
  ingredientId: string,
  signal?: AbortSignal,
): Promise<Ingredient> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/ingredients/{ingredientId}",
    {
      params: { path: { businessId, ingredientId } },
      headers: { authorization: `Bearer ${accessToken}` },
      signal,
    },
  );

  return requireResponse(data, response);
}

export async function updateIngredient(
  accessToken: string,
  businessId: string,
  ingredientId: string,
  input: UpdateIngredientInput,
): Promise<Ingredient> {
  const { data, response } = await createApiClient().PATCH(
    "/api/v1/businesses/{businessId}/ingredients/{ingredientId}",
    {
      params: { path: { businessId, ingredientId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  return requireResponse(data, response);
}

export async function addIngredientPrice(
  accessToken: string,
  businessId: string,
  ingredientId: string,
  input: AddIngredientPriceInput,
): Promise<IngredientPrice> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/ingredients/{ingredientId}/prices",
    {
      params: { path: { businessId, ingredientId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  return requireResponse(data, response);
}

export async function fetchIngredientPrices(
  accessToken: string,
  businessId: string,
  ingredientId: string,
  signal?: AbortSignal,
): Promise<IngredientPrice[]> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/ingredients/{ingredientId}/prices",
    {
      params: { path: { businessId, ingredientId } },
      headers: { authorization: `Bearer ${accessToken}` },
      signal,
    },
  );

  return requireResponse(data, response);
}
