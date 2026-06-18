# @p/api

Pure request handlers for the multi-tenant agent runtime API.

Each handler is a small function that returns a Vyriy route result
(`{ body, headers?, statusCode? }`). The [`@w/api`](../../workspaces/api/README.md)
workspace is a thin entry point that wires these handlers to routes. The
package holds the logic, the workspace holds the routing.

## Usage

```ts
import * as handlers from '@p/api';

router.post('/api/tenants/:tenantId/runs', async ({ body, pathParameters }) => {
  const { tenantId } = pathParameters as { tenantId: string };

  return handlers.createTenantRun(tenantId, body ?? null);
});

router.post('/runs', async ({ body }) => handlers.createRun(body ?? null));
```

## Handlers

| Function                            | Description                                                   |
| ----------------------------------- | ------------------------------------------------------------- |
| `listTenantRuns(tenantId)`          | Lists registered tenant runs and queries Temporal state.      |
| `createTenantRun(tenantId)`         | Starts `agentRunWorkflow` for a validated tenant task.        |
| `createRun()`                       | Starts an assignment-style demo run from `{ input, agents }`. |
| `getTenantRun(tenantId, runId)`     | Gets a single tenant run state from Temporal.                 |
| `getRun(runId)`                     | Gets a demo run by id.                                        |
| `streamRun(runId)`                  | Returns an SSE-formatted status/trace/result snapshot.        |
| `approveTenantRun(tenantId, runId)` | Sends the workflow approve signal.                            |
| `rejectTenantRun(tenantId, runId)`  | Sends the workflow reject signal.                             |
| `openApiDocument()`                 | Serves the OpenAPI document for the run endpoints.            |
| `scalarPage()`                      | Serves the HTML page that renders the OpenAPI doc.            |

Each handler lives in its own file with a matching test, for example
`listTenantRuns.ts` and `listTenantRuns.test.ts`.

## Types

Shared types live in `types.ts` and are re-exported from the package entry:

- `Run` — a single tenant run.
- `RunList` — the list of runs for a tenant.
- `TraceEvent` — Langfuse-style trace event emitted by workflow steps.
- `AgentRunStatus` — run status (`running`, `waiting_approval`, `completed`,
  `rejected`, `failed`).
- `HandlerResult` — the route result every handler returns.
- `TenantRunTemporal` — injectable Temporal runtime used by handlers and tests.

## Scope

The package starts and queries real Temporal workflows through
`@temporalio/client`. The workflow state is durable in Temporal, but the API's
run id registry and trace fallback are still in memory. There is no real LLM,
RAG, MCP, auth, or Postgres persistence yet.
