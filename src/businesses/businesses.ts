import type { components } from "../api/schema";
import { createApiClient } from "../api/client";

export type Business = components["schemas"]["BusinessResponseDto"];
export type CreateBusinessInput = components["schemas"]["CreateBusinessDto"];
export type UpdateBusinessInput = components["schemas"]["UpdateBusinessDto"];

export class BusinessRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The business request failed with status ${status}`);
    this.name = BusinessRequestError.name;
    this.status = status;
  }
}

export async function fetchBusinesses(
  accessToken: string,
  signal?: AbortSignal,
): Promise<Business[]> {
  const { data, response } = await createApiClient().GET("/api/v1/businesses", {
    headers: { authorization: `Bearer ${accessToken}` },
    signal,
  });

  if (!response.ok || !data) {
    throw new BusinessRequestError(response.status);
  }

  return data;
}

export async function createBusiness(
  accessToken: string,
  input: CreateBusinessInput,
): Promise<Business> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses",
    {
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  if (!response.ok || !data) {
    throw new BusinessRequestError(response.status);
  }

  return data;
}

export async function updateBusiness(
  accessToken: string,
  businessId: string,
  input: UpdateBusinessInput,
): Promise<Business> {
  const { data, response } = await createApiClient().PATCH(
    "/api/v1/businesses/{businessId}",
    {
      params: { path: { businessId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  if (!response.ok || !data) {
    throw new BusinessRequestError(response.status);
  }

  return data;
}
