# @p/worker

Reusable Temporal worker logic for the multi-tenant agent runtime PoC.

This package owns the agent run workflow, mock activity, approve/reject signals,
state query, environment parsing, Temporal connection retry loop, and worker
creation helpers. The
[`@w/worker`](../../workspaces/worker/README.md) workspace is a thin runtime
entry point that reads process configuration and starts this package.

## Usage

```ts
import { readWorkerEnvironment, runWorker } from '@p/worker';

await runWorker({
  environment: readWorkerEnvironment(),
  workflowsPath: '/app/workflows.js',
});
```

## Exports

| Export                  | Description                                      |
| ----------------------- | ------------------------------------------------ |
| `placeholderActivity`   | Stub activity for compatibility/demo coverage.   |
| `placeholderWorkflow`   | Stub workflow that calls `placeholderActivity`.  |
| `runAgentTask`          | Mock activity that returns a draft result.       |
| `agentRunWorkflow`      | Temporal workflow for tenant run orchestration.  |
| `approveRunSignal`      | Signal definition used to approve a waiting run. |
| `rejectRunSignal`       | Signal definition used to reject a waiting run.  |
| `getRunStateQuery`      | Query definition for current workflow state.     |
| `readWorkerEnvironment` | Reads Temporal worker settings from env values.  |
| `connectToTemporal`     | Connects to Temporal with startup retries.       |
| `createWorkerOptions`   | Creates `@temporalio/worker` options.            |
| `runWorker`             | Connects, creates, logs, and runs the worker.    |
| `sleep`                 | Promise-based delay helper for retry loops.      |

## Types

Shared public types live in `types.ts` and are re-exported from the package
entry:

- `AgentRunInput` - input accepted by `agentRunWorkflow`.
- `AgentRunState` - queryable workflow state.
- `AgentRunStatus` - run status.
- `RunAgentTaskInput` - input accepted by the mock activity.
- `RunAgentTaskResult` - draft result returned by the mock activity.
- `WorkerEnvironment` - normalized worker runtime configuration.
- `WorkerEnvironmentSource` - environment-like source used for configuration.

## Environment defaults

`readWorkerEnvironment()` defaults to `localhost:7233` for local development.
The Docker image and Compose stack override this with `temporal:7233` so the
worker connects through Docker Compose service DNS.

## Scope

`agentRunWorkflow` is real Temporal orchestration, but the activity is still a
mock. There is no isolated runner, LLM, RAG, MCP integration, or durable
Postgres-backed run registry yet.
