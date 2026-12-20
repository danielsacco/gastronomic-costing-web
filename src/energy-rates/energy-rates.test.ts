import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createEnergyRate,
  EnergyRatesRequestError,
  fetchCurrentEnergyRates,
  fetchEnergyRateHistory,
} from "./energy-rates";
import type { CurrentEnergyRates, EnergyRate } from "./energy-rates";

const api = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
}));

vi.mock("../api/client", () => ({
  createApiClient: () => api,
}));

const electricityRate: EnergyRate = {
  id: "11111111-1111-1111-1111-111111111111",
  energyType: "ELECTRICITY",
  unit: "kWh",
  rate: "142.5",
  currencyCode: "ARS",
  provider: "Edenor",
  effectiveAt: "2026-12-20T13:00:00.000Z",
  createdAt: "2026-12-20T13:00:00.000Z",
};

const currentRates: CurrentEnergyRates = {
  asOf: "2026-12-20T15:00:00.000Z",
  timeZone: "America/Argentina/Buenos_Aires",
  electricity: electricityRate,
  gas: null,
};

describe("energy rates API client", () => {
  beforeEach(() => {
    api.GET.mockReset();
    api.POST.mockReset();
  });

  it("fetches current rates, rate history, and creates rates using typed endpoints", async () => {
    const ok = (data: unknown) => ({
      data,
      response: { ok: true, status: 200 },
    });
    api.GET.mockResolvedValueOnce(ok(currentRates));
    api.GET.mockResolvedValueOnce(ok([electricityRate]));
    api.POST.mockResolvedValueOnce({
      data: electricityRate,
      response: { ok: true, status: 201 },
    });

    await expect(
      fetchCurrentEnergyRates("token", "business-id", "2026-12-20T12:00"),
    ).resolves.toEqual(currentRates);
    await expect(
      fetchEnergyRateHistory("token", "business-id", "ELECTRICITY"),
    ).resolves.toEqual([electricityRate]);
    await expect(
      createEnergyRate("token", "business-id", {
        energyType: "ELECTRICITY",
        rate: "142.5",
      }),
    ).resolves.toEqual(electricityRate);

    expect(api.GET).toHaveBeenNthCalledWith(
      1,
      "/api/v1/businesses/{businessId}/energy-rates/current",
      expect.objectContaining({
        params: {
          path: { businessId: "business-id" },
          query: { asOf: "2026-12-20T12:00" },
        },
        headers: { authorization: "Bearer token" },
      }),
    );
    expect(api.GET).toHaveBeenNthCalledWith(
      2,
      "/api/v1/businesses/{businessId}/energy-rates",
      expect.objectContaining({
        params: {
          path: { businessId: "business-id" },
          query: { energyType: "ELECTRICITY" },
        },
      }),
    );
    expect(api.POST).toHaveBeenCalledWith(
      "/api/v1/businesses/{businessId}/energy-rates",
      expect.objectContaining({
        params: { path: { businessId: "business-id" } },
      }),
    );
  });

  it("throws EnergyRatesRequestError on failed responses", async () => {
    api.POST.mockResolvedValueOnce({
      data: undefined,
      response: { ok: false, status: 403 },
    });

    await expect(
      createEnergyRate("token", "business-id", {
        energyType: "GAS",
        rate: "80",
      }),
    ).rejects.toEqual(new EnergyRatesRequestError(403));
  });
});
