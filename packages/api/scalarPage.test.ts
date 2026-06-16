import { describe, expect, it } from '@jest/globals';

import { scalarPage } from './scalarPage.js';

describe('packages/api/scalarPage.ts', () => {
  it('renders the Scalar HTML page pointing at the OpenAPI document', async () => {
    const result = await scalarPage();

    expect(result.headers).toEqual({ 'content-type': 'text/html; charset=utf-8' });
    expect(result.body).toContain("Scalar.createApiReference('#app', { url: '/openapi.json' })");
  });
});
