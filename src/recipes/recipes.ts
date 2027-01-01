import { createApiClient, getApiBaseUrl } from "../api/client";
import type { components } from "../api/schema";

export type Recipe = components["schemas"]["RecipeResponseDto"];
export type RecipeIngredientInput =
  components["schemas"]["RecipeIngredientInputDto"];
export type RecipeStepInput = components["schemas"]["RecipeStepInputDto"];
export type RecipeExpenseInput = components["schemas"]["RecipeExpenseInputDto"];
export type CreateRecipeInput = components["schemas"]["CreateRecipeDto"];
export type UpdateRecipeInput = components["schemas"]["UpdateRecipeDto"];

export class RecipeRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The recipe request failed with status ${status}`);
    this.name = RecipeRequestError.name;
    this.status = status;
  }
}

function requireResponse<T>(data: T | undefined, response: Response): T {
  if (!response.ok || data === undefined) {
    throw new RecipeRequestError(response.status);
  }

  return data;
}

export async function fetchRecipes(
  accessToken: string,
  businessId: string,
  includeArchived = false,
  signal?: AbortSignal,
): Promise<Recipe[]> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/recipes",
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

export async function createRecipe(
  accessToken: string,
  businessId: string,
  input: CreateRecipeInput,
): Promise<Recipe> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/recipes",
    {
      params: { path: { businessId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  return requireResponse(data, response);
}

export async function updateRecipe(
  accessToken: string,
  businessId: string,
  recipeId: string,
  input: UpdateRecipeInput,
): Promise<Recipe> {
  const { data, response } = await createApiClient().PATCH(
    "/api/v1/businesses/{businessId}/recipes/{recipeId}",
    {
      params: { path: { businessId, recipeId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  return requireResponse(data, response);
}

export async function archiveRecipe(
  accessToken: string,
  businessId: string,
  recipeId: string,
): Promise<Recipe> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/recipes/{recipeId}/archive",
    {
      params: { path: { businessId, recipeId } },
      headers: { authorization: `Bearer ${accessToken}` },
    },
  );

  return requireResponse(data, response);
}

export async function uploadRecipeImage(
  accessToken: string,
  businessId: string,
  recipeId: string,
  image: File,
): Promise<Recipe> {
  const formData = new FormData();
  formData.append("image", image);
  const response = await fetch(
    `${getApiBaseUrl()}/api/v1/businesses/${businessId}/recipes/${recipeId}/image`,
    {
      method: "POST",
      headers: { authorization: `Bearer ${accessToken}` },
      body: formData,
    },
  );
  const data: Recipe | undefined = response.ok
    ? ((await response.json()) as Recipe)
    : undefined;

  return requireResponse(data, response);
}

export async function removeRecipeImage(
  accessToken: string,
  businessId: string,
  recipeId: string,
): Promise<Recipe> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/recipes/{recipeId}/image/remove",
    {
      params: { path: { businessId, recipeId } },
      headers: { authorization: `Bearer ${accessToken}` },
    },
  );

  return requireResponse(data, response);
}

export async function fetchRecipeImage(
  accessToken: string,
  imageUrl: string,
  signal?: AbortSignal,
): Promise<Blob> {
  const response = await fetch(new URL(imageUrl, getApiBaseUrl()), {
    headers: { authorization: `Bearer ${accessToken}` },
    signal,
  });
  if (!response.ok) {
    throw new RecipeRequestError(response.status);
  }

  return response.blob();
}
