# Control Plane MVP

This increment adds a small Agent Registry / Control Plane slice without
replacing the existing Temporal-backed cockpit.

## What Was Added

- Tenant-scoped agent registry API under `/api/tenants/:tenantId/agents`.
- Internal runtime heartbeat endpoint under
  `/api/internal/tenants/:tenantId/agents/:agentId/status`.
- In-memory `packages/api/agentRegistry.ts`, separate from the run registry.
- React `Agents` console section next to `Runs / Cockpit`.
- Agent status badge for `running`, `idle`, `error`, `stale`, and `unknown`.
- Playwright smoke/e2e tests for the old cockpit, new registry UI, and API.

## Endpoints

```http
GET    /api/tenants/:tenantId/agents
POST   /api/tenants/:tenantId/agents
GET    /api/tenants/:tenantId/agents/:agentId
PATCH  /api/tenants/:tenantId/agents/:agentId
DELETE /api/tenants/:tenantId/agents/:agentId/archive

GET    /api/tenants/:tenantId/agents/:agentId/status
POST   /api/internal/tenants/:tenantId/agents/:agentId/status
```

`GET /agents` returns active agents only. Archive is a soft delete, so archived
agents remain addressable but are hidden from the default active list.
Cross-tenant reads return `404`.

## Status Behavior

Agents start with computed status `unknown`. A runtime can report `running`,
`idle`, or `error` through the internal status endpoint. If the last heartbeat
is older than two minutes, reads expose computed status `stale` while preserving
the last reported status in memory.

## Persistence

The registry is intentionally in memory for this MVP. Postgres is provisioned
by Docker Compose, but there is no application persistence layer yet. A later
step can replace `agentRegistry.ts` with a Postgres-backed repository without
changing the route shape.

## Auth Placeholder

The UI behaves like a demo authenticated session. Existing tenant tabs provide
the tenant context for both runs and agents.

TODO: replace demo tenant selection with WorkOS organization-to-tenant mapping.
Future permissions can distinguish `admin` operations such as create/archive
from `viewer` operations such as list/details/status.

## UI Notes

The app keeps simple internal console navigation instead of adding a router:

- `Runs / Cockpit`
- `Agents`

The agent list polls status every four seconds while visible. This is enough for
the local demo. A future durable status stream can reuse the existing SSE
direction when the server supports long-lived push responses.

## Regression Tests

See [docs/e2e.md](./e2e.md). The e2e suite is intentionally smoke-focused and
expects the local Docker Compose stack to already be running.
