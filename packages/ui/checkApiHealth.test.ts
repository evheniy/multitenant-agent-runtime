import { describe, expect, it, jest } from '@jest/globals';

import { checkApiHealth, type HealthRequest } from './checkApiHealth.js';

describe('packages/ui/checkApiHealth.ts', () => {
  it('requests the API healthcheck endpoint', async () => {
    const request = jest.fn<HealthRequest>().mockResolvedValue({});

    await checkApiHealth('http://api.local', request);

    expect(request).toHaveBeenCalledWith('http://api.local/healthcheck');
  });
});
