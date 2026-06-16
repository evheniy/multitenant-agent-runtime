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

    await expect(handler(getEvent('/api/test'))).resolves.toEqual({
      body: JSON.stringify({
        test: 'ok',
      }),
      headers: {
        'content-type': 'application/json',
      },
      statusCode: 200,
    });

    const openApiResponse = await handler(getEvent('/openapi.json'));

    expect(openApiResponse).toEqual({
      body: expect.any(String),
      headers: {
        'content-type': 'application/json',
      },
      statusCode: 200,
    });
    expect(JSON.parse(openApiResponse.body)).toEqual({
      components: {
        schemas: {
          TestResponse: {
            properties: {
              test: {
                example: 'ok',
                type: 'string',
              },
            },
            required: ['test'],
            type: 'object',
          },
        },
      },
      info: {
        description: 'A minimal example of an OpenAPI definition in JSON format.',
        title: 'REST API',
        version: '1.0.0',
      },
      openapi: '3.0.0',
      paths: {
        '/api/test': {
          get: {
            operationId: 'getTest',
            responses: {
              '200': {
                content: {
                  'application/json': {
                    example: {
                      test: 'ok',
                    },
                    schema: {
                      $ref: '#/components/schemas/TestResponse',
                    },
                  },
                },
                description: 'A successful test response',
              },
            },
            summary: 'Test endpoint',
          },
        },
      },
      servers: [
        {
          description: 'Local server',
          url: 'http://localhost:3000',
        },
      ],
    });

    const docsResponse = await handler(getEvent('/'));

    expect(docsResponse).toEqual({
      body: expect.stringContaining("Scalar.createApiReference('#app', { url: '/openapi.json' })"),
      headers: {
        'content-type': 'text/html; charset=utf-8',
      },
      statusCode: 200,
    });

    await expect(handler(getEvent('/healthcheck'))).resolves.toEqual({
      body: JSON.stringify({
        message: 'Not Found',
      }),
      statusCode: 404,
    });
  });
});
