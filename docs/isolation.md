# Isolation Layer

This demo keeps untrusted execution outside workflow code and behind an
Activity boundary.

## Runtime Boundary

`agentRunWorkflow` is deterministic Temporal workflow code. It plans the run,
records status and trace events, and calls Activities. It does not execute shell
commands, Docker commands, tool code, or network calls directly.

The untrusted worker step is `executeSandboxedAgentStep`, an Activity exported
from `@p/worker`. That Activity delegates to a `SandboxRunner` implementation:

- `DockerSandboxRunner` for the local hardened Docker fallback.
- `GVisorSandboxRunner` for local Docker hosts with the `runsc` runtime.
- `FirecrackerSandboxRunner` as the documented production target placeholder.

## Local Sandbox Image

The local image is owned by `@w/sandbox`.

```txt
workspaces/sandbox
  index.ts           # testable sandbox input/output logic
  cli.ts             # container process entrypoint
  types.ts           # mounted input/output contract
  webpack.config.ts  # bundles @w/sandbox to dist/sandbox/*.js
  Dockerfile         # multi-stage image build
```

The Dockerfile builds the TypeScript/Webpack bundle in a build stage, then
copies only `dist/sandbox/cli.js` into the runtime image. Docker Compose tags
that image as `agent-sandbox:local`.

The sandbox process reads:

```txt
/sandbox/input/input.json
```

and writes:

```txt
/sandbox/output/output.json
```

## Local Hardening

The Docker/gVisor command is intentionally restrictive:

- `--network none`
- `--read-only`
- no `--privileged` flag
- `--cpus 1`
- `--memory 512m`
- `--pids-limit 128`
- `--security-opt no-new-privileges`
- `--cap-drop ALL`
- `--tmpfs /tmp:rw,noexec,nosuid,size=64m`
- explicit read-only input mount
- explicit read/write output mount

When `SANDBOX_RUNNER=gvisor`, the runner adds `--runtime=runsc`. Otherwise it
uses the hardened Docker fallback.

## Local Demo Caveat

Docker Compose mounts the host Docker socket into the trusted worker container
so the worker can launch sibling sandbox containers. That keeps the untrusted
step inside a no-network sandbox, but the worker's Docker socket access is a
local demo convenience, not a production isolation model.

## Firecracker Production Target

For multi-tenant production, the intended isolation layer is Firecracker rather
than Docker socket access from the worker.

A real provider would need:

- KVM-enabled hosts
- signed kernel and rootfs artifacts
- jailed Firecracker process model
- per-run or per-tenant VM lifecycle
- no default network device or policy-controlled egress
- brokered input/output artifacts
- no secrets mounted into the guest
- CPU, memory, disk, and process quotas
- audit logs and trace correlation
- cleanup guarantees for crashed runs

`FirecrackerSandboxRunner` is currently a provider placeholder that documents
this boundary and returns an error in the local demo.

## Retry And Timeout

Temporal retries the sandbox Activity with bounded attempts and a
`startToCloseTimeout`. Validation and policy errors are marked non-retryable by
error name. Workflow state, status events, and trace observations remain in
Temporal history/query state, so a worker crash or transient sandbox startup
failure can be retried without losing deterministic workflow progress.
