import type { SandboxExecutionInput, SandboxExecutionResult, SandboxRunner } from './types.js';

/**
 * Production-oriented Firecracker provider placeholder.
 *
 * A real implementation would require host KVM access, a signed kernel and
 * immutable rootfs, a jailed Firecracker process model, VM lifecycle management,
 * explicit artifact IO, no default network device or a policy-controlled egress
 * tap, per-run resource limits, telemetry, and cleanup guarantees.
 */
export class FirecrackerSandboxRunner implements SandboxRunner {
  execute(input: SandboxExecutionInput): Promise<SandboxExecutionResult> {
    const now = new Date().toISOString();

    return Promise.resolve({
      stepId: input.stepId,
      status: 'error',
      error: 'FirecrackerSandboxRunner is a production placeholder and is not enabled in the local demo.',
      startedAt: now,
      endedAt: now,
    });
  }
}
