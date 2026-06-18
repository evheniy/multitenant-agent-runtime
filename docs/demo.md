# UI demo

This walkthrough was captured from the real Docker Compose stack with
Playwright. It exercises the browser UI at `http://localhost:3000`, the API at
`http://localhost:4000`, the Temporal worker on the `agent-runs` task queue, and
the local no-network sandbox image.

## How it was captured

```bash
docker compose up --build
```

Then a Playwright script opened the cockpit, started a run for `tenant-a`,
waited for the Temporal workflow to reach `waiting_approval`, switched to
`tenant-b`, started a separate `tenant-b` run, switched back to `tenant-a`,
selected the first run, and approved it.

The screenshots and video are UI artifacts. The current runtime behind them is
the durable workflow path:

```txt
planner activity
  -> sandbox worker activity (agent-sandbox:local, no network)
  -> reviewer activity
  -> approval signal
  -> finalizer activity
```

To recapture the media, start the stack and run the same browser flow with
Playwright from the host. Docker must be available because the worker launches
the local sandbox image through the Docker socket.

## Full flow video

The video shows the full happy path plus tenant isolation: `tenant-a` gets its
own run, `tenant-b` does not see it, `tenant-b` can start a separate run, and
returning to `tenant-a` brings back the original run for approval.

<video controls muted playsinline src="./images/demo-full-flow.webm"></video>

[Open the full flow video](./images/demo-full-flow.webm)

## Artifacts

| Artifact              | Link                                                                      |
| --------------------- | ------------------------------------------------------------------------- |
| Full-flow video       | [demo-full-flow.webm](./images/demo-full-flow.webm)                       |
| Cockpit ready         | [demo-01-home.png](./images/demo-01-home.png)                             |
| Run request in flight | [demo-02-creating-run.png](./images/demo-02-creating-run.png)             |
| Waiting for approval  | [demo-03-waiting-approval.png](./images/demo-03-waiting-approval.png)     |
| Completed run         | [demo-04-completed-run.png](./images/demo-04-completed-run.png)           |
| Tenant isolation      | [demo-05-tenant-isolation.png](./images/demo-05-tenant-isolation.png)     |
| Return to tenant-a    | [demo-06-return-to-tenant-a.png](./images/demo-06-return-to-tenant-a.png) |

## Screenshots

## 1. Cockpit ready

The cockpit starts on `tenant-a`, checks API health, and shows an empty runs
list.

![Cockpit ready](./images/demo-01-home.png)

## 2. Run request in flight

Starting an agent run disables the start button and shows a visible loading
indicator while the request is in flight.

![Run request in flight](./images/demo-02-creating-run.png)

## 3. Waiting for approval

After Temporal runs the planner, no-network sandbox worker, and reviewer
activities, the workflow moves to `waiting_approval`. The selected run panel
shows the sandbox draft and approve/reject actions.

![Waiting for approval](./images/demo-03-waiting-approval.png)

## 4. Completed run

Approving the run sends the Temporal signal, refreshes the selected run, and
lets the workflow run the finalizer activity. The cockpit then shows the
completed result and event log.

![Completed run](./images/demo-04-completed-run.png)

## 5. Tenant isolation

Switching to `tenant-b` reloads the tenant-scoped runs list. The run created for
`tenant-a` is not visible.

![Tenant isolation](./images/demo-05-tenant-isolation.png)

## 6. Return to tenant-a

Switching back to `tenant-a` shows the completed run again.

![Return to tenant-a](./images/demo-06-return-to-tenant-a.png)

## API and trace slice

The assignment API exposes the same durable run path without tenant path
parameters:

```bash
curl -X POST http://localhost:4000/runs \
  -H "content-type: application/json" \
  -d '{"input":"Analyze this task","agents":["planner","worker","reviewer"]}'
```

Fetch the current state:

```bash
curl http://localhost:4000/runs/<runId>
```

Fetch an SSE-formatted status and trace snapshot:

```bash
curl -N http://localhost:4000/runs/<runId>/stream
```

The stream includes `status`, `trace`, and terminal `result` events. Trace
events follow the Langfuse-style shape documented in
[Isolation Layer](./isolation.md) and the root README.
