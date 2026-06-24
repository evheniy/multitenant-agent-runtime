# Multitenant Agent Runtime

A minimal multi-tenant agent runtime that executes multi-agent tasks as durable
Temporal workflows, isolates untrusted steps in a sandbox, and emits structured
traces for observability.

It wires together a small but complete local stack:

- REST API (Vyriy packages: `@vyriy/server`, `@vyriy/handler`, `@vyriy/router`)
- React UI (shared `@vyriy/webpack-config` build)
- Temporal workflow worker
- Postgres app database
- pgAdmin database UI
- Temporal workflow engine + Temporal UI
- Storybook / MDX docs

The current scope is intentionally small: it creates a runnable local
Temporal-backed tenant run flow with a demo sandbox payload and an isolated
worker step. There is no real auth, LLM, RAG, MCP, or Postgres persistence yet.

## Assignment Scope

This demo extends the original multi-tenant agent runtime with:

- Temporal workflow orchestration
- tenant-scoped Agent Registry / Control Plane MVP
- retryable and resumable agent steps
- isolated sandbox execution for untrusted code
- no-network sandbox mode
- structured Langfuse-style traces
- minimal API for starting and observing runs
- Playwright smoke/e2e regression checks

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
- [Isolation layer](./docs/isolation.md)

## Documentation Map

Start here when navigating the project docs:

| Topic               | Markdown                                                       | Storybook / wrapper                                        |
| ------------------- | -------------------------------------------------------------- | ---------------------------------------------------------- |
| Project overview    | [README.md](./README.md)                                       | [doc.mdx](./doc.mdx)                                       |
| UI/demo walkthrough | [docs/demo.md](./docs/demo.md)                                 | [docs/demo.mdx](./docs/demo.mdx)                           |
| Control Plane MVP   | [docs/control-plane-mvp.md](./docs/control-plane-mvp.md)       | [docs/control-plane-mvp.mdx](./docs/control-plane-mvp.mdx) |
| Playwright e2e      | [docs/e2e.md](./docs/e2e.md)                                   | -                                                          |
| Isolation model     | [docs/isolation.md](./docs/isolation.md)                       | [docs/isolation.mdx](./docs/isolation.mdx)                 |
| Temporal workflow   | [docs/temporal.md](./docs/temporal.md)                         | [docs/temporal.mdx](./docs/temporal.mdx)                   |
| React cockpit       | [docs/react-cockpit.md](./docs/react-cockpit.md)               | [docs/react-cockpit.mdx](./docs/react-cockpit.mdx)         |
| Local access        | [docs/access.md](./docs/access.md)                             | [docs/access.mdx](./docs/access.mdx)                       |
| API package         | [packages/api/README.md](./packages/api/README.md)             | [packages/api/doc.mdx](./packages/api/doc.mdx)             |
| Worker package      | [packages/worker/README.md](./packages/worker/README.md)       | [packages/worker/doc.mdx](./packages/worker/doc.mdx)       |
| UI package          | [packages/ui/README.md](./packages/ui/README.md)               | [packages/ui/doc.mdx](./packages/ui/doc.mdx)               |
| API workspace       | [workspaces/api/README.md](./workspaces/api/README.md)         | [workspaces/api/doc.mdx](./workspaces/api/doc.mdx)         |
| Worker workspace    | [workspaces/worker/README.md](./workspaces/worker/README.md)   | [workspaces/worker/doc.mdx](./workspaces/worker/doc.mdx)   |
| UI workspace        | [workspaces/ui/README.md](./workspaces/ui/README.md)           | [workspaces/ui/doc.mdx](./workspaces/ui/doc.mdx)           |
| Sandbox workspace   | [workspaces/sandbox/README.md](./workspaces/sandbox/README.md) | [workspaces/sandbox/doc.mdx](./workspaces/sandbox/doc.mdx) |
| Agent guide         | [AGENTS.md](./AGENTS.md)                                       | -                                                          |

Recorded media lives in [docs/images](./docs/images).

## Architecture

A tenant starts an agent run from the React cockpit or `POST /runs`. The REST
API starts a Temporal workflow; the workflow executes planner, isolated worker,
reviewer, and finalizer steps. The worker step crosses an Activity boundary and
runs inside a gVisor/Docker sandbox with no host network access. Every run is
scoped to its tenant, so one tenant never sees another tenant's runs.

```mermaid
flowchart LR
  UI["React cockpit (:3000)"] -->|REST /api/tenants/:tenantId/runs| API["REST API · Vyriy (:4000)"]
  API -->|start / approve / reject / query| T["Temporal (:7233)"]
  T <-->|"task queue: agent-runs"| W["Worker: agentRunWorkflow"]
  W -->|Activity: executeSandboxedAgentStep| SB["Sandbox runner: gVisor/runsc or hardened Docker"]
  SB --> IMG["agent-sandbox:local · no network"]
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
  running --> waiting_approval: planner + sandbox worker + reviewer
  running --> failed: activity/sandbox error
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
  calls planner, sandbox worker, reviewer, and finalizer activities, exposes
  state through a query, and waits for approve/reject signals before finalizing.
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

| Workspace                                    | Description                                              |
| -------------------------------------------- | -------------------------------------------------------- |
| [`@w/api`](./workspaces/api/README.md)       | REST API server (Vyriy) with OpenAPI/Scalar docs.        |
| [`@w/worker`](./workspaces/worker/README.md) | Temporal worker (`agentRunWorkflow` + sandbox activity). |
| [`@w/ui`](./workspaces/ui/README.md)         | React demo UI (`@vyriy/webpack-config`).                 |
| [`@w/sandbox`](./workspaces/sandbox)         | TypeScript sandbox image entrypoint and Docker build.    |

## Useful commands

```bash
yarn start         # docker compose up --build

yarn check         # lint + build + test
yarn fix           # prettier/eslint fix

yarn dev:storybook # run Storybook locally
yarn dev:worker    # run the worker locally
yarn dev:api       # run the API locally (tsx)
yarn dev:ui        # run the UI locally (webpack serve)
yarn build:sandbox # bundle the sandbox image entrypoint
yarn e2e           # run Playwright smoke/e2e tests against a running stack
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

## Control Plane MVP

The React UI now includes an `Agents` section next to `Runs / Cockpit`. It uses
the selected demo tenant to register active agents, open agent details, archive
agents, and display computed runtime status. See
[docs/control-plane-mvp.md](./docs/control-plane-mvp.md) for endpoint details,
status freshness rules, in-memory persistence notes, and the WorkOS placeholder.

Create an agent:

```bash
curl -X POST http://localhost:4000/api/tenants/tenant-a/agents \
  -H "content-type: application/json" \
  -d '{"name":"Lease Agent","type":"lease","description":"Demo registry agent"}'
```

Report runtime status:

```bash
curl -X POST http://localhost:4000/api/internal/tenants/tenant-a/agents/<agentId>/status \
  -H "content-type: application/json" \
  -d '{"status":"running","message":"Heartbeat received"}'
```

## Durable Isolated Run API

The assignment API is available without tenant path parameters. It uses the
demo tenant internally.

Create a run:

```bash
curl -X POST http://localhost:4000/runs \
  -H "content-type: application/json" \
  -d '{"input":"Analyze this task","agents":["planner","worker","reviewer"]}'
```

Response:

```json
{
  "runId": "run_...",
  "workflowId": "demo:run_...",
  "status": "started"
}
```

Fetch status:

```bash
curl http://localhost:4000/runs/<runId>
```

Stream status and trace events:

```bash
curl -N http://localhost:4000/runs/<runId>/stream
```

SSE example:

```txt
event: status
data: {"runId":"run_...","workflowId":"demo:run_...","stepId":"worker","status":"running"}

event: trace
data: {"traceId":"trace-run_...","observationId":"worker-success","name":"worker.execute","status":"success"}

event: result
data: {"runId":"run_...","workflowId":"demo:run_...","status":"completed","output":{"task":"Analyze this task"}}
```

The current Vyriy handler integration returns an SSE-formatted status snapshot
per request. The event format is compatible with a long-lived SSE response, but
the demo does not yet keep the HTTP connection open and push future Temporal
updates continuously.

## Isolation Model

The workflow worker never executes untrusted code directly.

All untrusted agent/tool execution crosses an Activity boundary and is delegated
to a `SandboxRunner`. In local development the implementation uses
gVisor/runsc when `SANDBOX_RUNNER=gvisor`, otherwise a hardened Docker fallback.
The sandbox command is started with no host network access, no privileged mode,
dropped Linux capabilities, memory/CPU/pids limits, a read-only root filesystem
where practical, a tmpfs `/tmp`, and explicit input/output mounts.

For production multi-tenant deployments, the intended isolation layer is
Firecracker microVMs with per-run or per-tenant VM lifecycle, immutable rootfs
images, no default egress, explicit brokered IO, and centralized audit logging.
The repository includes `FirecrackerSandboxRunner` as a documented provider
placeholder rather than a local Firecracker implementation.

The local sandbox image is owned by `@w/sandbox`. Docker Compose builds it with a
multi-stage Dockerfile: the build stage runs the TypeScript/Webpack bundle, then
the runtime stage copies only `dist/sandbox/cli.js` into a small Node Alpine
image. Local Docker Compose mounts the Docker socket into the trusted worker
container so the demo worker can launch sibling sandbox containers. This is a
local demo convenience, not a production hardening pattern.

## Retry and Timeout Strategy

Temporal retries the sandbox Activity, not the whole API request. The sandbox
step has:

- `startToCloseTimeout` to cap execution time
- retry policy with bounded attempts
- non-retryable error names for validation and policy violations
- workflow state and trace events stored in Temporal history/query state

This means a worker crash or transient sandbox startup failure can be retried,
while deterministic workflow state is preserved by Temporal. Workflow code does
not execute shell commands, Docker commands, or network calls directly.

## Trace Event Format

Each workflow step emits Langfuse-style trace observations into the queryable run
state and SSE stream:

```ts
type TraceEvent = {
  traceId: string;
  observationId: string;
  parentObservationId?: string;
  runId: string;
  workflowId: string;
  stepId: string;
  name: string;
  type: 'span' | 'generation' | 'event';
  status: 'started' | 'success' | 'error' | 'timeout';
  input?: unknown;
  output?: unknown;
  metadata?: Record<string, unknown>;
  startedAt: string;
  endedAt?: string;
};
```

## Production Hardening

For a real multi-tenant production system, this demo would be hardened with:

- Firecracker microVMs per run or per tenant
- no default network egress
- controlled egress proxy if network access is required
- signed sandbox images
- read-only root filesystem
- ephemeral workspace
- no secrets mounted into untrusted runtime
- per-tenant quotas
- rate limits
- audit logs
- durable trace persistence
- artifact scanning
- stricter seccomp/AppArmor profiles
- tenant-level data isolation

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

This is a focused technical assignment demo. Tenant/run API routes start and
query Temporal workflows. The worker registers `agentRunWorkflow`, waits for
approve/reject signals, and runs the untrusted worker step through a sandbox
Activity. The run registry is in memory only.

- No real LLM call yet; the sandbox image returns a deterministic demo payload.
- No real RAG pipeline yet.
- No MCP/tool execution yet.
- Firecracker is documented as the production target, but the local demo uses
  gVisor or hardened Docker fallback.
- The local Docker sandbox is not a complete production security boundary.
- SSE streaming is implemented as an SSE-formatted status snapshot, not a
  continuously pushed long-lived response.
- Trace persistence is in Temporal workflow state and in-memory API fallback,
  not a durable observability database.
- The run registry is in memory. Postgres and pgAdmin are provisioned in the
  local stack, but durable Postgres-backed run persistence is still next.
- No real auth or tenant identity model yet.

## Next steps

- Postgres persistence
- RAG/MCP extension points
- auth and tenant identity model
- durable trace storage and external observability integration
