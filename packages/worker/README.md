# @p/worker

Reusable Temporal worker logic for the multi-tenant agent runtime PoC.

This package owns the agent run workflow, planner/reviewer/finalizer activities,
sandbox execution activity, sandbox runner providers, approve/reject signals,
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

| Export                      | Description                                                   |
| --------------------------- | ------------------------------------------------------------- |
| `placeholderActivity`       | Stub activity for compatibility/demo coverage.                |
| `placeholderWorkflow`       | Stub workflow that calls `placeholderActivity`.               |
| `planAgentTask`             | Trusted planner activity.                                     |
| `executeSandboxedAgentStep` | Activity that delegates untrusted work to a sandbox runner.   |
| `reviewAgentResult`         | Trusted reviewer/evaluator activity.                          |
| `finalizeAgentRun`          | Trusted finalizer activity.                                   |
| `DockerSandboxRunner`       | Hardened local Docker sandbox runner.                         |
| `GVisorSandboxRunner`       | Docker sandbox runner configured for `runsc`.                 |
| `FirecrackerSandboxRunner`  | Production-oriented Firecracker placeholder provider.         |
| `buildDockerSandboxArgs`    | Builds the hardened Docker command arguments.                 |
| `agentRunWorkflow`          | Temporal workflow for durable tenant run orchestration.       |
| `approveRunSignal`          | Signal definition used to approve a waiting run.              |
| `rejectRunSignal`           | Signal definition used to reject a waiting run.               |
| `getRunStateQuery`          | Query definition for current workflow state and trace events. |
| `readWorkerEnvironment`     | Reads Temporal worker settings from env values.               |
| `connectToTemporal`         | Connects to Temporal with startup retries.                    |
| `createWorkerOptions`       | Creates `@temporalio/worker` options.                         |
| `runWorker`                 | Connects, creates, logs, and runs the worker.                 |

## Types

Shared public types live in `types.ts` and are re-exported from the package
entry:

- `AgentRunInput` - input accepted by `agentRunWorkflow`.
- `AgentRunState` - queryable workflow state.
- `AgentRunStatus` - run status.
- `TraceEvent` - Langfuse-style trace observation stored in workflow state.
- `SandboxExecutionInput` - input sent to a sandbox runner.
- `SandboxExecutionResult` - normalized sandbox result.
- `SandboxRunner` - interface implemented by local and production providers.
- `PlaceholderActivity` - placeholder activity function contract.
- `PlaceholderWorkflow` - placeholder workflow function contract.
- `AgentRunWorkflow` - tenant run workflow function contract.
- `ReadWorkerEnvironment` - worker environment reader function contract.
- `WorkerEnvironment` - normalized worker runtime configuration.
- `WorkerEnvironmentSource` - environment-like source used for configuration.

## Environment defaults

`readWorkerEnvironment()` defaults to `localhost:7233` for local development.
The Docker image and Compose stack override this with `temporal:7233` so the
worker connects through Docker Compose service DNS.

## Scope

`agentRunWorkflow` is real Temporal orchestration and the untrusted worker step
runs through a sandbox Activity. The local sandbox uses gVisor/runsc when
available or a hardened Docker fallback. Firecracker is documented as the
production target, but the local demo does not start Firecracker microVMs. There
is still no real LLM, RAG, MCP integration, or durable Postgres-backed run
registry yet.
