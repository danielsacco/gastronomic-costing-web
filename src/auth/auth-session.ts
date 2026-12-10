import type { components } from "../api/schema";
import { createApiClient } from "../api/client";

export type AuthSession = components["schemas"]["AuthSessionResponseDto"];

export class AuthSessionRequestError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`The session request failed with status ${status}`);
    this.name = AuthSessionRequestError.name;
    this.status = status;
  }
}

export async function fetchAuthSession(
  accessToken: string,
  signal?: AbortSignal,
): Promise<AuthSession> {
  const { data, response } = await createApiClient().GET("/api/v1/auth/me", {
    headers: { authorization: `Bearer ${accessToken}` },
    signal,
  });

  if (!response.ok || !data) {
    throw new AuthSessionRequestError(response.status);
  }

  return data;
}
