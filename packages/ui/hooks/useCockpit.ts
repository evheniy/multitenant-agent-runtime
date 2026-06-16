import { startTransition, useCallback, useEffect, useOptimistic, useState } from 'react';

import { checkApiHealth } from '../checkApiHealth.js';
import { cockpitApi } from '../cockpitApi.js';
import { createServiceLinks } from '../createServiceLinks.js';
import { errorMessage } from '../errorMessage.js';
import { isTerminalStatus } from '../isTerminalStatus.js';
import { tenants as defaultTenants } from '../tenants.js';
import type { AgentRun, CockpitApi, CreateRunResponse, HealthState, RunDecision, ServiceLink } from '../types.js';

export type UseCockpitOptions = {
  apiUrl?: string;
  checkHealth?: (apiUrl: string) => Promise<void>;
  serviceLinks?: readonly ServiceLink[];
  api?: CockpitApi;
  tenants?: readonly string[];
  pollIntervalMs?: number;
};

const defaultApiUrl = 'http://localhost:4000';
const defaultTask = 'Prepare customer report';

const upsertRun = (runs: AgentRun[], run: AgentRun) => {
  const existing = runs.some((item) => item.runId === run.runId);

  return existing ? runs.map((item) => (item.runId === run.runId ? run : item)) : [run, ...runs];
};

const upsertOptimisticRun = (runs: AgentRun[], run: AgentRun) => upsertRun(runs, run);

const toProvisionalRun = (created: CreateRunResponse, task: string): AgentRun => {
  const now = new Date().toISOString();

  return {
    tenantId: created.tenantId,
    runId: created.runId,
    task,
    status: created.status,
    events: [{ at: now, message: 'Run requested' }],
    createdAt: now,
    updatedAt: now,
  };
};

export const useCockpit = ({
  apiUrl = defaultApiUrl,
  checkHealth = checkApiHealth,
  serviceLinks,
  api = cockpitApi,
  tenants = defaultTenants,
  pollIntervalMs = 1500,
}: UseCockpitOptions) => {
  const resolvedApiUrl = apiUrl ?? defaultApiUrl;
  const resolvedServiceLinks = serviceLinks ?? createServiceLinks(resolvedApiUrl);

  const [health, setHealth] = useState<HealthState>('loading');
  const [tenant, setTenant] = useState(tenants[0]);
  const [task, setTask] = useState(defaultTask);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [optimisticRuns, addOptimisticRun] = useOptimistic(runs, upsertOptimisticRun);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [selectedRun, setSelectedRun] = useState<AgentRun | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loadingRuns, setLoadingRuns] = useState(true);
  const [loadingRun, setLoadingRun] = useState(false);
  const [creating, setCreating] = useState(false);
  const [acting, setActing] = useState(false);
  const [runsRefresh, setRunsRefresh] = useState(0);
  const [runRefresh, setRunRefresh] = useState(0);

  useEffect(() => {
    void checkHealth(resolvedApiUrl).then(
      () => setHealth('ok'),
      () => setHealth('error'),
    );
  }, [resolvedApiUrl, checkHealth]);

  useEffect(() => {
    let active = true;

    void api.listTenantRuns(resolvedApiUrl, tenant).then(
      (nextRuns) => {
        if (active) {
          setRuns(nextRuns);
          setRunsError(null);
          setLoadingRuns(false);
        }
      },
      (error: unknown) => {
        if (active) {
          setRuns([]);
          setRunsError(errorMessage(error, 'Failed to load runs'));
          setLoadingRuns(false);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [
    api,
    resolvedApiUrl,
    tenant,
    runsRefresh,
  ]);

  useEffect(() => {
    if (!selectedRunId) {
      return;
    }

    let active = true;

    void api.getTenantRun(resolvedApiUrl, tenant, selectedRunId).then(
      (run) => {
        if (active) {
          setSelectedRun(run);
          setRunError(null);
          setRuns((current) => upsertRun(current, run));
          setLoadingRun(false);
        }
      },
      (error: unknown) => {
        if (active) {
          setRunError(errorMessage(error, 'Failed to load run'));
          setLoadingRun(false);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [
    api,
    resolvedApiUrl,
    tenant,
    selectedRunId,
    runRefresh,
  ]);

  useEffect(() => {
    if (!selectedRunId || pollIntervalMs <= 0) {
      return;
    }

    if (selectedRun?.status && isTerminalStatus(selectedRun.status)) {
      return;
    }

    const timer = setInterval(() => {
      setLoadingRun(true);
      setRunRefresh((value) => value + 1);
    }, pollIntervalMs);

    return () => clearInterval(timer);
  }, [selectedRunId, selectedRun?.status, pollIntervalMs]);

  const handleTenantChange = (next: string) => {
    setTenant(next);
    setRuns([]);
    setRunsError(null);
    setLoadingRuns(true);
    setSelectedRunId(null);
    setSelectedRun(null);
    setRunError(null);
    setActionError(null);
    setLoadingRun(false);
  };

  const handleCreate = useCallback(async () => {
    setCreating(true);
    setCreateError(null);

    try {
      const trimmedTask = task.trim();
      const created = await api.createTenantRun(resolvedApiUrl, tenant, trimmedTask);
      const run = toProvisionalRun(created, trimmedTask);
      startTransition(() => addOptimisticRun(run));
      setSelectedRun(run);
      setSelectedRunId(created.runId);
      setLoadingRun(true);
      setLoadingRuns(true);
      setRunsRefresh((value) => value + 1);
    } catch (error) {
      setCreateError(errorMessage(error, 'Failed to create run'));
    } finally {
      setCreating(false);
    }
  }, [
    api,
    resolvedApiUrl,
    tenant,
    task,
    addOptimisticRun,
  ]);

  const handleDecision = useCallback(
    async (decision: RunDecision, runId: string) => {
      setActing(true);
      setActionError(null);

      try {
        const run =
          decision === 'approve'
            ? await api.approveTenantRun(resolvedApiUrl, tenant, runId)
            : await api.rejectTenantRun(resolvedApiUrl, tenant, runId);
        setSelectedRun(run);
        startTransition(() => addOptimisticRun(run));
        setLoadingRuns(true);
        setRunsRefresh((value) => value + 1);
      } catch (error) {
        setActionError(errorMessage(error, `Failed to ${decision} run`));
      } finally {
        setActing(false);
      }
    },
    [
      api,
      resolvedApiUrl,
      tenant,
      addOptimisticRun,
    ],
  );

  const selectRun = (run: AgentRun) => {
    setSelectedRun(run);
    setSelectedRunId(run.runId);
    setRunError(null);
    setActionError(null);
    setLoadingRun(true);
  };

  return {
    resolvedApiUrl,
    serviceLinks: resolvedServiceLinks,
    tenants,
    health,
    tenant,
    task,
    runs: optimisticRuns,
    runsError,
    selectedRunId,
    selectedRun,
    runError,
    createError,
    actionError,
    loadingRuns,
    loadingRun,
    creating,
    acting,
    setTask,
    handleTenantChange,
    handleCreate,
    handleDecision,
    selectRun,
  };
};
