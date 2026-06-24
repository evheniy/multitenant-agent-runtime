import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import { App } from './App.js';
import type { Agent, AgentRegistryApi, AgentRun, CockpitApi } from './types.js';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

beforeAll(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

const waitingRun: AgentRun = {
  tenantId: 'tenant-a',
  runId: 'run-12345678',
  task: 'Prepare customer report',
  status: 'waiting_approval',
  draft: 'Draft result for tenant-a',
  events: [{ at: '2026-06-16T10:32:14.000Z', message: 'Run created' }],
};

const completedRun: AgentRun = {
  ...waitingRun,
  status: 'completed',
  result: 'Final approved result',
};

const rejectedRun: AgentRun = {
  ...waitingRun,
  status: 'rejected',
  events: [],
};

const createApi = (overrides: Partial<CockpitApi> = {}): CockpitApi => ({
  listTenantRuns: jest.fn(() => Promise.resolve([] as AgentRun[])),
  createTenantRun: jest.fn(() =>
    Promise.resolve({
      tenantId: 'tenant-a',
      runId: 'run-12345678',
      workflowId: 'wf-1',
      status: 'running' as const,
    }),
  ),
  getTenantRun: jest.fn(() => Promise.resolve(waitingRun)),
  approveTenantRun: jest.fn(() => Promise.resolve(completedRun)),
  rejectTenantRun: jest.fn(() => Promise.resolve(rejectedRun)),
  ...overrides,
});

const defaultAgent: Agent = {
  id: 'agent-12345678',
  tenantId: 'tenant-a',
  name: 'Lease Agent',
  type: 'lease',
  lifecycleState: 'active',
  createdAt: '2026-06-24T10:00:00.000Z',
  updatedAt: '2026-06-24T10:00:00.000Z',
};

const createAgentApi = (overrides: Partial<AgentRegistryApi> = {}): AgentRegistryApi => ({
  listTenantAgents: jest.fn(() => Promise.resolve([] as Agent[])),
  createTenantAgent: jest.fn<AgentRegistryApi['createTenantAgent']>(() => Promise.resolve(defaultAgent)),
  getTenantAgent: jest.fn<AgentRegistryApi['getTenantAgent']>(() => Promise.resolve(defaultAgent)),
  updateTenantAgent: jest.fn<AgentRegistryApi['updateTenantAgent']>(() => Promise.resolve(defaultAgent)),
  archiveTenantAgent: jest.fn<AgentRegistryApi['archiveTenantAgent']>(() =>
    Promise.resolve({
      ...defaultAgent,
      lifecycleState: 'archived' as const,
      updatedAt: '2026-06-24T10:01:00.000Z',
    }),
  ),
  getTenantAgentStatus: jest.fn<AgentRegistryApi['getTenantAgentStatus']>(() =>
    Promise.resolve({
      tenantId: 'tenant-a',
      agentId: 'agent-12345678',
      computedStatus: 'unknown',
      updatedAt: '2026-06-24T10:00:00.000Z',
    }),
  ),
  ...overrides,
});

const resolved = () => Promise.resolve();
const rejected = () => Promise.reject(new Error('checkHealth failed'));

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
};

const render = (element: ReactNode) => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  act(() => {
    root?.render(element);
  });

  return container;
};

const flush = async () => {
  await act(async () => {
    await Promise.resolve();
  });
};

const setNativeValue = (element: HTMLInputElement, value: string) => {
  const prototype = Object.getPrototypeOf(element) as object;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
  descriptor?.set?.call(element, value);
};

const click = (element: Element) => {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};

const changeInput = (element: HTMLInputElement, value: string) => {
  act(() => {
    setNativeValue(element, value);
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

const renderApp = async (props: Partial<Parameters<typeof App>[0]> = {}) => {
  const api = props.api ?? createApi();
  const agentApi = props.agentApi ?? createAgentApi();
  const view = render(
    <App
      apiUrl="http://api.local"
      checkHealth={resolved}
      api={api}
      agentApi={agentApi}
      pollIntervalMs={0}
      agentPollIntervalMs={0}
      {...props}
    />,
  );
  await flush();

  return { view, api, agentApi };
};

const startButton = (view: HTMLElement) =>
  [...view.querySelectorAll('button')].find((button) => button.textContent?.startsWith('Start')) as HTMLButtonElement;

const runRow = (view: HTMLElement, runId: string) =>
  [...view.querySelectorAll('button')].find((button) =>
    button.querySelector('code')?.textContent?.startsWith(runId.slice(0, 8)),
  ) as HTMLButtonElement;

const actionButton = (view: HTMLElement, label: string) =>
  [...view.querySelectorAll('button')].find((button) => button.textContent === label) as HTMLButtonElement;

const tenantTab = (view: HTMLElement, tenant: string) =>
  [...view.querySelectorAll('[role="tab"]')].find((button) => button.textContent === tenant) as HTMLButtonElement;

const sectionButton = (view: HTMLElement, label: string) =>
  [...view.querySelectorAll('button')].find((button) => button.textContent === label) as HTMLButtonElement;

const inputByLabel = (view: HTMLElement, label: string) =>
  [...view.querySelectorAll('input')].find((input) => input.getAttribute('aria-label') === label) as HTMLInputElement;

describe('packages/ui/App.tsx', () => {
  afterEach(() => {
    act(() => {
      root?.unmount();
    });

    container?.remove();
    root = undefined;
    container = undefined;
    jest.useRealTimers();
  });

  it('renders the header, tenant tabs, empty runs, and default service links', async () => {
    const { view } = await renderApp();

    expect(view.textContent).toContain('Multi-tenant Agent Runtime PoC');
    expect(view.querySelector('code')?.textContent).toBe('http://api.local/healthcheck');
    expect([...view.querySelectorAll('[role="tab"]')].map((option) => option.textContent)).toEqual([
      'tenant-a',
      'tenant-b',
      'tenant-c',
    ]);
    expect(view.textContent).toContain('No runs for this tenant yet.');
    expect(view.textContent).toContain('Select a run to see its details.');
    expect(sectionButton(view, 'Runs / Cockpit')).toBeTruthy();
    expect(sectionButton(view, 'Agents')).toBeTruthy();
    expect([...view.querySelectorAll('a')].map((link) => link.textContent)).toContain('Temporal UI');
  });

  it('creates and archives a control-plane agent without replacing the cockpit', async () => {
    const agent = {
      id: 'agent-12345678',
      tenantId: 'tenant-a',
      name: 'Lease Agent E2E',
      type: 'lease' as const,
      description: 'Created by test',
      lifecycleState: 'active' as const,
      createdAt: '2026-06-24T10:00:00.000Z',
      updatedAt: '2026-06-24T10:00:00.000Z',
    };
    const agentApi = createAgentApi({
      listTenantAgents: jest
        .fn<AgentRegistryApi['listTenantAgents']>()
        .mockResolvedValueOnce([])
        .mockResolvedValue([agent]),
      createTenantAgent: jest.fn(() => Promise.resolve(agent)),
      getTenantAgentStatus: jest.fn<AgentRegistryApi['getTenantAgentStatus']>(() =>
        Promise.resolve({
          tenantId: 'tenant-a',
          agentId: 'agent-12345678',
          computedStatus: 'unknown',
          updatedAt: '2026-06-24T10:00:00.000Z',
        }),
      ),
    });
    const { view } = await renderApp({ agentApi });

    click(sectionButton(view, 'Agents'));
    await flush();
    expect(view.textContent).toContain('Agent Registry for tenant-a');
    click(sectionButton(view, 'Runs / Cockpit'));
    await flush();
    click(sectionButton(view, 'Agents'));
    await flush();

    changeInput(inputByLabel(view, 'Agent description'), 'Created from App test');
    click(actionButton(view, 'Create agent'));
    await flush();
    await flush();

    expect(agentApi.createTenantAgent).toHaveBeenCalledWith('http://api.local', 'tenant-a', {
      name: 'Lease Agent',
      type: 'lease',
      description: 'Created from App test',
    });
    expect(view.textContent).toContain('Lease Agent E2E');
    expect(view.textContent).toContain('unknown');

    click(actionButton(view, 'Archive agent'));
    await flush();
    expect(agentApi.archiveTenantAgent).toHaveBeenCalledWith('http://api.local', 'tenant-a', 'agent-12345678');
  });

  it('shows agent list and create errors', async () => {
    const agentApi = createAgentApi({
      listTenantAgents: jest.fn(() => Promise.reject(new Error('agents list down'))),
      createTenantAgent: jest.fn(() => Promise.reject(new Error('agent create down'))),
    });
    const { view } = await renderApp({ agentApi });

    click(sectionButton(view, 'Agents'));
    await flush();

    expect(view.textContent).toContain('agents list down');

    click(actionButton(view, 'Create agent'));
    await flush();

    expect(view.textContent).toContain('agent create down');
  });

  it('shows an archive error and tolerates status fetch failures', async () => {
    const agent = { ...defaultAgent, description: 'Status failure test' };
    const agentApi = createAgentApi({
      listTenantAgents: jest.fn(() => Promise.resolve([agent])),
      getTenantAgentStatus: jest.fn(() => Promise.reject(new Error('status down'))),
      archiveTenantAgent: jest.fn(() => Promise.reject(new Error('archive down'))),
    });
    const { view } = await renderApp({ agentApi });

    click(sectionButton(view, 'Agents'));
    await flush();
    click(
      [...view.querySelectorAll('button')].find((button) => button.textContent?.includes('Lease Agent')) as Element,
    );
    await flush();
    click(actionButton(view, 'Archive agent'));
    await flush();

    expect(view.textContent).toContain('archive down');
    expect(view.textContent).toContain('unknown');
  });

  it('polls agent status while agents are visible', async () => {
    jest.useFakeTimers();
    const agentApi = createAgentApi({
      listTenantAgents: jest.fn(() => Promise.resolve([defaultAgent])),
      getTenantAgentStatus: jest.fn<AgentRegistryApi['getTenantAgentStatus']>(() =>
        Promise.resolve({
          tenantId: 'tenant-a',
          agentId: defaultAgent.id,
          computedStatus: 'idle',
          updatedAt: '2026-06-24T10:00:00.000Z',
        }),
      ),
    });
    const { view } = await renderApp({ agentApi, agentPollIntervalMs: 1000 });

    click(sectionButton(view, 'Agents'));
    await flush();

    await act(async () => {
      jest.advanceTimersByTime(1000);
      await Promise.resolve();
    });

    expect(agentApi.getTenantAgentStatus).toHaveBeenCalledTimes(2);
    expect(view.textContent).toContain('idle');
  });

  it('updates an existing optimistic agent when a create response reuses the id', async () => {
    const updatedAgent = {
      ...defaultAgent,
      name: 'Updated Lease Agent',
    };
    const otherAgent = {
      ...defaultAgent,
      id: 'agent-87654321',
      name: 'Other Agent',
    };
    const agentApi = createAgentApi({
      listTenantAgents: jest
        .fn<AgentRegistryApi['listTenantAgents']>()
        .mockResolvedValueOnce([defaultAgent, otherAgent])
        .mockResolvedValue([updatedAgent, otherAgent]),
      createTenantAgent: jest.fn(() => Promise.resolve(updatedAgent)),
    });
    const { view } = await renderApp({ agentApi });

    click(sectionButton(view, 'Agents'));
    await flush();
    click(actionButton(view, 'Create agent'));
    await flush();
    await flush();

    expect(view.textContent).toContain('Updated Lease Agent');
    expect(view.textContent).toContain('Other Agent');
  });

  it('shows online when the health check resolves', async () => {
    const { view } = await renderApp({ checkHealth: resolved });

    expect(view.textContent).toContain('API status: online');
  });

  it('shows unavailable when the health check rejects', async () => {
    const { view } = await renderApp({ checkHealth: rejected });

    expect(view.textContent).toContain('API status: unavailable');
  });

  it('falls back to the local API URL when apiUrl is nullish', async () => {
    const checkHealth = jest.fn<(apiUrl: string) => Promise<void>>().mockResolvedValue(undefined);
    const { view } = await renderApp({ apiUrl: null as unknown as string, checkHealth });

    expect(view.querySelector('code')?.textContent).toBe('http://localhost:4000/healthcheck');
    expect(checkHealth).toHaveBeenCalledWith('http://localhost:4000');
  });

  it('uses caller-provided service links', async () => {
    const { view } = await renderApp({ serviceLinks: [{ label: 'Custom', href: 'http://custom.local' }] });

    expect([...view.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['Custom']);
  });

  it('shows a runs error when listing fails', async () => {
    const api = createApi({ listTenantRuns: jest.fn(() => Promise.reject(new Error('list down'))) });
    const { view } = await renderApp({ api });

    expect(view.textContent).toContain('list down');
    expect(view.textContent).not.toContain('No runs for this tenant yet.');
  });

  it('lists runs and selects one to show its details, draft, and events', async () => {
    const api = createApi({ listTenantRuns: jest.fn(() => Promise.resolve([waitingRun])) });
    const { view } = await renderApp({ api });

    expect(view.textContent).toContain('Prepare customer report');

    click(runRow(view, 'run-1234'));
    await flush();

    expect(view.textContent).toContain('Draft result for tenant-a');
    expect(view.textContent).toContain('Run created');
    expect(view.textContent).toMatch(/\d{2}:\d{2}:\d{2} - Run created/);
    expect(actionButton(view, 'Approve')).toBeTruthy();
    expect(actionButton(view, 'Reject')).toBeTruthy();
  });

  it('selects a run without a draft from a multi-run list', async () => {
    const otherRun: AgentRun = {
      tenantId: 'tenant-a',
      runId: 'run-87654321',
      task: 'Another task',
      status: 'running',
      events: [],
    };
    const api = createApi({
      listTenantRuns: jest.fn(() => Promise.resolve([waitingRun, otherRun])),
      getTenantRun: jest.fn(() => Promise.resolve(otherRun)),
    });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-8765'));
    await flush();

    expect(view.textContent).toContain('Another task');
    expect(view.textContent).not.toContain('Draft');
    expect(view.textContent).toContain('No events yet.');
  });

  it('creates a run, refreshes the list, and selects the new run', async () => {
    const listTenantRuns = jest
      .fn<CockpitApi['listTenantRuns']>()
      .mockResolvedValueOnce([])
      .mockResolvedValue([waitingRun]);
    const api = createApi({ listTenantRuns });
    const { view } = await renderApp({ api });

    click(startButton(view));
    await flush();
    await flush();

    expect(api.createTenantRun).toHaveBeenCalledWith('http://api.local', 'tenant-a', 'Prepare customer report');
    expect(view.textContent).toContain('Draft result for tenant-a');
  });

  it('shows a create error when the run cannot be created', async () => {
    const api = createApi({ createTenantRun: jest.fn(() => Promise.reject(new Error('create boom'))) });
    const { view } = await renderApp({ api });

    click(startButton(view));
    await flush();

    expect(view.textContent).toContain('create boom');
  });

  it('disables the start button while a run is being created', async () => {
    const create = deferred<{ tenantId: string; runId: string; workflowId: string; status: 'running' }>();
    const api = createApi({ createTenantRun: jest.fn(() => create.promise) });
    const { view } = await renderApp({ api });

    click(startButton(view));
    await flush();

    expect(startButton(view).disabled).toBe(true);
    expect(startButton(view).textContent).toBe('Starting…');
    expect(view.textContent).toContain('Creating run');

    await act(async () => {
      create.resolve({
        tenantId: 'tenant-a',
        runId: 'run-12345678',
        workflowId: 'wf',
        status: 'running',
      });
      await create.promise;
    });
  });

  it('disables the start button when the task is empty', async () => {
    const { view } = await renderApp();

    changeInput(view.querySelector('#task-input') as HTMLInputElement, '   ');

    expect(startButton(view).disabled).toBe(true);
  });

  it('approves a waiting run and shows the result', async () => {
    const api = createApi({ listTenantRuns: jest.fn(() => Promise.resolve([waitingRun])) });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-1234'));
    await flush();

    click(actionButton(view, 'Approve'));
    await flush();

    expect(api.approveTenantRun).toHaveBeenCalledWith('http://api.local', 'tenant-a', 'run-12345678');
    expect(view.textContent).toContain('Final approved result');
    expect(actionButton(view, 'Approve')).toBeUndefined();
  });

  it('rejects a waiting run and clears the actions', async () => {
    const api = createApi({ listTenantRuns: jest.fn(() => Promise.resolve([waitingRun])) });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-1234'));
    await flush();

    click(actionButton(view, 'Reject'));
    await flush();

    expect(api.rejectTenantRun).toHaveBeenCalled();
    expect(view.textContent).toContain('No events yet.');
    expect(actionButton(view, 'Reject')).toBeUndefined();
  });

  it('shows an action error and disables actions while approving', async () => {
    const approve = deferred<AgentRun>();
    const api = createApi({
      listTenantRuns: jest.fn(() => Promise.resolve([waitingRun])),
      approveTenantRun: jest.fn(() => approve.promise),
    });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-1234'));
    await flush();
    click(actionButton(view, 'Approve'));
    await flush();

    expect(actionButton(view, 'Approve').disabled).toBe(true);

    await act(async () => {
      approve.resolve(completedRun);
      await approve.promise;
    });
  });

  it('shows an action error when approving fails', async () => {
    const api = createApi({
      listTenantRuns: jest.fn(() => Promise.resolve([waitingRun])),
      approveTenantRun: jest.fn(() => Promise.reject(new Error('approve boom'))),
    });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-1234'));
    await flush();
    click(actionButton(view, 'Approve'));
    await flush();

    expect(view.textContent).toContain('approve boom');
  });

  it('shows a run load error when fetching the selected run fails', async () => {
    const api = createApi({
      listTenantRuns: jest.fn(() => Promise.resolve([waitingRun])),
      getTenantRun: jest.fn(() => Promise.reject(new Error('run gone'))),
    });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-1234'));
    await flush();

    expect(view.textContent).toContain('run gone');
  });

  it('shows a loading state while the selected run is being fetched', async () => {
    const get = deferred<AgentRun>();
    const api = createApi({
      listTenantRuns: jest.fn(() => Promise.resolve([waitingRun])),
      getTenantRun: jest.fn(() => get.promise),
    });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-1234'));
    await flush();

    expect(view.textContent).toContain('Loading run');

    await act(async () => {
      get.resolve(waitingRun);
      await get.promise;
    });
  });

  it('clears the selection and loads runs when the tenant changes', async () => {
    const listTenantRuns = jest
      .fn<CockpitApi['listTenantRuns']>()
      .mockResolvedValueOnce([waitingRun])
      .mockResolvedValue([]);
    const api = createApi({ listTenantRuns });
    const { view } = await renderApp({ api });

    click(runRow(view, 'run-1234'));
    await flush();
    expect(view.textContent).toContain('Draft result for tenant-a');

    click(tenantTab(view, 'tenant-b'));
    await flush();

    expect(api.listTenantRuns).toHaveBeenLastCalledWith('http://api.local', 'tenant-b');
    expect(view.textContent).toContain('No runs for this tenant yet.');
    expect(view.textContent).toContain('Select a run to see its details.');
  });

  it('polls a non-terminal run until it reaches a terminal status', async () => {
    jest.useFakeTimers();
    const getTenantRun = jest
      .fn<CockpitApi['getTenantRun']>()
      .mockResolvedValueOnce({ ...waitingRun, status: 'running' as const })
      .mockResolvedValue(completedRun);
    const api = createApi({
      listTenantRuns: jest.fn(() => Promise.resolve([{ ...waitingRun, status: 'running' as const }])),
      getTenantRun,
    });

    const view = render(<App apiUrl="http://api.local" checkHealth={resolved} api={api} pollIntervalMs={20} />);
    await act(async () => {
      await Promise.resolve();
    });

    click(runRow(view, 'run-1234'));
    await act(async () => {
      await Promise.resolve();
    });

    expect(getTenantRun).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(20);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(getTenantRun.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(view.textContent).toContain('Final approved result');

    const callsAfterTerminal = getTenantRun.mock.calls.length;
    await act(async () => {
      jest.advanceTimersByTime(40);
      await Promise.resolve();
    });

    expect(getTenantRun.mock.calls.length).toBe(callsAfterTerminal);
  });
});
