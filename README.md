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
Temporal-backed tenant run flow with mock agent work. There is no real auth,
LLM, RAG, MCP, or Postgres persistence yet.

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

| Workspace                                    | Description                                           |
| -------------------------------------------- | ----------------------------------------------------- |
| [`@w/api`](./workspaces/api/README.md)       | REST API server (Vyriy) with OpenAPI/Scalar docs.     |
| [`@w/worker`](./workspaces/worker/README.md) | Temporal worker (`agentRunWorkflow` + mock activity). |
| [`@w/ui`](./workspaces/ui/README.md)         | React demo UI (`@vyriy/webpack-config`).              |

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

## Demo flow

Start the full stack:

```bash
yarn start
```

Create a run:

```bash
curl -X POST http://localhost:4000/api/tenants/tenant-a/runs \
  -H "content-type: application/json" \
  -d '{"task":"Prepare customer report"}'
```

Check the run state:

```bash
curl http://localhost:4000/api/tenants/tenant-a/runs/<runId>
```

Approve the run:

```bash
curl -X POST http://localhost:4000/api/tenants/tenant-a/runs/<runId>/approve
```

Reject a waiting run instead:

```bash
curl -X POST http://localhost:4000/api/tenants/tenant-a/runs/<runId>/reject
```

Tenant isolation check:

```bash
curl http://localhost:4000/api/tenants/tenant-b/runs/<runId>
```

The cross-tenant request should return `404`. Workflow execution is visible in
Temporal UI at http://localhost:8233.

## Current scope

Tenant/run API routes start and query Temporal workflows. The worker registers a
mock `agentRunWorkflow`, waits for approve/reject signals, and calls a mock
`runAgentTask` activity. The run registry is in memory only.

## Next steps

- tenant-scoped run state
- isolated Docker agent runner
- React cockpit for start/approve/reject flow
- Postgres persistence
- RAG/MCP extension points
