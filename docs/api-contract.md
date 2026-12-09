# API contract

The backend repository is the canonical source of OpenAPI. This repository
pins a versioned copy at `api-contract/openapi.yaml`; generated TypeScript
types are stored in `src/api/schema.d.ts`.

When the backend contract changes, update the pinned contract from the
reviewed backend version and regenerate the client with `npm run api:types`.
CI fails if the generated types are stale. Do not edit the generated file by
hand.
