export type SandboxWorkerInput = {
  runId: string;
  tenantId?: string;
  stepId: string;
  input?: {
    task?: unknown;
    plan?: unknown;
    agents?: unknown;
  };
  timeoutMs?: number;
};

export type SandboxWorkerOutput = {
  message: string;
  stepId: string;
  task: unknown;
  plan: unknown;
  agents: unknown[];
};
