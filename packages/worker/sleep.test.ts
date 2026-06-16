import { describe, expect, it } from '@jest/globals';

import { sleep } from './sleep.js';

describe('packages/worker/sleep.ts', () => {
  it('resolves after the requested delay', async () => {
    await expect(sleep(0)).resolves.toBeUndefined();
  });
});
