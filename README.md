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

## Demo

The PoC includes published Storybook documentation with demo notes,
screenshots, and a recorded flow:
[Live demo docs](https://evheniy.github.io/multitenant-agent-runtime/?path=/docs/docs-demo--api).

▶ Watch the recorded cockpit flow before reading the implementation details:
[docs/demo.md](./docs/demo.md). It shows tenant-scoped runs, tenant tab
isolation, selecting a running job, and approving it through the UI.

The demo shows a multi-tenant agent runtime cockpit: tenant selection, agent run
creation, Temporal-backed workflow state, human approval, completion, and tenant
isolation.

Quick links:

- [Live docs](https://evheniy.github.io/multitenant-agent-runtime/?path=/docs/docs-demo--api)
- [Repository](https://github.com/evheniy/multitenant-agent-runtime)
- [Recorded walkthrough](./docs/demo.md)
- [Full-flow video](./docs/images/demo-full-flow.webm)
- [Demo screenshots](./docs/demo.md#screenshots)

## Architecture

A tenant starts an agent run from the React cockpit. The REST API starts a
Temporal workflow; the worker runs the (mock) agent task, produces a draft, and
waits for a human approve/reject decision. Every run is scoped to its tenant, so
one tenant never sees another tenant's runs.

```mermaid
flowchart LR
  UI["React cockpit (:3000)"] -->|REST /api/tenants/:tenantId/runs| API["REST API · Vyriy (:4000)"]
  API -->|start / approve / reject / query| T["Temporal (:7233)"]
  T <-->|"task queue: agent-runs"| W["Worker: agentRunWorkflow + mock activity"]
  API -. tenant-scoped, in-memory .-> REG["Run registry"]
  TUI["Temporal UI (:8233)"] --> T
  subgraph data ["Provisioned — not used for persistence yet"]
    PG[("Postgres (:5432)")] --- PGA["pgAdmin (:5050)"]
  end
  DOCS["Storybook / docs (:6006)"]
```

Run lifecycle (the status shown in the cockpit and queried from the workflow):

```mermaid
stateDiagram-v2
  [*] --> running
  running --> waiting_approval: agent task produced draft
  running --> failed: activity error
  waiting_approval --> completed: approve
  waiting_approval --> rejected: reject
  completed --> [*]
  rejected --> [*]
  failed --> [*]
```

## Mapping to Meeting Notes

- Multi-tenant run isolation: tenant-scoped API routes, tenant tabs in the UI,
  tenant-prefixed Temporal workflow IDs, and tenant-scoped run lookup.
- Temporal orchestration: `agentRunWorkflow` runs on the `agent-runs` task queue,
  calls the mock agent activity, exposes state through a query, and waits for
  approve/reject signals.
- Human approval loop: the React cockpit can select a waiting run and approve or
  reject it through the API.
- Demo readiness: Docker Compose starts the full local stack, and
  [docs/demo.md](./docs/demo.md) includes the recorded UI flow plus screenshots.
- Persistence and integration gaps: the known missing pieces are listed in
  [Limitations](#limitations) and [Next steps](#next-steps).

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

## Service URLs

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

## Demo flow: React cockpit

The React cockpit at http://localhost:3000 drives the same flow from the
browser. See [docs/react-cockpit.md](./docs/react-cockpit.md) for cockpit
details and [docs/demo.md](./docs/demo.md) for the recorded walkthrough.

1. Start the stack:

   ```bash
   yarn start
   ```

2. Open the UI: http://localhost:3000
3. Select `tenant-a`.
4. Start an agent run with the task `Prepare customer report`.
5. Wait for the status to become `waiting_approval`.
6. Optionally open Temporal UI at http://localhost:8233 to inspect the workflow.
7. Click **Approve** in the cockpit.
8. Verify the status becomes `completed`.
9. Switch to `tenant-b` and confirm the run is not visible, then switch back to
   `tenant-a` and confirm it is visible again.

## Limitations

Tenant/run API routes start and query Temporal workflows. The worker registers a
mock `agentRunWorkflow`, waits for approve/reject signals, and calls a mock
`runAgentTask` activity. The run registry is in memory only.

- No real LLM call yet; the agent activity returns a deterministic draft.
- No real RAG pipeline yet.
- No MCP/tool execution yet.
- Docker isolated runner is a next step and may stay optional depending on the
  runtime isolation model.
- The run registry is in memory. Postgres and pgAdmin are provisioned in the
  local stack, but durable Postgres-backed run persistence is still next.
- No real auth or tenant identity model yet.

## Next steps

- isolated Docker agent runner
- Postgres persistence
- RAG/MCP extension points
- auth and tenant identity model
- observability around workflow and activity execution
