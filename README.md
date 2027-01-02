# Gastronomic Costing Web

Bilingual web application for gastronomic recipe costing, built with React,
TypeScript, and Vite.

## Repositories

- [Web frontend](https://github.com/danielsacco/gastronomic-costing-web)
- [Backend API](https://github.com/danielsacco/gastronomic-costing-api)

## Local development

Requirements: Node.js 22+ and npm.

```sh
npm ci
npm run start:web:local
```

`start:web:local` creates `.env` from `.env.example` if needed and starts Vite.
It assumes the API and local Keycloak are already running. Set
`VITE_API_BASE_URL` in `.env` to the backend API origin; OpenAPI paths include
the `/api/v1` prefix.

Open the Web app at `http://localhost:5173/` (Vite's default port, root path
`/`). If that port is already in use, Vite selects another available port and
prints the URL in the terminal.

To run the Web and API together, install dependencies in both repositories
first, then run this from the Web repository:

```sh
npm run start:stack:local
```

This launches the API's local startup script, then Vite. Press Ctrl+C to stop
both application processes; PostgreSQL and Keycloak remain running. To stop
those services, run `docker compose down` from the API repository.

The sample OIDC settings use the local Keycloak realm and SPA client. Create a
development user in the realm through the Keycloak admin console; API access
tokens are kept in browser `sessionStorage` and sent only as bearer credentials
to the API.

## Checks

```sh
npm run api:types:check
npm run format:check
npm run lint
npm run typecheck
npm run test:cov
npm run build
npm run hooks:install
```

The English and Spanish interface uses Argentina number/date conventions.
Storage and API representations do not depend on the display locale.

The business workspace includes bilingual recipe creation, editing, archiving,
ingredients, ordered preparation steps, additional expenses, and authenticated
image upload/retrieval for local development storage. Production image storage
must be configured by the backend before production deployment.

## Scope

The frontend targets the approved MVP. Inventory, sub-recipes, VAT, secondary
currency, and JSON/CSV import/export are not part of the initial release.

## License

GNU General Public License v3.0 only. See [LICENSE](./LICENSE).
