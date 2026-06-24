import { startTransition, useCallback, useEffect, useOptimistic, useState } from 'react';

import { agentRegistryApi } from '../agentRegistryApi.js';
import { errorMessage } from '../errorMessage.js';
import type { Agent, AgentRegistryApi, AgentStatus, AgentType } from '../types.js';

export type UseAgentsOptions = {
  apiUrl: string;
  tenant: string;
  api?: AgentRegistryApi;
  pollIntervalMs?: number;
};

const upsertAgent = (agents: Agent[], agent: Agent) => {
  if (agent.lifecycleState === 'archived') {
    return agents.filter((item) => item.id !== agent.id);
  }

  const existing = agents.some((item) => item.id === agent.id);

  return existing ? agents.map((item) => (item.id === agent.id ? agent : item)) : [agent, ...agents];
};

const upsertOptimisticAgent = (agents: Agent[], agent: Agent) => upsertAgent(agents, agent);

export const useAgents = ({ apiUrl, tenant, api = agentRegistryApi, pollIntervalMs = 4000 }: UseAgentsOptions) => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [optimisticAgents, addOptimisticAgent] = useOptimistic(agents, upsertOptimisticAgent);
  const [statuses, setStatuses] = useState<Record<string, AgentStatus>>({});
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [name, setName] = useState('Lease Agent');
  const [type, setType] = useState<AgentType>('lease');
  const [description, setDescription] = useState('');
  const [loadingAgents, setLoadingAgents] = useState(true);
  const [creating, setCreating] = useState(false);
  const [acting, setActing] = useState(false);
  const [agentsError, setAgentsError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;

    void api.listTenantAgents(apiUrl, tenant).then(
      (nextAgents) => {
        if (active) {
          setAgents(nextAgents);
          setAgentsError(null);
          setLoadingAgents(false);
          setSelectedAgent((current) => nextAgents.find((agent) => agent.id === current?.id) ?? null);
          setSelectedAgentId((current) =>
            current && nextAgents.some((agent) => agent.id === current) ? current : null,
          );
        }
      },
      (error: unknown) => {
        if (active) {
          setAgents([]);
          setAgentsError(errorMessage(error, 'Failed to load agents'));
          setLoadingAgents(false);
        }
      },
    );

    return () => {
      active = false;
    };
  }, [
    api,
    apiUrl,
    tenant,
    refresh,
  ]);

  useEffect(() => {
    let active = true;

    const loadStatuses = async () => {
      const entries = await Promise.all(
        optimisticAgents.map(async (agent) => {
          try {
            return [agent.id, await api.getTenantAgentStatus(apiUrl, tenant, agent.id)] as const;
          } catch {
            return undefined;
          }
        }),
      );

      if (active) {
        setStatuses(
          Object.fromEntries(entries.filter((entry): entry is readonly [string, AgentStatus] => Boolean(entry))),
        );
      }
    };

    void loadStatuses();

    if (pollIntervalMs <= 0 || optimisticAgents.length === 0) {
      return () => {
        active = false;
      };
    }

    const timer = setInterval(() => {
      void loadStatuses();
    }, pollIntervalMs);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [
    api,
    apiUrl,
    tenant,
    optimisticAgents,
    pollIntervalMs,
  ]);

  const resetForTenant = () => {
    setAgents([]);
    setStatuses({});
    setSelectedAgentId(null);
    setSelectedAgent(null);
    setAgentsError(null);
    setCreateError(null);
    setActionError(null);
    setLoadingAgents(true);
    setRefresh((value) => value + 1);
  };

  const createAgent = useCallback(async () => {
    setCreating(true);
    setCreateError(null);

    try {
      const agent = await api.createTenantAgent(apiUrl, tenant, {
        name: name.trim(),
        type,
        ...(description.trim() ? { description: description.trim() } : {}),
      });
      startTransition(() => addOptimisticAgent(agent));
      setSelectedAgent(agent);
      setSelectedAgentId(agent.id);
      setName('Lease Agent');
      setDescription('');
      setRefresh((value) => value + 1);
    } catch (error) {
      setCreateError(errorMessage(error, 'Failed to create agent'));
    } finally {
      setCreating(false);
    }
  }, [
    api,
    apiUrl,
    tenant,
    name,
    type,
    description,
    addOptimisticAgent,
  ]);

  const selectAgent = (agent: Agent) => {
    setSelectedAgent(agent);
    setSelectedAgentId(agent.id);
    setActionError(null);
  };

  const archiveAgent = useCallback(
    async (agentId: string) => {
      setActing(true);
      setActionError(null);

      try {
        const agent = await api.archiveTenantAgent(apiUrl, tenant, agentId);
        startTransition(() => addOptimisticAgent(agent));
        setSelectedAgent(null);
        setSelectedAgentId(null);
        setRefresh((value) => value + 1);
      } catch (error) {
        setActionError(errorMessage(error, 'Failed to archive agent'));
      } finally {
        setActing(false);
      }
    },
    [
      api,
      apiUrl,
      tenant,
      addOptimisticAgent,
    ],
  );

  return {
    agents: optimisticAgents,
    statuses,
    selectedAgentId,
    selectedAgent,
    name,
    type,
    description,
    loadingAgents,
    creating,
    acting,
    agentsError,
    createError,
    actionError,
    setName,
    setType,
    setDescription,
    createAgent,
    selectAgent,
    archiveAgent,
    resetForTenant,
  };
};
