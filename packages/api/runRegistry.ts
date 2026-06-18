import type { Run } from './types.js';

/** A run tracked in the registry, paired with its Temporal workflow id. */
export type RegisteredRun = Run & {
  workflowId: string;
};

// In-memory, per-tenant run registry. This is intentionally non-durable for the
// PoC; a future step replaces it with Postgres-backed persistence.
const runsByTenant = new Map<string, Map<string, RegisteredRun>>();

/** Registers (or overwrites) a run for its tenant and returns it. */
export const registerTenantRun = (run: RegisteredRun): RegisteredRun => {
  const tenantRuns = runsByTenant.get(run.tenantId) ?? new Map<string, RegisteredRun>();
  tenantRuns.set(run.runId, run);
  runsByTenant.set(run.tenantId, tenantRuns);

  return run;
};

/** Returns a single registered run for a tenant, or `undefined` if unknown. */
export const getRegisteredTenantRun = (tenantId: string, runId: string): RegisteredRun | undefined =>
  runsByTenant.get(tenantId)?.get(runId);

/** Returns all registered runs for a tenant (empty when the tenant has none). */
export const listRegisteredTenantRuns = (tenantId: string): RegisteredRun[] => [
  ...(runsByTenant.get(tenantId)?.values() ?? []),
];

/** Returns a registered run by id across all tenants, or `undefined` if unknown. */
export const getRegisteredRun = (runId: string): RegisteredRun | undefined => {
  for (const tenantRuns of runsByTenant.values()) {
    const run = tenantRuns.get(runId);

    if (run) {
      return run;
    }
  }

  return undefined;
};

/** Clears the entire registry. Primarily a test helper. */
export const clearRunRegistry = (): void => {
  runsByTenant.clear();
};
