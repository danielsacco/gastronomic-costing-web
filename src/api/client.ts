import createClient from "openapi-fetch";
import type { paths } from "./schema";

export function createApiClient() {
  return createClient<paths>({ baseUrl: getApiBaseUrl() });
}

export function getApiBaseUrl(): string {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;
  if (!baseUrl) {
    throw new Error("VITE_API_BASE_URL must be configured");
  }

  return baseUrl;
}
