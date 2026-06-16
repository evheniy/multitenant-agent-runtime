# @p/worker

Reusable Temporal worker logic for the multi-tenant agent runtime PoC.

This package owns the placeholder workflow, placeholder activity, environment
parsing, Temporal connection retry loop, and worker creation helpers. The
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

| Export                  | Description                                     |
| ----------------------- | ----------------------------------------------- |
| `placeholderActivity`   | Stub activity for the foundation worker.        |
| `placeholderWorkflow`   | Stub workflow that calls `placeholderActivity`. |
| `readWorkerEnvironment` | Reads Temporal worker settings from env values. |
| `connectToTemporal`     | Connects to Temporal with startup retries.      |
| `createWorkerOptions`   | Creates `@temporalio/worker` options.           |
| `runWorker`             | Connects, creates, logs, and runs the worker.   |
| `sleep`                 | Promise-based delay helper for retry loops.     |

## Types

Shared public types live in `types.ts` and are re-exported from the package
entry:

- `PlaceholderInput` - input accepted by the placeholder workflow/activity.
- `PlaceholderResult` - result returned by the placeholder workflow/activity.
- `WorkerEnvironment` - normalized worker runtime configuration.
- `WorkerEnvironmentSource` - environment-like source used for configuration.

## Environment defaults

`readWorkerEnvironment()` defaults to `localhost:7233` for local development.
The Docker image and Compose stack override this with `temporal:7233` so the
worker connects through Docker Compose service DNS.

## Scope

These are stubs for the foundation step. There is no real agent workflow,
human approval signal, isolated runner, LLM, RAG, or MCP integration yet.
