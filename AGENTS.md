# Repository guidance

## Purpose and boundaries

This repository contains the English/Spanish Web client for the Gastronomic
Costing System. It consumes the separately versioned backend REST API. Keep
API types generated from the pinned contract; do not hand-maintain duplicate
request/response definitions.

## Development

- Use English for source code, identifiers, comments, tests, and project
  documentation. Put all user-facing translations in the i18n catalogs.
- Copy `.env.example` to `.env` and set `VITE_API_BASE_URL`.
- Run `npm ci`, `npm run api:types`, and `npm run dev`.
- The initial display locale is Argentina (`es-AR`); API values remain
  locale-independent.

## Quality

- Run `npm run api:types:check`, `npm run format:check`, `npm run lint`,
  `npm run typecheck`, `npm run test:cov`, and `npm run build` before a PR.
- Unit coverage thresholds are greater than 80% for lines, statements,
  functions, and branches. The committed thresholds are enforced by CI and
  must not be reduced.
- Coverage excludes generated API types and the small API client configuration
  wrapper, in addition to the application entry point and test setup.
- Include focused tests for new interaction and formatting behavior.
- Do not place secrets or populated `.env` files in Git.

## Changes

Keep PRs to one independently reviewable outcome. Preserve the MVP boundary:
no inventory, sub-recipes, VAT, secondary currency, or JSON/CSV import/export.
Use accessible labels and keyboard-operable controls.
