import { describe, expect, it, jest } from '@jest/globals';
import type { APIGatewayProxyEvent } from '@vyriy/router';

const apiMock = jest.fn((handler) => ({
  handler,
}));
const serverMock = jest.fn();

jest.mock('@vyriy/handler', () => ({
  api: apiMock,
}));

jest.mock('@vyriy/server', () => ({
  server: serverMock,
}));

describe('workspaces/api/index.ts', () => {
  const getEvent = (path: string): APIGatewayProxyEvent =>
    ({
      body: null,
      headers: {},
      httpMethod: 'GET',
      path,
      pathParameters: null,
      queryStringParameters: null,
    }) as APIGatewayProxyEvent;

  it('starts the server with the API router handler', async () => {
    await import('./index.js');

    expect(apiMock).toHaveBeenCalledTimes(1);
    expect(serverMock).toHaveBeenCalledTimes(1);
    expect(serverMock).toHaveBeenCalledWith(apiMock.mock.results[0]?.value);

    const handler = apiMock.mock.calls[0]?.[0] as (event: APIGatewayProxyEvent) => Promise<{
      body: string;
      headers?: Record<string, string>;
      statusCode: number;
    }>;

    const openApiResponse = await handler(getEvent('/openapi.json'));

    expect(openApiResponse).toEqual({
      body: expect.any(String),
      statusCode: 200,
    });

    const openApiDocument = JSON.parse(openApiResponse.body) as {
      paths: Record<string, unknown>;
      components: { parameters: Record<string, unknown>; schemas: Record<string, unknown> };
    };

    expect(Object.keys(openApiDocument.paths)).toEqual([
      '/api/tenants/{tenantId}/runs',
      '/api/tenants/{tenantId}/runs/{runId}',
    ]);
    expect(Object.keys(openApiDocument.components.schemas)).toEqual(['Run', 'RunList']);
    expect(Object.keys(openApiDocument.components.parameters)).toEqual(['TenantId', 'RunId']);

    const docsResponse = await handler(getEvent('/'));

    expect(docsResponse).toEqual({
      body: expect.stringContaining("Scalar.createApiReference('#app', { url: '/openapi.json' })"),
      headers: {
        'content-type': 'text/html; charset=utf-8',
      },
      statusCode: 200,
    });

    // `/healthcheck` is handled by the real `api()` wrapper (mocked here), so the
    // router alone treats it as Not Found.
    await expect(handler(getEvent('/healthcheck'))).resolves.toEqual({
      body: JSON.stringify({
        message: 'Not Found',
      }),
      statusCode: 404,
    });

    const postEvent = (path: string): APIGatewayProxyEvent => ({
      ...getEvent(path),
      httpMethod: 'POST',
    });

    await expect(handler(getEvent('/api/tenants/tenant-a/runs'))).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', runs: [], mode: 'stub' }),
      statusCode: 200,
    });

    await expect(handler(postEvent('/api/tenants/tenant-a/runs'))).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'stub-run-id',
        status: 'created',
        mode: 'stub',
      }),
      statusCode: 200,
    });

    await expect(handler(getEvent('/api/tenants/tenant-a/runs/stub-run-id'))).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'stub-run-id',
        status: 'created',
        mode: 'stub',
      }),
      statusCode: 200,
    });
  });
});
