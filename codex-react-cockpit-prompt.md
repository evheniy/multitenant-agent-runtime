# Codex Prompt: React Cockpit for Temporal-backed Tenant Runs

You are working in this existing repository:

https://github.com/evheniy/multitenant-agent-runtime

## Current state

The repository already has a local multi-service PoC foundation:

- App UI on http://localhost:3000
- API on http://localhost:4000
- Temporal UI on http://localhost:8233
- Storybook/docs on http://localhost:6006
- pgAdmin on http://localhost:5050
- Postgres
- Temporal worker
- Docker Compose
- Vyriy REST API
- Tenant-scoped run API routes
- Temporal-backed run lifecycle should already exist or be in progress from the previous task

## Goal of this task

Build the first real React demo cockpit for the multi-tenant agent runtime.

The UI should let a user demonstrate the core PoC flow visually:

```txt
select tenant
-> start agent run
-> see workflow status
-> see draft
-> approve or reject
-> see completed/rejected state
-> switch tenant
-> verify another tenant cannot see the run
```

This task is about the UI layer and the browser-facing demo experience.

Do not add:

- real LLM calls
- real RAG
- MCP
- real auth
- Postgres persistence
- Docker agent runner
- broad backend refactors

Only make small API adjustments if the UI cannot work without them.

## Existing conventions

Keep the existing project style.

Use the existing React/Vite UI workspace.

Do not replace the API framework.

The API should remain based on:

- `@vyriy/server`
- `@vyriy/handler`
- `@vyriy/router`

The main health endpoint is:

```txt
GET /healthcheck
```

Do not add `/health` unless it already exists naturally.

## API endpoints expected by the UI

The UI should use these endpoints:

```txt
GET  /healthcheck
GET  /api/tenants/:tenantId/runs
POST /api/tenants/:tenantId/runs
GET  /api/tenants/:tenantId/runs/:runId
POST /api/tenants/:tenantId/runs/:runId/approve
POST /api/tenants/:tenantId/runs/:runId/reject
```

Default API base URL:

```txt
http://localhost:4000
```

Use `VITE_API_URL` if available.

Fallback to:

```txt
http://localhost:4000
```

## Required UI behavior

Build a single-page cockpit at:

```txt
http://localhost:3000
```

The page should show:

1. Header
2. API status
3. Tenant selector
4. Task form
5. Runs list
6. Selected run details
7. Approval/rejection actions
8. Event log
9. Local service links

## UI layout

The UI can be simple, but it should be clear and demo-friendly.

Suggested layout:

```txt
Multi-tenant Agent Runtime PoC

API status: online/offline

Tenant:
[ tenant-a ▼ ]

Task:
[ Prepare customer report                         ]
[ Start Agent Run ]

Runs for tenant-a:
- <runId> | waiting_approval | Prepare customer report
- <runId> | completed        | Another task

Selected Run:
Tenant: tenant-a
Run ID: <runId>
Status: waiting_approval
Task: Prepare customer report

Draft:
Draft result for tenant "tenant-a" run "..." task "Prepare customer report".

Actions:
[ Approve ] [ Reject ]

Result:
...

Events:
- Run created
- Agent task produced draft
- Waiting for human approval

Local tools:
- Temporal UI: http://localhost:8233
- Storybook: http://localhost:6006
- pgAdmin: http://localhost:5050
- API docs/OpenAPI: http://localhost:4000/openapi.json
```

## Tenant selector

Support at least:

```txt
tenant-a
tenant-b
```

Optional:

```txt
tenant-c
```

When the selected tenant changes:

- reload the runs list for that tenant
- clear selected run if it does not belong to the new tenant
- show empty state if the tenant has no runs

This is important for demonstrating tenant isolation.

## Task form

Default task text:

```txt
Prepare customer report
```

On submit:

- call `POST /api/tenants/:tenantId/runs`
- request body:

```json
{
  "task": "Prepare customer report"
}
```

After creation:

- refresh runs list
- select the newly created run
- start polling the selected run

## Runs list

For selected tenant:

- call `GET /api/tenants/:tenantId/runs`
- display only that tenant's runs
- each row/card should show:
  - runId, shortened if useful
  - task
  - status
  - createdAt or updatedAt if available

Clicking a run selects it.

If there are no runs:

```txt
No runs for this tenant yet.
```

## Selected run details

For selected run:

- call `GET /api/tenants/:tenantId/runs/:runId`
- display:
  - tenantId
  - runId
  - task
  - status
  - draft
  - result
  - events

## Polling

Poll the selected run every 1-2 seconds while status is:

```txt
running
waiting_approval
```

Stop or slow polling when status is terminal:

```txt
completed
rejected
failed
```

Also refresh the runs list after:

- creating a run
- approving a run
- rejecting a run

Keep polling implementation simple.

## Approve / Reject buttons

Show Approve and Reject buttons only when selected run status is:

```txt
waiting_approval
```

Approve behavior:

- call `POST /api/tenants/:tenantId/runs/:runId/approve`
- refresh selected run
- refresh list

Reject behavior:

- call `POST /api/tenants/:tenantId/runs/:runId/reject`
- refresh selected run
- refresh list

Disable buttons while request is in progress.

Show simple error message if request fails.

## Status badge

Add a small status display for run status.

Statuses:

```txt
running
waiting_approval
completed
rejected
failed
```

No need for fancy design.

Keep it readable.

## Event log

Display workflow events in order.

Each event may have:

```ts
{
  at: string;
  message: string;
}
```

Render as:

```txt
10:32:14 - Run created
10:32:15 - Agent task produced draft
10:32:15 - Waiting for human approval
```

If timestamp formatting is hard, show raw timestamp.

## API client

Create a small API client module in the UI workspace.

Suggested file:

```txt
workspaces/ui/src/api.ts
```

Suggested functions:

```ts
getApiStatus();
listTenantRuns(tenantId);
createTenantRun(tenantId, task);
getTenantRun(tenantId, runId);
approveTenantRun(tenantId, runId);
rejectTenantRun(tenantId, runId);
```

Keep error handling simple but visible in UI.

## Types

Create or update UI types.

Suggested file:

```txt
workspaces/ui/src/types.ts
```

Types should match API shape:

```ts
export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';

export type AgentRunEvent = {
  at: string;
  message: string;
};

export type AgentRun = {
  tenantId: string;
  runId: string;
  task: string;
  status: AgentRunStatus;
  draft?: string;
  result?: string;
  events?: AgentRunEvent[];
  createdAt?: string;
  updatedAt?: string;
};
```

## Styling

Keep styling simple and readable.

No UI library is required.

Use plain CSS or existing project styles.

Suggested priorities:

- readable layout
- clear panels/cards
- obvious buttons
- no excessive polish

Avoid adding heavy dependencies.

## Service links

Add a small section with local service links:

```txt
Temporal UI: http://localhost:8233
Storybook: http://localhost:6006
pgAdmin: http://localhost:5050
API healthcheck: http://localhost:4000/healthcheck
OpenAPI: http://localhost:4000/openapi.json
```

## Empty/error states

Add simple states:

- API offline
- No runs for selected tenant
- Run not selected
- Failed to load run
- Failed to create run
- Failed to approve/reject run

Keep messages short and useful.

## Important demo requirement

The UI should make tenant isolation visible.

Demo flow should work like this:

1. Select `tenant-a`.
2. Start task `Prepare customer report`.
3. Wait until status becomes `waiting_approval`.
4. Click Approve.
5. See status `completed`.
6. Switch to `tenant-b`.
7. Verify the tenant-a run is not shown.
8. Switch back to `tenant-a`.
9. Verify the run is visible again.

## README update

Update README with a new section:

```md
## Demo flow: React cockpit
```

Include steps:

1. Start stack:

```bash
npm start
```

2. Open UI:

```txt
http://localhost:3000
```

3. Select `tenant-a`.

4. Start an agent run with:

```txt
Prepare customer report
```

5. Wait for:

```txt
waiting_approval
```

6. Open Temporal UI if desired:

```txt
http://localhost:8233
```

7. Approve the run in the React UI.

8. Verify status:

```txt
completed
```

9. Switch to `tenant-b` and confirm the run is not visible.

Also keep the curl demo flow from the previous step if it exists.

## Storybook / docs

If Storybook is already configured and easy to update:

- Add a simple MDX/doc page for the React cockpit flow.

Suggested file:

```txt
docs/react-cockpit.mdx
```

Content:

- What the cockpit demonstrates
- Tenant selector
- Agent run lifecycle
- Human-in-the-loop approval
- Tenant isolation check

If this is too much, skip Storybook changes and only update README.

## Docker / compose

Make sure the UI still works through Docker Compose.

Acceptance:

```bash
npm start
```

Then open:

```txt
http://localhost:3000
```

The UI should call:

```txt
http://localhost:4000
```

If Vite env vars are build-time, make sure Dockerfile / compose passes:

```txt
VITE_API_URL=http://localhost:4000
```

Do not break existing service ports.

## Acceptance criteria

The task is complete when:

- `npm start` still starts the full Docker Compose stack.
- UI opens at `http://localhost:3000`.
- UI shows API status from `GET /healthcheck`.
- User can select `tenant-a` or `tenant-b`.
- User can create a run for selected tenant.
- UI displays the created run.
- UI displays selected run details.
- UI displays draft and events.
- UI shows Approve/Reject buttons when status is `waiting_approval`.
- Approve completes the run.
- Reject rejects the run.
- Switching tenant hides runs from the previous tenant.
- README contains React cockpit demo flow.
- Existing API, worker, Temporal UI, pgAdmin, and docs ports remain unchanged.

## Implementation style

- Keep UI code simple.
- Prefer explicit state and simple effects.
- Avoid heavy dependencies.
- Avoid broad backend changes.
- Only adjust API if needed for the UI to work.
- Preserve existing Vyriy API style.
- Preserve docs/access.md and docs/access.mdx.
- Run available checks and report results.
