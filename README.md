# Gastronomic Costing Web

Bilingual web application for gastronomic recipe costing, built with React,
TypeScript, and Vite.

## Repositories

- [Web frontend](https://github.com/danielsacco/gastronomic-costing-web)
- [Backend API](https://github.com/danielsacco/gastronomic-costing-api)

## Local development

Requirements: Node.js 22+ and npm.

```sh
cp .env.example .env
npm ci
npm run api:types
npm run dev
```

Set `VITE_API_BASE_URL` in `.env` to the backend API origin. The OpenAPI paths
include the `/api/v1` prefix.

Start the API's local Keycloak service before signing in:

```sh
cd ../gastronomic-costing-api
docker compose up -d keycloak
```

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
