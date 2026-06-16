# Codex Prompt: Temporal-backed Tenant Run Flow

You are working in this existing repository:

https://github.com/evheniy/multitenant-agent-runtime

## Current state

The repository already has the local PoC foundation:

- Docker Compose
- UI
- API
- worker
- Postgres
- pgAdmin
- Temporal
- Temporal UI
- docs
- `docs/temporal.md`
- `docs/temporal.mdx`
- Vyriy REST API
- Vyriy router with path params
- placeholder Temporal worker/workflow/activity
- stub tenant run API routes
- 100% Jest coverage thresholds across statements, branches, functions, and lines

## Important existing conventions

- Keep using `@vyriy/server`, `@vyriy/handler`, and `@vyriy/router`.
- Do not replace the API with Express or Fastify.
- `/healthcheck` is provided by the `@vyriy/handler` API layer and should remain the main health endpoint.
- Do not add a separate `/health` endpoint unless it already exists naturally in the project.
- Keep the current monorepo/workspace style.
- Preserve existing docs and ports.
- Read `AGENTS.md` before changing code and follow the project map there.
- Use `yarn`, not `npm`, for repository scripts.
- Keep Docker Compose service-to-service traffic on the `runtime` network with service DNS names such as `temporal:7233`, `postgres:5432`, and `api:4000`.
- Keep UI `API_URL=http://localhost:4000` unless the UI architecture changes, because that URL is inlined into browser JavaScript.

## Goal of this task

Implement the first real end-to-end Temporal-backed tenant run flow.

This task should connect:

```txt
API -> Temporal workflow -> worker activity -> workflow state query -> approve/reject signal
```

Do not add:

- real LLM calls
- real RAG
- MCP
- real auth
- Postgres persistence
- Docker agent runner

Those are later steps.

## Files to inspect first

Before changing code, inspect the current implementation around:

- `workspaces/api/index.ts`
- `packages/api/createTenantRun.ts`
- `packages/api/listTenantRuns.ts`
- `packages/api/getTenantRun.ts`
- `packages/api/openApiDocument.ts`
- `packages/api/types.ts`
- `packages/worker/workflows.ts`
- `packages/worker/activities.ts`
- `packages/worker/types.ts`
- `workspaces/worker/index.ts` or the worker entrypoint
- `docker-compose.yml`
- `README.md`
- `docs/access.md`
- `docs/access.mdx`
- `docs/temporal.md`
- `docs/temporal.mdx`
- `AGENTS.md`

## Required API endpoints

Keep existing:

```txt
GET /healthcheck
GET /openapi.json
GET /
```

Keep and upgrade existing tenant endpoints:

```txt
GET  /api/tenants/:tenantId/runs
POST /api/tenants/:tenantId/runs
GET  /api/tenants/:tenantId/runs/:runId
```

Add new endpoints:

```txt
POST /api/tenants/:tenantId/runs/:runId/approve
POST /api/tenants/:tenantId/runs/:runId/reject
```

Use `@vyriy/router` path params for `tenantId` and `runId`.

## Temporal workflow

Replace or extend the placeholder workflow with a real `agentRunWorkflow`.

Workflow input:

```ts
export type AgentRunInput = {
  tenantId: string;
  runId: string;
  task: string;
};
```

Workflow status:

```ts
export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';
```

Workflow state:

```ts
export type AgentRunState = {
  tenantId: string;
  runId: string;
  task: string;
  status: AgentRunStatus;
  draft?: string;
  result?: string;
  events: AgentRunEvent[];
  createdAt: string;
  updatedAt: string;
};

export type AgentRunEvent = {
  at: string;
  message: string;
};
```

Workflow behavior:

1. Initialize state:
   - `status: 'running'`
   - event: `Run created`
2. Call activity `runAgentTask`.
3. Store returned draft in state.
4. Set status to `waiting_approval`.
5. Add event: `Agent task produced draft`.
6. Add event: `Waiting for human approval`.
7. Wait for either approve or reject signal.
8. If approved:
   - set status to `completed`
   - set result
   - add event: `Run approved`
   - add event: `Run completed`
9. If rejected:
   - set status to `rejected`
   - add event: `Run rejected`

Add Temporal primitives:

```ts
approveRunSignal;
rejectRunSignal;
getRunStateQuery;
agentRunWorkflow;
```

Use task queue:

```txt
agent-runs
```

Use workflow ID format:

```txt
${tenantId}:${runId}
```

Important:

The workflow ID must always include `tenantId`. This is part of the tenant isolation model.

## Activity

Implement `runAgentTask` as a mock activity for now.

Input:

```ts
export type RunAgentTaskInput = {
  tenantId: string;
  runId: string;
  task: string;
};
```

Output:

```ts
export type RunAgentTaskResult = {
  draft: string;
};
```

Example draft:

```txt
Draft result for tenant "tenant-a" run "<runId>" task "Prepare customer report".
```

Do not call LLMs.

Do not call external services.

## API behavior

### POST `/api/tenants/:tenantId/runs`

Request body:

```json
{
  "task": "Prepare customer report"
}
```

Behavior:

- Parse JSON body.
- Validate `task` as a non-empty string.
- Generate real `runId` with `crypto.randomUUID()`.
- Start `agentRunWorkflow`.
- Use workflow ID `${tenantId}:${runId}`.
- Register the run in an in-memory tenant-scoped registry for list endpoint.
- Return:

```json
{
  "tenantId": "tenant-a",
  "runId": "...",
  "workflowId": "tenant-a:...",
  "status": "running"
}
```

If body is missing or task is invalid, return a 400-style response if the project has an existing response helper. Otherwise return a simple JSON error response in the same style as existing handlers.

### GET `/api/tenants/:tenantId/runs`

For now, use an in-memory run registry.

Behavior:

- Return only runs registered for the requested tenant.
- Query Temporal state for each registered run if possible.
- If a workflow state cannot be queried, return a safe fallback object.
- Never return runs from other tenants.

Response example:

```json
{
  "tenantId": "tenant-a",
  "runs": [
    {
      "tenantId": "tenant-a",
      "runId": "...",
      "task": "Prepare customer report",
      "status": "waiting_approval",
      "draft": "...",
      "events": []
    }
  ]
}
```

### GET `/api/tenants/:tenantId/runs/:runId`

Behavior:

- Build workflow ID from `tenantId` and `runId`.
- Query workflow state through `getRunStateQuery`.
- Return 404 if workflow is not found.
- Never fetch by `runId` alone.

### POST `/api/tenants/:tenantId/runs/:runId/approve`

Behavior:

- Build workflow ID from `tenantId` and `runId`.
- Send approve signal to workflow.
- Return updated workflow state if possible.
- If updated state is not immediately available, return `{ "ok": true }`.

### POST `/api/tenants/:tenantId/runs/:runId/reject`

Behavior:

- Build workflow ID from `tenantId` and `runId`.
- Send reject signal to workflow.
- Return updated workflow state if possible.
- If updated state is not immediately available, return `{ "ok": true }`.

## Tenant isolation rules

Very important:

- API must never access a run by `runId` alone.
- Always derive workflow ID as `${tenantId}:${runId}`.
- `tenant-b` must not read, list, approve, or reject `tenant-a` runs.
- Cross-tenant access should return 404.
- The list endpoint must only use the tenant-scoped in-memory registry.

## API module structure

Keep the style of small functions in `packages/api`.

Likely add or update modules like:

```txt
packages/api/createTenantRun.ts
packages/api/listTenantRuns.ts
packages/api/getTenantRun.ts
packages/api/approveTenantRun.ts
packages/api/rejectTenantRun.ts
packages/api/temporalClient.ts
packages/api/runRegistry.ts
packages/api/types.ts
```

This is a suggestion, not a strict requirement. Preserve the existing project style.

## Worker module structure

Likely update:

```txt
packages/worker/workflows.ts
packages/worker/activities.ts
packages/worker/types.ts
```

Make sure the worker registers the new workflow and activity.

Keep the placeholder workflow only if useful, but the real API flow must use `agentRunWorkflow`.

## OpenAPI check

Confirm or fix the OpenAPI server URL:

- `servers[0].url` must be `http://localhost:4000`, not `http://localhost:3000`.

Also update OpenAPI to include:

```txt
POST /api/tenants/{tenantId}/runs/{runId}/approve
POST /api/tenants/{tenantId}/runs/{runId}/reject
```

Document statuses:

```txt
running
waiting_approval
completed
rejected
failed
```

Update examples from `stub-run-id` to realistic UUID-like values where useful.

Remove or reduce `mode: "stub"` from responses where the endpoint is now real.

## README update

Update README with a new section:

```md
## Demo flow: Temporal-backed tenant run
```

Include commands:

### Start the full stack

```bash
yarn start
```

### Create a run

```bash
curl -X POST http://localhost:4000/api/tenants/tenant-a/runs \
  -H "content-type: application/json" \
  -d '{"task":"Prepare customer report"}'
```

### Check run

```bash
curl http://localhost:4000/api/tenants/tenant-a/runs/<runId>
```

### Approve run

```bash
curl -X POST http://localhost:4000/api/tenants/tenant-a/runs/<runId>/approve
```

### Reject run

```bash
curl -X POST http://localhost:4000/api/tenants/tenant-a/runs/<runId>/reject
```

### Tenant isolation check

```bash
curl http://localhost:4000/api/tenants/tenant-b/runs/<runId>
```

Expected result:

```txt
404
```

Mention:

```txt
Temporal UI: http://localhost:8233
```

Keep `docs/access.md` and `docs/access.mdx` intact unless a URL must be corrected.
Update `docs/temporal.md` and `docs/temporal.mdx` if the Temporal behavior changes from placeholder integration to a real Temporal-backed tenant run flow.

## UI scope

Do not build the full React cockpit in this task.

If necessary, make only minimal UI updates to point users to:

- API
- Temporal UI
- demo curl commands in README

The next task will build the React cockpit.

## Acceptance criteria

The task is complete when:

- `yarn start` still starts the Docker Compose stack.
- API starts.
- Worker starts and connects to Temporal.
- `GET /healthcheck` works.
- `POST /api/tenants/tenant-a/runs` starts a Temporal workflow.
- Workflow reaches `waiting_approval`.
- `GET /api/tenants/tenant-a/runs/:runId` returns state with:
  - `tenantId`
  - `runId`
  - `task`
  - `status`
  - `draft`
  - `events`
- `POST /approve` completes the workflow.
- `POST /reject` rejects the workflow.
- `tenant-b` cannot access `tenant-a` run.
- OpenAPI uses port `4000`.
- README contains the curl demo flow.
- `docs/temporal.md` describes the real flow accurately.
- Storybook docs still build.
- Jest coverage remains 100% for statements, branches, functions, and lines.

## Implementation style

- Keep code simple and explicit.
- Preserve the Vyriy REST preset style.
- Use the existing router with params.
- Avoid broad refactors.
- Do not introduce a database yet.
- In-memory registry is acceptable for this step.
- Add TODOs for:
  - Postgres persistence
  - Docker isolated agent runner
  - React cockpit
  - RAG/MCP extension points
- Run available checks and report the result.

## Suggested validation

Prefer focused checks while working, then run broader checks before finishing:

```bash
yarn jest packages/api packages/worker workspaces/api workspaces/worker --runInBand --coverage=false
yarn test:jest --runInBand
yarn lint
yarn build:storybook
```

If Docker is available, also run:

```bash
docker compose config
```

For an end-to-end local smoke test, start the stack with:

```bash
yarn start
```
