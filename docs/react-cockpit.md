# React cockpit

The React cockpit is the browser-facing demo for the multi-tenant agent runtime.
It runs at http://localhost:3000 and drives the Temporal-backed run lifecycle
through the tenant-scoped REST API at http://localhost:4000.

## What it demonstrates

The cockpit makes the core PoC flow visible end to end:

```txt
select tenant tab
-> start agent run
-> see workflow status
-> see draft
-> approve or reject
-> see completed/rejected state
-> switch tenant
-> verify another tenant cannot see the run
```

## Tenant tabs

The tabs switch the active tenant (`tenant-a`, `tenant-b`, `tenant-c`). Changing
the tenant:

- reloads the runs list for that tenant,
- clears the selected run,
- shows an empty state when the tenant has no runs,
- shows a loading indicator while the runs request is in flight.

This is the visible tenant isolation check: a run created for `tenant-a` is not
listed for `tenant-b`.

## Agent run lifecycle

Starting a run posts the task to `POST /api/tenants/:tenantId/runs`. The cockpit
then selects the new run immediately, shows it optimistically, and polls
`GET /api/tenants/:tenantId/runs/:runId` while the status is non-terminal
(`running`, `waiting_approval`). Polling stops once the run reaches a terminal
status (`completed`, `rejected`, `failed`).

The selected run panel shows the tenant, run id, task, a status badge, the draft,
the result, and the ordered event log. The draft is produced by the
Temporal-backed planner, sandbox worker, and reviewer steps; the browser does not
execute untrusted work.

## Human-in-the-loop approval

When a run is `waiting_approval`, the cockpit shows **Approve** and **Reject**
buttons:

- Approve calls `POST /api/tenants/:tenantId/runs/:runId/approve`.
- Reject calls `POST /api/tenants/:tenantId/runs/:runId/reject`.

Both refresh the selected run and the runs list. The buttons are disabled while a
request is in flight, and failures show a short error message.

## Demo steps

1. Start the stack with `yarn start` and open http://localhost:3000.
2. Select `tenant-a`.
3. Start an agent run with the task `Prepare customer report`.
4. Wait for the status to become `waiting_approval`.
5. Click **Approve** and watch the status become `completed`.
6. Switch to `tenant-b` and confirm the run is not visible.
7. Switch back to `tenant-a` and confirm the run is visible again.

Workflow execution is also visible in Temporal UI at http://localhost:8233.
