# @w/api

REST API workspace for the multi-tenant agent runtime PoC.

This workspace is a thin entry point: it starts an HTTP API with `@vyriy/server`,
adapts the router through `@vyriy/handler`, and wires each route to a handler
from [`@p/api`](../../packages/api/README.md). The route handler logic and the
OpenAPI document live in `@p/api` — this workspace only owns the routing.

## Routes

| Method | Path                                 | Description                                    |
| ------ | ------------------------------------ | ---------------------------------------------- |
| `GET`  | `/`                                  | Serves the Scalar API reference UI.            |
| `GET`  | `/openapi.json`                      | Returns the OpenAPI 3.0 document for the API.  |
| `GET`  | `/api/tenants/:tenantId/runs`        | Lists the runs for a tenant (stub).            |
| `POST` | `/api/tenants/:tenantId/runs`        | Creates a run for a tenant (stub).             |
| `GET`  | `/api/tenants/:tenantId/runs/:runId` | Returns a single tenant run (stub).            |
| `GET`  | `/healthcheck`                       | Health check, provided by the `api()` wrapper. |

Path params (`:tenantId`, `:runId`) are parsed by the `@vyriy/router` and passed
to the matching `@p/api` handler. Unknown routes return a `404` JSON response.

## Local development

Start the API from the repository root:

```bash
yarn dev:api
```

The server listens on `PORT` through `@vyriy/server`; when `PORT` is not set,
the default port is `3000`.

The root `yarn dev:api` script sets `PORT=4000`, matching the Docker Compose
port mapping.

After the server starts, open:

- `http://localhost:4000/` for the API reference UI.
- `http://localhost:4000/openapi.json` for the raw OpenAPI document.
- `http://localhost:4000/healthcheck` for the health check.
- `http://localhost:4000/api/tenants/tenant-a/runs` for the tenant runs stub.

## Validation

Run the API test suite:

```bash
yarn jest workspaces/api --runInBand --coverage=false
```

Run the full repository checks:

```bash
yarn check
```

## Build

Build the API bundle from the repository root:

```bash
yarn build:api
```

The build writes the server bundle to `dist/api/index.js`. Handlers from
`@p/api` are bundled in.

## Implementation notes

- `index.ts` is a thin entry: it creates the router, wires each route to a
  handler from `@p/api`, and starts the server.
- Handler logic, the OpenAPI document, and the Scalar page live in `@p/api`
  (one function per file).
- `index.test.ts` mocks the server adapter, loads `index.ts`, and validates the
  registered route behavior.
- `doc.mdx` imports this README so the same documentation appears in Storybook
  under `Workspaces/API`.
