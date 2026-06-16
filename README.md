# Multi-tenant Agent Runtime PoC

This project is a local PoC foundation for a multi-tenant agent runtime.

It wires together a small but complete local stack:

- REST API (Vyriy packages: `@vyriy/server`, `@vyriy/handler`, `@vyriy/router`)
- React UI (shared `@vyriy/webpack-config` build)
- Temporal workflow worker
- Postgres app database
- pgAdmin database UI
- Temporal workflow engine + Temporal UI
- Storybook / MDX docs

The current scope is intentionally small: it creates a runnable local
foundation with service stubs. There is no real auth, LLM, RAG, or MCP yet.

## Requirements

- Node.js `>=24.0.0`
- Yarn `4` (via Corepack)
- Docker + Docker Compose

## Quick start

```bash
yarn start
```

This runs:

```bash
docker compose up --build
```

and starts the whole local stack. Stop it with `Ctrl+C`, or from another shell:

```bash
docker compose down
```

## Local URLs

- App UI: http://localhost:3000
- API: http://localhost:4000
- API health: http://localhost:4000/healthcheck
- Temporal UI: http://localhost:8233
- Storybook: http://localhost:6006
- pgAdmin: http://localhost:5050

Inside Docker Compose, services share the `runtime` network and use service
DNS names such as `postgres:5432`, `temporal:7233`, and `api:4000`.

## Credentials and local access

See [docs/access.md](./docs/access.md) for local service URLs and demo
credentials (pgAdmin login, Postgres connection, Temporal address).

## Workspaces

| Workspace                                    | Description                                       |
| -------------------------------------------- | ------------------------------------------------- |
| [`@w/api`](./workspaces/api/README.md)       | REST API server (Vyriy) with OpenAPI/Scalar docs. |
| [`@w/worker`](./workspaces/worker/README.md) | Temporal worker (placeholder workflow/activity).  |
| [`@w/ui`](./workspaces/ui/README.md)         | React demo UI (`@vyriy/webpack-config`).          |

## Useful commands

```bash
yarn start         # docker compose up --build

yarn check         # lint + build + test
yarn fix           # prettier/eslint fix

yarn dev:storybook # run Storybook locally
yarn dev:worker    # run the worker locally
yarn dev:api       # run the API locally (tsx)
yarn dev:ui        # run the UI locally (webpack serve)
```

## Current scope

This step only creates a runnable local foundation with service stubs.
Tenant/run API routes return stub JSON, and the worker registers a placeholder
workflow and activity. Nothing implements business logic yet.

## Next steps

- API starts a Temporal workflow on `POST /api/tenants/:tenantId/runs`
- worker implements `agentRunWorkflow`
- human-in-the-loop approval signal
- tenant-scoped run state
- isolated Docker agent runner
- React cockpit for start/approve/reject flow
- Postgres persistence
- RAG/MCP extension points
