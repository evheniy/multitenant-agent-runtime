import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import { SelectedRunPanel, type SelectedRunPanelProps } from './SelectedRunPanel.js';
import type { AgentRun } from '../types.js';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

beforeAll(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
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

const baseRun: AgentRun = {
  tenantId: 'tenant-a',
  runId: 'run-12345678',
  task: 'Prepare customer report',
  status: 'completed',
};

const renderPanel = (overrides: Partial<SelectedRunPanelProps> = {}) =>
  render(
    <SelectedRunPanel
      selectedRun={baseRun}
      loadingRun={false}
      runError={null}
      actionError={null}
      acting={false}
      onDecision={jest.fn()}
      {...overrides}
    />,
  );

describe('packages/ui/components/SelectedRunPanel.tsx', () => {
  afterEach(() => {
    act(() => {
      root?.unmount();
    });

    container?.remove();
    root = undefined;
    container = undefined;
  });

  it('renders a plain string result as text', () => {
    const view = renderPanel({ selectedRun: { ...baseRun, result: 'Final approved result' } });

    expect(view.textContent).toContain('Final approved result');
  });

  it('renders a structured result as labelled per-field blocks', () => {
    const view = renderPanel({
      selectedRun: {
        ...baseRun,
        result: {
          task: 'Prepare customer report',
          plan: 'Delegate to an isolated worker.',
          worker: { message: 'Isolated worker completed.', stepId: 'worker' },
          review: 'Looks good.',
        },
      },
    });

    const headings = [...view.querySelectorAll('h4')].map((heading) => heading.textContent);
    expect(headings).toEqual(['Plan', 'Worker output', 'Review']);
    expect(view.textContent).toContain('Delegate to an isolated worker.');
    expect(view.textContent).toContain('Isolated worker completed.');
    expect(view.textContent).toContain('Looks good.');
    // The object must be serialised, never rendered as a raw React child.
    expect(view.textContent).not.toContain('[object Object]');
  });

  it('skips empty fields in a structured result', () => {
    const view = renderPanel({
      selectedRun: { ...baseRun, result: { plan: 'Only a plan.' } },
    });

    const headings = [...view.querySelectorAll('h4')].map((heading) => heading.textContent);
    expect(headings).toEqual(['Plan']);
  });
});
