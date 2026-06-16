import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import { App } from './App.js';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

beforeAll(() => {
  (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

const pendingHealthCheck =
  (expectedApiUrl = 'http://api.local') =>
  (apiUrl: string) =>
    new Promise<void>(() => {
      expect(apiUrl).toBe(expectedApiUrl);
    });

const createDeferredHealthCheck = () => {
  let resolve: () => void;
  let reject: (error: Error) => void;
  const promise = new Promise<void>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return {
    checkHealth: jest.fn(() => promise),
    promise,
    reject: reject!,
    resolve: resolve!,
  };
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

describe('packages/ui/App.tsx', () => {
  afterEach(() => {
    act(() => {
      root?.unmount();
    });

    container?.remove();
    root = undefined;
    container = undefined;
  });

  it('renders the local service links and loading health state', () => {
    const checkHealth = jest.fn(pendingHealthCheck());

    const view = render(<App apiUrl="http://api.local" checkHealth={checkHealth} />);

    expect(view.textContent).toContain('Multi-tenant Agent Runtime PoC');
    expect(view.textContent).toContain('API status: checking...');
    expect(view.querySelector('code')?.textContent).toBe('http://api.local/healthcheck');
    expect(
      [...view.querySelectorAll('a')].map((link) => [
        link.textContent,
        link.href,
      ]),
    ).toEqual([
      ['API', 'http://api.local/'],
      ['API health', 'http://api.local/healthcheck'],
      ['Temporal UI', 'http://localhost:8233/'],
      ['pgAdmin', 'http://localhost:5050/'],
      ['Storybook / docs', 'http://localhost:6006/'],
    ]);
    expect(checkHealth).toHaveBeenCalledWith('http://api.local');
  });

  it('falls back to the local API URL when apiUrl is nullish', () => {
    const checkHealth = jest.fn(pendingHealthCheck('http://localhost:4000'));

    const view = render(<App apiUrl={null as unknown as string} checkHealth={checkHealth} />);

    expect(view.querySelector('code')?.textContent).toBe('http://localhost:4000/healthcheck');
    expect(checkHealth).toHaveBeenCalledWith('http://localhost:4000');
  });

  it('shows online when the health check resolves', async () => {
    const health = createDeferredHealthCheck();

    const view = render(<App apiUrl="http://api.local" checkHealth={health.checkHealth} />);

    await act(async () => {
      health.resolve();
      await health.promise;
    });

    expect(view.textContent).toContain('API status: online');
  });

  it('shows unavailable when the health check rejects', async () => {
    const health = createDeferredHealthCheck();

    const view = render(<App apiUrl="http://api.local" checkHealth={health.checkHealth} />);

    await act(async () => {
      health.reject(new Error('offline http://api.local'));
      await health.promise.catch(() => undefined);
    });

    expect(view.textContent).toContain('API status: unavailable');
  });

  it('uses caller-provided service links', () => {
    const checkHealth = jest.fn(pendingHealthCheck());

    const view = render(
      <App
        apiUrl="http://api.local"
        checkHealth={checkHealth}
        serviceLinks={[{ label: 'Custom', href: 'http://custom.local' }]}
      />,
    );

    expect(
      [...view.querySelectorAll('a')].map((link) => [
        link.textContent,
        link.href,
      ]),
    ).toEqual([['Custom', 'http://custom.local/']]);
  });
});
