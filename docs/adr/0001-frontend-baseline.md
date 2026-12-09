# ADR 0001: Frontend baseline

## Status

Accepted

## Decision

Use React, TypeScript, and Vite for the English/Spanish Web SPA. Use
`react-i18next` for user-facing text and `Intl` with Argentina locale
conventions for display formatting. Generate API types from a pinned copy of
the backend OpenAPI contract.

## Consequences

- The MVP does not require server-side rendering or SEO-oriented routing.
- English and Spanish catalogs are the source for every user-facing string.
- Vitest/V8 enforces at least 81% coverage for branches, functions, lines, and
  statements. Generated API types, the API-client configuration wrapper, and
  application entry point are excluded.
- API values and stored data remain locale-independent.
