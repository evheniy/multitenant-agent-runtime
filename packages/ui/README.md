# @p/ui

Reusable React UI for the multi-tenant agent runtime PoC.

The package owns the cockpit application component, the API client, and small UI
helpers. The [`@w/ui`](../../workspaces/ui/README.md) workspace is a thin browser
entry point that mounts this package and provides the Webpack runtime
configuration.

## Usage

```tsx
import { App } from '@p/ui';

export const Root = () => <App apiUrl="http://localhost:4000" />;
```

`App` is the demo cockpit: it shows API status, tenant tabs, a task form, a runs
list, the selected run's details, approve/reject actions, an event log, loading
indicators, and local service links. It polls the selected run while its status
is non-terminal.

## Internal layout

- `App.tsx` composes the cockpit page.
- `hooks/useCockpit.ts` owns cockpit state, polling, API calls, optimistic runs,
  and tenant selection behavior.
- `components/` contains focused UI sections such as tenant tabs, task form,
  runs list, selected run details, spinner, and service links.
- `styles.ts` keeps shared inline style tokens used by the cockpit components.

## Exports

| Export                                      | Description                                       |
| ------------------------------------------- | ------------------------------------------------- |
| `App`                                       | Demo cockpit for the tenant run flow.             |
| `StatusBadge({ status })`                   | Colored badge for a run status.                   |
| `cockpitApi`                                | Default API client bound to `@vyriy/request`.     |
| `listTenantRuns(apiUrl, tenantId)`          | Lists the runs for a tenant.                      |
| `createTenantRun(apiUrl, tenantId, task)`   | Starts a run for a tenant.                        |
| `getTenantRun(apiUrl, tenantId, runId)`     | Fetches a single run.                             |
| `approveTenantRun(apiUrl, tenantId, runId)` | Approves a waiting run.                           |
| `rejectTenantRun(apiUrl, tenantId, runId)`  | Rejects a waiting run.                            |
| `checkApiHealth(apiUrl)`                    | Requests the configured API healthcheck route.    |
| `createServiceLinks(url)`                   | Creates the local service link list for the UI.   |
| `getHealthLabel(health)`                    | Formats a health state for display.               |
| `getStatusLabel(status)`                    | Human-readable label for a run status.            |
| `isTerminalStatus(status)`                  | Whether a run status is terminal (stops polling). |
| `formatEventTime(at)`                       | Formats an event timestamp as a clock time.       |
| `shortenRunId(runId)`                       | Shortens a run id for compact display.            |
| `errorMessage(error)`                       | Extracts a readable message from a thrown value.  |
| `tenants`                                   | Demo tenants used by the cockpit.                 |

## Types

Shared types live in `types.ts` and are re-exported from the package entry:

- `HealthState` - API health state shown in the UI (`loading`, `ok`, `error`).
- `ServiceLink` - a link rendered in the local services list.
- `AgentRunStatus` - lifecycle status of a run.
- `AgentRunEvent` - a single event in a run's timeline.
- `AgentRun` - a tenant run as returned by the API.
- `RunListResponse` / `CreateRunResponse` - API response bodies.
- `CockpitApi` - the API calls the cockpit needs (injectable in tests).
- `RunRequest` - minimal request client shape used by the API client.

## Runtime notes

`API_URL` is inlined into the browser bundle by `@w/ui`. In Docker Compose it
therefore stays `http://localhost:4000`, because the browser runs on the host
and cannot resolve Docker-only service names such as `api`.
