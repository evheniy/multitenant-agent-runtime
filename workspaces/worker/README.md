# @w/worker

Thin Temporal worker runtime for the multi-tenant agent runtime PoC.

The reusable worker logic lives in [`@p/worker`](../../packages/worker/README.md).
This workspace reads process configuration, points Temporal at the workflow
bundle, and starts the package worker runtime.

## Structure

```txt
index.ts           # thin entry: read env and run @p/worker
workflows.ts       # workflow re-export for local Temporal bundling
webpack.config.ts  # SSR build for the runtime and workflow module
bin/build.sh       # production bundle and runtime package install
bin/start.sh       # local production-like start script
Dockerfile         # production worker image
doc.mdx            # Storybook wrapper for this README
```

## Environment

| Variable                             | Default          | Description                              |
| ------------------------------------ | ---------------- | ---------------------------------------- |
| `TEMPORAL_ADDRESS`                   | `localhost:7233` | Temporal frontend address                |
| `TEMPORAL_TASK_QUEUE`                | `agent-runs`     | Task queue the worker listens on         |
| `TEMPORAL_NAMESPACE`                 | `default`        | Temporal namespace                       |
| `TEMPORAL_CONNECTION_ATTEMPTS`       | `30`             | Startup connection attempts              |
| `TEMPORAL_CONNECTION_RETRY_DELAY_MS` | `2000`           | Delay between startup connection retries |
| `TEMPORAL_WORKFLOWS_PATH`            | `./workflows.ts` | Workflow module path for Temporal        |

## Local development

```bash
yarn dev:worker
```

Requires a reachable Temporal server. With the root Docker Compose stack, the
worker container uses `temporal:7233`; local development defaults to
`localhost:7233` unless `TEMPORAL_ADDRESS` is set.

## Build

```bash
yarn build:worker
```

The build writes `index.js`, `workflows.js`, and runtime dependencies to
`dist/worker`.

## Production image

`Dockerfile` builds the worker with `bin/build.sh` and runs only the compiled
service from `dist/worker` with `node index.js`.

The Compose service sets `TEMPORAL_ADDRESS=temporal:7233` and
`TEMPORAL_TASK_QUEUE=agent-runs`, then joins the shared `runtime` network.

## Current Flow

The worker registers `agentRunWorkflow`, `placeholderWorkflow`, and the activity
implementations exported by `@p/worker`. `agentRunWorkflow` calls planner,
sandbox worker, reviewer, and finalizer activities, waits for approve/reject
signals before finalizing, and exposes current state and trace events through
`getRunStateQuery`.

## Next steps

- Persist run state outside the in-memory API registry.
