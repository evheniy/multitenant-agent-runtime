import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it } from '@jest/globals';

import { StatusBadge } from './StatusBadge.js';
import type { AgentRunStatus } from './types.js';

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

describe('packages/ui/StatusBadge.tsx', () => {
  afterEach(() => {
    act(() => {
      root?.unmount();
    });

    container?.remove();
    root = undefined;
    container = undefined;
  });

  it('renders the status label with a color', () => {
    const view = render(<StatusBadge status="waiting_approval" />);
    const badge = view.querySelector('span');

    expect(badge?.textContent).toBe('waiting approval');
    expect(badge?.style.backgroundColor).toBeTruthy();
  });

  it('falls back to a neutral color for an unknown status', () => {
    const view = render(<StatusBadge status={'queued' as AgentRunStatus} />);
    const badge = view.querySelector('span');

    expect(badge?.textContent).toBe('queued');
    expect(badge?.style.backgroundColor).toBe('rgb(75, 85, 99)');
  });
});
