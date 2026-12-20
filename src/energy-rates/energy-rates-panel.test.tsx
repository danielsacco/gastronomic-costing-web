import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BusinessRequestError, updateBusiness } from "../businesses/businesses";
import type { Business } from "../businesses/businesses";
import {
  createEnergyRate,
  EnergyRatesRequestError,
  fetchCurrentEnergyRates,
  fetchEnergyRateHistory,
} from "./energy-rates";
import type { CurrentEnergyRates, EnergyRate } from "./energy-rates";
import { EnergyRatesPanel } from "./energy-rates-panel";
import i18n from "../i18n";

vi.mock("./energy-rates", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./energy-rates")>();
  return {
    ...actual,
    createEnergyRate: vi.fn(),
    fetchCurrentEnergyRates: vi.fn(),
    fetchEnergyRateHistory: vi.fn(),
  };
});

vi.mock("../businesses/businesses", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../businesses/businesses")>();
  return {
    ...actual,
    updateBusiness: vi.fn(),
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

const electricityRate: EnergyRate = {
  id: "11111111-1111-1111-1111-111111111111",
  energyType: "ELECTRICITY",
  unit: "kWh",
  rate: "142.5",
  currencyCode: "ARS",
  provider: "Edenor",
  effectiveAt: "2026-12-10T13:00:00.000Z",
  createdAt: "2026-12-10T13:00:00.000Z",
  note: "Summer tariff",
};

const gasRate: EnergyRate = {
  id: "22222222-2222-2222-2222-222222222222",
  energyType: "GAS",
  unit: "m³",
  rate: "89.25",
  currencyCode: "ARS",
  provider: "Metrogas",
  effectiveAt: "2026-12-11T13:00:00.000Z",
  createdAt: "2026-12-11T13:00:00.000Z",
};

const emptyCurrent: CurrentEnergyRates = {
  asOf: "2026-12-20T15:00:00.000Z",
  timeZone: business.timeZone,
  electricity: null,
  gas: null,
};

describe("EnergyRatesPanel", () => {
  beforeEach(async () => {
    vi.mocked(fetchCurrentEnergyRates)
      .mockReset()
      .mockResolvedValue(emptyCurrent);
    vi.mocked(fetchEnergyRateHistory).mockReset().mockResolvedValue([]);
    vi.mocked(createEnergyRate).mockReset();
    vi.mocked(updateBusiness).mockReset();
    await act(async () => {
      await i18n.changeLanguage("en");
    });
  });

  it("lets an administrator record rates, filter history, and query asOf dates", async () => {
    vi.mocked(fetchCurrentEnergyRates)
      .mockResolvedValueOnce(emptyCurrent)
      .mockResolvedValueOnce({
        asOf: "2026-12-20T15:00:00.000Z",
        timeZone: business.timeZone,
        electricity: electricityRate,
        gas: null,
      })
      .mockResolvedValueOnce({
        asOf: "2026-12-12T13:00:00.000Z",
        timeZone: business.timeZone,
        electricity: electricityRate,
        gas: gasRate,
      })
      .mockResolvedValueOnce(emptyCurrent);
    vi.mocked(fetchEnergyRateHistory)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([electricityRate])
      .mockResolvedValueOnce([gasRate]);
    vi.mocked(createEnergyRate).mockResolvedValue(electricityRate);
    const user = userEvent.setup();

    render(<EnergyRatesPanel accessToken="access-token" business={business} />);

    expect(
      await screen.findAllByText("No rate effective at this time."),
    ).toHaveLength(2);

    await user.selectOptions(
      screen.getByLabelText("Energy type"),
      "ELECTRICITY",
    );
    await user.type(screen.getByLabelText("Rate per unit (ARS)"), "142.50");
    await user.type(screen.getByLabelText("Service / provider"), "Edenor");
    await user.type(
      screen.getByLabelText("Effective date and time"),
      "2026-12-10T10:00",
    );
    await user.type(screen.getByLabelText("Note"), "Summer tariff");
    await user.click(screen.getByRole("button", { name: "Save energy rate" }));

    expect(createEnergyRate).toHaveBeenCalledWith("access-token", business.id, {
      energyType: "ELECTRICITY",
      rate: "142.50",
      provider: "Edenor",
      effectiveAt: "2026-12-10T10:00",
      note: "Summer tariff",
    });
    expect(await screen.findByText("142.5 ARS/kWh")).toBeInTheDocument();

    await user.type(
      screen.getByLabelText("Evaluate as of"),
      "2026-12-12T10:00",
    );
    await user.click(screen.getByRole("button", { name: "Check date" }));
    expect(fetchCurrentEnergyRates).toHaveBeenCalledWith(
      "access-token",
      business.id,
      "2026-12-12T10:00",
      expect.any(AbortSignal),
    );
    expect(await screen.findByText("89.25 ARS/m³")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Use now" }));
    await user.selectOptions(screen.getByLabelText("Filter by type"), "GAS");
    expect(fetchEnergyRateHistory).toHaveBeenLastCalledWith(
      "access-token",
      business.id,
      "GAS",
      expect.any(AbortSignal),
    );
  });

  it("lets an administrator update business timeZone and notifies parent", async () => {
    const updatedBusiness = {
      ...business,
      timeZone: "America/Argentina/Cordoba",
    };
    vi.mocked(updateBusiness).mockResolvedValue(updatedBusiness);
    const onBusinessUpdated = vi.fn();
    const user = userEvent.setup();

    render(
      <EnergyRatesPanel
        accessToken="access-token"
        business={business}
        onBusinessUpdated={onBusinessUpdated}
      />,
    );

    const tzInput = await screen.findByLabelText("IANA time zone");
    await user.clear(tzInput);
    await user.type(tzInput, "America/Argentina/Cordoba");
    await user.click(screen.getByRole("button", { name: "Update time zone" }));

    expect(updateBusiness).toHaveBeenCalledWith("access-token", business.id, {
      timeZone: "America/Argentina/Cordoba",
    });
    expect(onBusinessUpdated).toHaveBeenCalledWith(updatedBusiness);
  });

  it("keeps operators and viewers read-only for energy rates and settings", async () => {
    vi.mocked(fetchCurrentEnergyRates).mockResolvedValue({
      asOf: "2026-12-20T15:00:00.000Z",
      timeZone: business.timeZone,
      electricity: electricityRate,
      gas: gasRate,
    });
    vi.mocked(fetchEnergyRateHistory).mockResolvedValue([
      electricityRate,
      gasRate,
    ]);

    for (const role of ["OPERATOR", "VIEWER"] as const) {
      const { unmount } = render(
        <EnergyRatesPanel
          accessToken="access-token"
          business={{ ...business, role }}
        />,
      );

      expect(await screen.findByText("142.5 ARS/kWh")).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Save energy rate" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: "Update time zone" }),
      ).not.toBeInTheDocument();
      unmount();
    }
  });

  it("surfaces load and mutation errors and renders in Spanish", async () => {
    vi.mocked(fetchCurrentEnergyRates).mockRejectedValueOnce(
      new EnergyRatesRequestError(500),
    );

    const { unmount } = render(
      <EnergyRatesPanel accessToken="access-token" business={business} />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The API could not load energy rates (500).",
    );
    unmount();

    vi.mocked(fetchCurrentEnergyRates).mockResolvedValue(emptyCurrent);
    vi.mocked(updateBusiness).mockRejectedValueOnce(
      new BusinessRequestError(400),
    );
    vi.mocked(createEnergyRate).mockRejectedValueOnce(new Error("offline"));
    const user = userEvent.setup();

    await act(async () => {
      await i18n.changeLanguage("es");
    });

    render(<EnergyRatesPanel accessToken="access-token" business={business} />);

    expect(
      await screen.findByRole("heading", {
        name: "Tarifas de energía y zona horaria",
      }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Actualizar zona horaria" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La API no pudo actualizar la zona horaria del negocio (400).",
    );

    await user.type(screen.getByLabelText("Tarifa por unidad (ARS)"), "100");
    await user.click(screen.getByRole("button", { name: "Guardar tarifa" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo contactar a la API para registrar la tarifa de energía.",
    );
  });
});
