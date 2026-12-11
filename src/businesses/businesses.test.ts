import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BusinessRequestError,
  createBusiness,
  fetchBusinesses,
} from "./businesses";
import type { Business } from "./businesses";

const business: Business = {
  id: "39bf15be-80ab-4b28-a1ef-0f7df0977d0f",
  name: "My bakery",
  currencyCode: "ARS",
  createdAt: "2026-12-10T12:00:00.000Z",
  role: "ADMINISTRATOR",
};

const fetchMock = vi.fn<typeof fetch>();

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("business API client", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_BASE_URL", "https://api.example.test");
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("fetches businesses with the caller's bearer token", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([business]));

    await expect(fetchBusinesses("access-token")).resolves.toEqual([business]);

    const apiRequest = fetchMock.mock.calls[0][0];
    expect(apiRequest).toBeInstanceOf(Request);
    if (!(apiRequest instanceof Request)) {
      throw new Error("Expected the API client to send a Request");
    }
    expect(apiRequest.headers.get("authorization")).toBe("Bearer access-token");
  });

  it("posts business name and currency using the typed endpoint", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(business, 201));

    await expect(
      createBusiness("access-token", {
        name: "My bakery",
        currencyCode: "ARS",
      }),
    ).resolves.toEqual(business);

    const apiRequest = fetchMock.mock.calls[0][0];
    expect(apiRequest).toBeInstanceOf(Request);
    if (!(apiRequest instanceof Request)) {
      throw new Error("Expected the API client to send a Request");
    }
    expect(apiRequest.url).toBe("https://api.example.test/api/v1/businesses");
    expect(apiRequest.method).toBe("POST");
    await expect(apiRequest.clone().json()).resolves.toEqual({
      name: "My bakery",
      currencyCode: "ARS",
    });
  });

  it("reports API errors when listing businesses", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: "Forbidden" }, 403),
    );

    await expect(fetchBusinesses("access-token")).rejects.toEqual(
      new BusinessRequestError(403),
    );
  });

  it("reports API errors when creating a business", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: "Invalid" }, 400));

    await expect(
      createBusiness("access-token", {
        name: "My bakery",
        currencyCode: "ARS",
      }),
    ).rejects.toEqual(new BusinessRequestError(400));
  });
});
