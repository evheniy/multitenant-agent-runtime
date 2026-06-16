import type { Run } from './types.js';

export type RegisteredRun = Run & {
  workflowId: string;
};

const runsByTenant = new Map<string, Map<string, RegisteredRun>>();

export const registerTenantRun = (run: RegisteredRun): RegisteredRun => {
  const tenantRuns = runsByTenant.get(run.tenantId) ?? new Map<string, RegisteredRun>();
  tenantRuns.set(run.runId, run);
  runsByTenant.set(run.tenantId, tenantRuns);

  return run;
};

export const getRegisteredTenantRun = (tenantId: string, runId: string): RegisteredRun | undefined =>
  runsByTenant.get(tenantId)?.get(runId);

export const listRegisteredTenantRuns = (tenantId: string): RegisteredRun[] => [
  ...(runsByTenant.get(tenantId)?.values() ?? []),
];

export const clearRunRegistry = (): void => {
  runsByTenant.clear();
};
