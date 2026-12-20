import { createApiClient } from "../api/client";
import type { components } from "../api/schema";

export type EnergyType =
  components["schemas"]["CreateEnergyRateDto"]["energyType"];
export type EnergyRate = components["schemas"]["EnergyRateResponseDto"];
export type CurrentEnergyRates =
  components["schemas"]["CurrentEnergyRatesResponseDto"];
export type CreateEnergyRateInput =
  components["schemas"]["CreateEnergyRateDto"];

export class EnergyRatesRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The energy rates request failed with status ${status}`);
    this.name = EnergyRatesRequestError.name;
    this.status = status;
  }
}

function requireResponse<T>(data: T | undefined, response: Response): T {
  if (!response.ok || data === undefined) {
    throw new EnergyRatesRequestError(response.status);
  }

  return data;
}

export async function fetchCurrentEnergyRates(
  accessToken: string,
  businessId: string,
  asOf?: string,
  signal?: AbortSignal,
): Promise<CurrentEnergyRates> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/energy-rates/current",
    {
      params: {
        path: { businessId },
        ...(asOf ? { query: { asOf } } : {}),
      },
      headers: { authorization: `Bearer ${accessToken}` },
      signal,
    },
  );

  return requireResponse(data, response);
}

export async function fetchEnergyRateHistory(
  accessToken: string,
  businessId: string,
  energyType?: EnergyType,
  signal?: AbortSignal,
): Promise<EnergyRate[]> {
  const { data, response } = await createApiClient().GET(
    "/api/v1/businesses/{businessId}/energy-rates",
    {
      params: {
        path: { businessId },
        ...(energyType ? { query: { energyType } } : {}),
      },
      headers: { authorization: `Bearer ${accessToken}` },
      signal,
    },
  );

  return requireResponse(data, response);
}

export async function createEnergyRate(
  accessToken: string,
  businessId: string,
  input: CreateEnergyRateInput,
): Promise<EnergyRate> {
  const { data, response } = await createApiClient().POST(
    "/api/v1/businesses/{businessId}/energy-rates",
    {
      params: { path: { businessId } },
      headers: { authorization: `Bearer ${accessToken}` },
      body: input,
    },
  );

  return requireResponse(data, response);
}
