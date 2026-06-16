import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, jest } from '@jest/globals';

const AppMock = jest.fn(() => null);
const elementMock = jest.fn();
let rootFactory: (() => ReactElement) | undefined;

const withReactMock = jest.fn((component: () => ReactElement) => {
  rootFactory = component;

  return function Root() {
    return component();
  };
});

jest.mock('@p/ui', () => ({
  App: AppMock,
}));

jest.mock('@vyriy/hoc', () => ({
  withReact: withReactMock,
}));

jest.mock('@vyriy/render/element', () => ({
  element: elementMock,
}));

describe('workspaces/ui/index.tsx', () => {
  afterEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    document.body.innerHTML = '';
    rootFactory = undefined;
    delete process.env.API_URL;
  });

  it('mounts the package UI into the root element', async () => {
    process.env.API_URL = 'http://api.local';
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);

    await import('./index.js');

    expect(withReactMock).toHaveBeenCalledTimes(1);
    expect(elementMock).toHaveBeenCalledWith({
      root,
      component: expect.objectContaining({
        type: expect.any(Function),
      }),
    });

    const appElement = rootFactory?.();

    expect(appElement).toEqual(
      expect.objectContaining({
        props: {
          apiUrl: 'http://api.local',
        },
        type: AppMock,
      }),
    );
  });
});
