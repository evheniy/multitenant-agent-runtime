# @p/api

Pure request handlers for the multi-tenant agent runtime API.

Each handler is a small function that returns a Vyriy route result
(`{ body, headers?, statusCode? }`). The [`@w/api`](../../workspaces/api/README.md)
workspace is a thin entry point that wires these handlers to routes. The
package holds the logic, the workspace holds the routing.

## Usage

```ts
import * as handlers from '@p/api';

router.get('/api/tenants/:tenantId/runs', async ({ pathParameters }) => {
  const { tenantId } = pathParameters as { tenantId: string };

  return handlers.listTenantRuns(tenantId);
});
```

## Handlers

| Function                        | Description                                                 |
| ------------------------------- | ----------------------------------------------------------- |
| `listTenantRuns(tenantId)`      | Lists the runs for a tenant and returns an empty stub list. |
| `createTenantRun(tenantId)`     | Creates a tenant run and returns a stub run.                |
| `getTenantRun(tenantId, runId)` | Gets a single tenant run and returns a stub run.            |
| `openApiDocument()`             | Serves the OpenAPI document for the tenant/run endpoints.   |
| `scalarPage()`                  | Serves the HTML page that renders the OpenAPI doc.          |

Each handler lives in its own file with a matching test, for example
`listTenantRuns.ts` and `listTenantRuns.test.ts`.

## Types

Shared types live in `types.ts` and are re-exported from the package entry:

- `Run` — a single tenant run.
- `RunList` — the list of runs for a tenant.
- `RunMode` — the run mode (`'stub'` for the foundation step).
- `HandlerResult` — the route result every handler returns.

## Scope

These are stubs for the foundation step. There is no real run state, Temporal
workflow, LLM, RAG, or MCP yet — see the `TODO` notes in each handler.
