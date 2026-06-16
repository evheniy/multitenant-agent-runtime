import { describe, expect, it } from '@jest/globals';

import { createServiceLinks } from './createServiceLinks.js';

describe('packages/ui/createServiceLinks.ts', () => {
  it('creates local service links for the configured API URL', () => {
    expect(createServiceLinks('http://api.local')).toEqual([
      { label: 'API', href: 'http://api.local' },
      { label: 'API health', href: 'http://api.local/healthcheck' },
      { label: 'Temporal UI', href: 'http://localhost:8233' },
      { label: 'pgAdmin', href: 'http://localhost:5050' },
      { label: 'Storybook / docs', href: 'http://localhost:6006' },
    ]);
  });
});
