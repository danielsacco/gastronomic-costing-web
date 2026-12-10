import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchAuthSession } from "./auth-session";

describe("fetchAuthSession", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends the access token as a bearer credential", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        new Response(
          JSON.stringify({ subject: "local-user", email: "chef@example.test" }),
          { headers: { "content-type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchAuthSession("signed-access-token")).resolves.toEqual({
      subject: "local-user",
      email: "chef@example.test",
    });

    const [input, init] = fetchMock.mock.calls[0]!;
    const request = new Request(input, init);
    expect(request.url).toBe("http://localhost:3000/api/v1/auth/me");
    expect(request.headers.get("authorization")).toBe(
      "Bearer signed-access-token",
    );
  });

  it("reports rejected session requests with their HTTP status", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000");
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    await expect(
      fetchAuthSession("expired-access-token"),
    ).rejects.toMatchObject({ status: 401 });
  });
});
