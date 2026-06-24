import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import { AgentsPanel, type AgentsPanelProps } from './AgentsPanel.js';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

beforeAll(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

const agent = {
  id: 'agent-a',
  tenantId: 'tenant-a',
  name: 'Lease Agent',
  type: 'lease' as const,
  description: 'Demo agent',
  lifecycleState: 'active' as const,
  createdAt: '2026-06-24T10:00:00.000Z',
  updatedAt: '2026-06-24T10:00:00.000Z',
};

const defaultProps = (overrides: Partial<AgentsPanelProps> = {}): AgentsPanelProps => ({
  tenant: 'tenant-a',
  agents: [],
  statuses: {},
  selectedAgent: null,
  selectedAgentId: null,
  name: 'Lease Agent',
  type: 'lease',
  description: '',
  loadingAgents: false,
  creating: false,
  acting: false,
  agentsError: null,
  createError: null,
  actionError: null,
  onNameChange: jest.fn(),
  onTypeChange: jest.fn(),
  onDescriptionChange: jest.fn(),
  onCreate: jest.fn(),
  onSelectAgent: jest.fn(),
  onArchiveAgent: jest.fn(),
  ...overrides,
});

const render = (element: ReactNode) => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  act(() => {
    root?.render(element);
  });

  return container;
};

const click = (element: Element) => {
  act(() => {
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
};

const input = (view: HTMLElement, label: string) =>
  [...view.querySelectorAll('input, select')].find((element) => element.getAttribute('aria-label') === label) as
    | HTMLInputElement
    | HTMLSelectElement;

const setNativeValue = (element: HTMLInputElement | HTMLSelectElement, value: string) => {
  const prototype = Object.getPrototypeOf(element) as object;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
  descriptor?.set?.call(element, value);
};

const change = (element: HTMLInputElement | HTMLSelectElement, value: string) => {
  act(() => {
    setNativeValue(element, value);
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
};

const button = (view: HTMLElement, label: string) =>
  [...view.querySelectorAll('button')].find((item) => item.textContent === label) as HTMLButtonElement;

describe('packages/ui/components/AgentsPanel.tsx', () => {
  afterEach(() => {
    act(() => {
      root?.unmount();
    });

    container?.remove();
    root = undefined;
    container = undefined;
  });

  it('renders loading, empty, errors, and form callbacks', () => {
    const props = defaultProps({
      loadingAgents: true,
      creating: true,
      createError: 'create failed',
      agentsError: 'list failed',
    });
    const view = render(<AgentsPanel {...props} />);

    expect(view.textContent).toContain('Agent Registry for tenant-a');
    expect(view.textContent).toContain('Loading agents');
    expect(view.textContent).toContain('Creating agent...');
    expect(view.textContent).toContain('create failed');
    expect(view.textContent).toContain('list failed');
    expect(view.textContent).toContain('Select an agent to see its details.');

    change(input(view, 'Agent name'), 'Updated');
    change(input(view, 'Agent type'), 'generic');
    change(input(view, 'Agent description'), 'Description');

    expect(props.onNameChange).toHaveBeenCalledWith('Updated');
    expect(props.onTypeChange).toHaveBeenCalledWith('generic');
    expect(props.onDescriptionChange).toHaveBeenCalledWith('Description');
    expect(props.onCreate).not.toHaveBeenCalled();
  });

  it('calls create when the create button is enabled', () => {
    const props = defaultProps();
    const view = render(<AgentsPanel {...props} />);

    click(button(view, 'Create agent'));

    expect(props.onCreate).toHaveBeenCalledTimes(1);
  });

  it('renders agent rows, status fallback, details, and archive callback', () => {
    const props = defaultProps({
      agents: [
        agent,
        {
          ...agent,
          id: 'agent-b',
          name: 'Generic Agent',
          type: 'generic',
          description: undefined,
        },
      ],
      selectedAgent: agent,
      selectedAgentId: agent.id,
      statuses: {
        [agent.id]: {
          tenantId: 'tenant-a',
          agentId: agent.id,
          reportedStatus: 'running',
          computedStatus: 'running',
          message: 'ready',
          lastHeartbeatAt: '2026-06-24T10:01:00.000Z',
          updatedAt: '2026-06-24T10:01:00.000Z',
        },
      },
      actionError: 'archive failed',
    });
    const view = render(<AgentsPanel {...props} />);

    expect(view.textContent).toContain('Lease Agent');
    expect(view.textContent).toContain('Generic Agent');
    expect(view.textContent).toContain('running');
    expect(view.textContent).toContain('unknown');
    expect(view.textContent).toContain('Demo agent');
    expect(view.textContent).toContain('archive failed');

    click([...view.querySelectorAll('button')].find((item) => item.textContent?.includes('Generic Agent')) as Element);
    click(button(view, 'Archive agent'));

    expect(props.onSelectAgent).toHaveBeenCalledWith(expect.objectContaining({ id: 'agent-b' }));
    expect(props.onArchiveAgent).toHaveBeenCalledWith('agent-a');
  });

  it('shows empty and no-description details when appropriate', () => {
    const view = render(
      <AgentsPanel
        {...defaultProps({
          selectedAgent: { ...agent, description: undefined },
          selectedAgentId: agent.id,
        })}
      />,
    );

    expect(view.textContent).toContain('No active agents for this tenant yet.');
    expect(view.textContent).toContain('No description.');
    expect(view.textContent).toContain('Last heartbeat: never');
  });
});
