# Temporal

This project uses Temporal as the workflow runtime for long-running tenant
agent runs.

Temporal is a durable workflow engine: application code defines workflows and
activities, while Temporal stores workflow state, retries work, and lets workers
resume after restarts. In this PoC, Temporal is the durable orchestration layer
for multi-step agent runs.

## How This Project Uses It

- `docker-compose.yml` starts a local Temporal dev server as the `temporal`
  service.
- `temporal-ui` exposes the Temporal UI at http://localhost:8233.
- `workspaces/worker` starts a Node.js Temporal worker.
- `packages/worker` owns the reusable worker logic, `agentRunWorkflow`,
  planner/reviewer/finalizer activities, sandbox execution activity,
  approve/reject signals, state query, connection retry loop, and environment
  parsing.
- `workspaces/sandbox` owns the TypeScript/Webpack entrypoint for the local
  no-network sandbox image.
- The worker connects to `TEMPORAL_ADDRESS` and listens on
  `TEMPORAL_TASK_QUEUE`.
- `workspaces/api` starts workflows, queries workflow state, and sends
  approve/reject signals through `@temporalio/client`.

Inside Docker Compose, the worker uses:

```txt
TEMPORAL_ADDRESS=temporal:7233
TEMPORAL_TASK_QUEUE=agent-runs
TEMPORAL_NAMESPACE=default
```

For local development outside Docker, the default Temporal address is
`localhost:7233`.

## Current Flow

`POST /api/tenants/:tenantId/runs` and `POST /runs` validate input, create a run
id, start `agentRunWorkflow`, and store the run in an in-memory registry used by
the API. Tenant workflow ids always use `${tenantId}:${runId}`.

The workflow:

- starts as `running`;
- calls the planner activity;
- calls the sandbox worker activity, which runs untrusted work through
  `DockerSandboxRunner` or `GVisorSandboxRunner`;
- calls the reviewer activity;
- stores a sandbox draft and Langfuse-style trace events;
- waits in `waiting_approval`;
- calls the finalizer activity after the API sends the approve signal;
- rejects when the API sends the reject signal.

`GET /api/tenants/:tenantId/runs/:runId` and `GET /runs/:runId` query workflow
state. `GET /runs/:runId/stream` returns an SSE-formatted status and trace
snapshot. List, approve, and reject endpoints first check the tenant-scoped
registry so a run created for `tenant-a` is not visible to `tenant-b`.

Expected next steps:

- persist tenant-scoped run state;
- replace the demo sandbox payload with real tenant-safe agent/tool execution;
- persist trace events outside workflow state.

## Useful Commands

Start the full local stack:

```bash
yarn start
```

Start only the worker process locally:

```bash
yarn dev:worker
```

Run worker tests:

```bash
yarn jest packages/worker workspaces/worker --runInBand --coverage=false
```
