# Project Agent Guide

This repository follows a calm engineering style: changes should be explicit, reusable, typed, documented, tested, and easy to reason about.

Use this guide as the default behavior for AI agents and contributors working in this repository. Prefer local package conventions when they are more specific than this document.

## Project Snapshot

This is a local PoC foundation for a multi-tenant agent runtime. The current
scope is a runnable stack that starts durable Temporal agent runs, executes the
untrusted worker step through a local no-network sandbox, emits structured
trace events, and exposes a small API/UI demo. There is no real auth, LLM, RAG,
MCP, tenant persistence, durable trace store, or production Firecracker runtime
yet.

The local stack includes:

- REST API using `@vyriy/server`, `@vyriy/handler`, and `@vyriy/router`.
- Reusable API handlers in `@p/api`.
- React UI in `@p/ui`, mounted by the `@w/ui` browser workspace.
- Temporal worker logic in `@p/worker`, started by the `@w/worker` runtime.
- TypeScript sandbox image entrypoint in `@w/sandbox`, built as
  `agent-sandbox:local`.
- Postgres, pgAdmin, Temporal dev server, Temporal UI, and Storybook docs.

## Workspace Map

Keep package and workspace responsibilities separate:

- `packages/api` (`@p/api`) owns pure route handlers, the in-memory run and
  agent registries, OpenAPI document, Scalar page, shared API/status/trace
  types, and handler tests.
- `workspaces/api` (`@w/api`) is a thin HTTP entry point. It creates the router,
  maps tenant routes plus the assignment `/runs` routes to `@p/api`, and starts
  the server.
- `packages/ui` (`@p/ui`) owns reusable React UI, the cockpit and Agent
  Registry console sections, API health checks, local service links, UI types,
  and tests.
- `workspaces/ui` (`@w/ui`) owns the browser mount point, Webpack config,
  scripts, and static UI Docker image.
- `packages/worker` (`@p/worker`) owns Temporal worker helpers,
  `agentRunWorkflow`, planner/reviewer/finalizer activities, the sandbox
  execution activity, `DockerSandboxRunner`, `GVisorSandboxRunner`,
  `FirecrackerSandboxRunner`, signals/query definitions, env parsing,
  connection retry, and tests.
- `workspaces/worker` (`@w/worker`) is the runtime entry point and workflow
  bundle wrapper for Temporal.
- `workspaces/sandbox` (`@w/sandbox`) owns the TypeScript sandbox process,
  sandbox input/output types, Webpack config, tests, and multi-stage Dockerfile
  for the local `agent-sandbox:local` image.

Prefer putting reusable behavior in `packages/*` and process/runtime wiring in
`workspaces/*`.

## Local Stack Knowledge

Use `yarn start` for the Docker Compose stack. It runs:

```bash
docker compose up --build
```

Local browser URLs:

- UI: `http://localhost:3000`
- API: `http://localhost:4000`
- API health: `http://localhost:4000/healthcheck`
- Temporal UI: `http://localhost:8233`
- Storybook/docs: `http://localhost:6006`
- pgAdmin: `http://localhost:5050`

Inside Docker Compose, services join the `runtime` network. Use service DNS
names for container-to-container traffic:

- Postgres: `postgres:5432`
- Temporal: `temporal:7233`
- API, when called by another container: `api:4000`
- Sandbox image: `agent-sandbox:local` (built from
  `workspaces/sandbox/Dockerfile`)

Do not add Compose `links`; the shared network and service DNS are the intended
mechanism.

Keep `API_URL=http://localhost:4000` for the UI Docker build/runtime unless the
UI architecture changes. `API_URL` is inlined into browser JavaScript, and the
browser runs on the host where Docker-only names like `api` do not resolve.

Demo credentials and connection details live in `docs/access.md`.
The isolation model lives in `docs/isolation.md`.

## Commands

Use Yarn 4 via Corepack. The repository requires Node.js `>=24.0.0`.

Common commands:

```bash
yarn start         # docker compose up --build
yarn check         # lint + test + build
yarn lint          # TypeScript + Prettier + ESLint
yarn test          # Jest
yarn build         # API + worker + UI + Storybook
yarn fix           # Prettier + ESLint fixes

yarn dev:api       # local API on PORT=4000
yarn dev:ui        # local UI on port 3000
yarn dev:worker    # local worker, expects Temporal to be reachable
yarn dev:storybook # local Storybook on port 6006
yarn build:sandbox # bundle @w/sandbox to dist/sandbox/*.js
yarn e2e           # Playwright smoke/e2e tests, expects the stack to be running
```

Focused validation examples:

```bash
yarn jest packages/api --runInBand --coverage=false
yarn jest packages/ui --runInBand --coverage=false
yarn jest packages/worker --runInBand --coverage=false
yarn jest workspaces/api --runInBand --coverage=false
yarn jest workspaces/sandbox --runInBand --coverage=false
yarn prettier <files> --check
yarn eslint <files>
E2E_UI_URL=http://localhost:3000 E2E_API_URL=http://localhost:4000 yarn e2e
```

`docker compose config` is useful when Docker is available. In WSL, Docker may
be unavailable until Docker Desktop WSL integration is enabled.
`yarn check` may need network access because the API and worker build scripts
run production `npm install` commands inside `dist`.

## Routes and Runtime Defaults

The API currently exposes:

- `GET /`
- `GET /openapi.json`
- `GET /healthcheck`
- `POST /runs`
- `GET /runs/:runId`
- `GET /runs/:runId/stream`
- `GET /api/tenants/:tenantId/runs`
- `POST /api/tenants/:tenantId/runs`
- `GET /api/tenants/:tenantId/runs/:runId`
- `POST /api/tenants/:tenantId/runs/:runId/approve`
- `POST /api/tenants/:tenantId/runs/:runId/reject`
- `GET /api/tenants/:tenantId/agents`
- `POST /api/tenants/:tenantId/agents`
- `GET /api/tenants/:tenantId/agents/:agentId`
- `PATCH /api/tenants/:tenantId/agents/:agentId`
- `DELETE /api/tenants/:tenantId/agents/:agentId/archive`
- `GET /api/tenants/:tenantId/agents/:agentId/status`
- `POST /api/internal/tenants/:tenantId/agents/:agentId/status`

`yarn dev:api` sets `PORT=4000`. If `PORT` is omitted, `@vyriy/server` defaults
to `3000`.

Worker environment defaults live in `packages/worker/readWorkerEnvironment.ts`.
Local development defaults to `TEMPORAL_ADDRESS=localhost:7233`; Docker Compose
overrides it to `temporal:7233`. The default task queue is `agent-runs`, and the
namespace is `default`.

`POST /runs` is the assignment-style API and uses the demo tenant internally.
Tenant-scoped UI routes remain under `/api/tenants/:tenantId/runs`.
`GET /runs/:runId/stream` returns an SSE-formatted status/trace/result snapshot.
The current Vyriy integration does not keep a long-lived push stream open.

The Agent Registry / Control Plane MVP is also tenant-scoped and in memory.
`GET /api/tenants/:tenantId/agents` returns active agents only; archive is a
soft delete. Agent status starts as `unknown`, accepts reported `running`,
`idle`, or `error`, and computes `stale` when the last heartbeat is older than
two minutes. The UI uses the existing demo tenant tabs as an auth placeholder;
future WorkOS integration should map organization IDs to internal tenant IDs
and add `admin`/`viewer` permissions.

## Temporal and Sandbox Flow

`agentRunWorkflow` is the durable orchestration layer. Keep workflow code
deterministic: do not execute shell commands, Docker commands, untrusted code,
network calls, filesystem calls, random UUID generation, or other side effects
from workflow code.

The workflow currently runs:

```txt
planner activity
  -> sandbox worker activity
  -> reviewer activity
  -> wait for approve/reject signal
  -> finalizer activity
```

Untrusted execution must stay inside `executeSandboxedAgentStep`, which
delegates to a `SandboxRunner`. The local default is `DockerSandboxRunner`;
`SANDBOX_RUNNER=gvisor` selects `GVisorSandboxRunner` and adds
`--runtime=runsc`; `SANDBOX_RUNNER=firecracker` selects the documented
Firecracker placeholder and is not enabled for local execution.

The local Docker/gVisor sandbox command must keep these hardening properties
unless a change explicitly explains why they must differ:

- no host network access (`--network none`)
- no privileged mode
- dropped Linux capabilities (`--cap-drop ALL`)
- `--security-opt no-new-privileges`
- CPU, memory, and pids limits
- read-only root filesystem where practical
- tmpfs `/tmp`
- explicit read-only input mount and read/write output mount only

The local sandbox process reads `/sandbox/input/input.json` and writes
`/sandbox/output/output.json`. It is a short-lived job container, so it should
not grow a service-style healthcheck unless the sandbox becomes a long-running
daemon.
`DockerSandboxRunner` creates one-time bind-mounted input/output directories.
The output directory must stay writable by the sandbox image user; otherwise the
container fails with `EACCES: permission denied, open
'/sandbox/output/output.json'`.
Keep sandbox business logic in testable modules such as `workspaces/sandbox/index.ts`.
Container-only bootstrap files such as `workspaces/sandbox/cli.ts` may be
excluded from coverage only when the underlying input/output behavior is covered
by unit tests.

## Tracing and Status

Workflow state includes an ordered event timeline and Langfuse-style trace
events. Every workflow step should emit start and completion/failure traces with
`traceId`, `observationId`, `runId`, `workflowId`, `stepId`, `name`, `type`,
`status`, and timestamps. Sandbox timeouts should be represented with trace
status `timeout`, not collapsed into generic `error`.

The run registry in `packages/api/runRegistry.ts` and Agent Registry in
`packages/api/agentRegistry.ts` are intentionally in memory and are only demo
lookup/fallback stores. Durable run progress belongs to Temporal workflow
history/query state, not API process memory; durable agent registry persistence
is still a future Postgres-backed step.

## Core Principles

- Prefer simple modules over clever frameworks or hidden conventions.
- Keep package and project boundaries explicit.
- Avoid project-specific coupling in reusable code.
- Extract only proven reusable behavior.
- Keep public APIs small, typed, documented, and stable.
- Prefer SSR-friendly and SSG-friendly code paths when working with frontend or shared code.
- Keep integrations replaceable and avoid hard coupling to a CMS, framework, vendor, or runtime host.
- Prefer infrastructure assumptions that are easy to deploy, observe, and replace.
- Prefer the option that is simpler to explain, easier to evolve, and calmer to maintain.

## File Shape

- Prefer one exported runtime method, component, helper, or class per production file when it stays readable.
- Prefer one matching test file per production file, for example `feature.ts` and `feature.test.ts`.
- Use focused folders when behavior naturally splits into several related files.
- Keep `index.ts` as a public re-export surface only. Do not place implementation logic in it.
- Use relative import and export specifiers that match the package module style.
- Use `.js` relative specifiers in TypeScript source for ESM/NodeNext packages.
- Add `types.ts` when public shared types are part of the package contract.
- Keep constants near the code that owns them unless they are shared or clarify repeated behavior.

## Public Surface

- Every new public export must be re-exported from the package or module public entry point.
- Add or update public-surface tests when exports change.
- Add JSDoc for public exports when behavior, parameters, return values, or usage expectations need explanation.
- Always keep JSDoc actualized: whenever you change an export's signature, behavior, return value, defaults, or HTTP route, update its JSDoc in the same change. Treat a stale or contradictory doc comment as a bug, and remove JSDoc for anything you delete.
- Avoid exporting internal helpers only to make tests easier.
- Do not hand-maintain package `exports` maps unless the project has a real custom publishing need.

## Tests

- Cover public behavior and meaningful edge cases.
- Prefer behavior-focused tests over private implementation lock-in.
- Keep tests deterministic.
- Avoid real network, filesystem, timers, browser, or cloud dependencies unless the behavior specifically requires them.
- When mocking modules, install mocks before loading the module under test.
- Use focused validation when changing behavior.

Example validation commands:

```bash
yarn test
```

For workspaces, prefer the project convention, for example:

```bash
yarn workspace <package-name> test
```

For Jest-based packages, focused validation may look like:

```bash
yarn jest packages/<package> --runInBand --coverage=false
```

## Documentation

- Keep `README.md` concise and usage-oriented.
- Start package READMEs with `# <package>`.
- Document real public exports, supported options, and examples that actually work.
- Update docs when public behavior changes.
- Treat `AGENTS.md` as living project knowledge, not a static prompt. Whenever
  architecture, routes, commands, workspace/package ownership, Docker Compose
  wiring, sandbox/isolation behavior, Temporal flow, validation commands, docs
  structure, or known limitations change, update this file in the same change.
- Before finishing meaningful repository changes, quickly compare the change
  against `AGENTS.md` and sync any new project knowledge so future agents do not
  inherit stale assumptions.
- Keep generated docs wrappers, such as `doc.mdx`, aligned with the README when the project uses them.
- For component packages, include visual documentation or stories for supported states and common usage.
- There are eight project README files outside generated/vendor folders: root,
  `packages/api`, `packages/ui`, `packages/worker`, `workspaces/api`,
  `workspaces/ui`, `workspaces/worker`, and `workspaces/sandbox`.
- Storybook `doc.mdx` files import the adjacent `README.md` with `?raw`; when a
  README title or purpose changes, make sure the matching `Meta title` still
  makes sense.
- Keep `docs/access.md` aligned with Docker Compose ports, service names,
  credentials, and health paths.
- Keep `docs/isolation.md` aligned with sandbox runner flags, Docker Compose
  sandbox image wiring, and Firecracker/gVisor/Docker limitations.
- Keep `docs/demo.md` and `docs/demo.mdx` aligned. `docs/demo.mdx` imports
  image/video assets explicitly so Storybook bundles the recorded media.
- Keep `docs/control-plane-mvp.md` aligned with Agent Registry routes, in-memory
  persistence assumptions, status heartbeat/stale behavior, and WorkOS TODOs.
- Keep `docs/e2e.md` aligned with Playwright scripts, required running
  services, and environment variables.
- Do not claim the Docker fallback is equivalent to Firecracker. Document the
  local Docker socket mount as a demo convenience, not a production isolation
  model.

## Components

- Prefer lightweight React components with TypeScript when working in React packages.
- Keep components SSR-friendly and avoid browser globals during render.
- Prefer composable props and predictable ergonomics.
- Put each public component in its own file with a matching test.
- Add stories or examples when a component has visual states, variants, or interaction states.
- Keep styling explicit and reusable. Avoid hidden theme assumptions unless they are part of the package contract.

## Change Discipline

- Keep changes scoped to the requested behavior.
- Avoid unrelated refactors and metadata churn.
- Sync implementation, tests, docs, JSDoc, examples, and public re-exports together.
- Do not introduce new dependencies unless they clearly reduce complexity or are already part of the project direction.
- Prefer small, reviewable changes over broad rewrites.
- Preserve existing conventions unless there is a clear reason to change them.

## Before Finishing

Check that the change is complete:

- Public exports are updated.
- JSDoc on changed exports matches their current signature and behavior.
- Public-surface tests are updated when exports change.
- Matching unit tests exist for new behavior.
- README examples still match the real API.
- Visual docs, stories, or examples are updated for visible component behavior.
- TypeScript imports follow the package module style.
- No unrelated files, formatting churn, or generated artifacts were changed.
