import { server } from '@vyriy/server';
import { api } from '@vyriy/handler';
import { createRouter } from '@vyriy/router';
import { html, minify } from '@vyriy/html';

const router = createRouter();

router.get('/api/test', async () => {
  return Promise.resolve({
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({ test: 'ok' }),
  });
});

router.get('/openapi.json', async () => {
  return Promise.resolve({
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      openapi: '3.0.0',
      info: {
        title: 'REST API',
        description: 'A minimal example of an OpenAPI definition in JSON format.',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: 'Local server',
        },
      ],
      paths: {
        '/api/test': {
          get: {
            summary: 'Test endpoint',
            operationId: 'getTest',
            responses: {
              '200': {
                description: 'A successful test response',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/TestResponse',
                    },
                    example: {
                      test: 'ok',
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        schemas: {
          TestResponse: {
            type: 'object',
            required: ['test'],
            properties: {
              test: {
                type: 'string',
                example: 'ok',
              },
            },
          },
        },
      },
    }),
  });
});

router.get('/', async () => {
  return Promise.resolve({
    headers: {
      'content-type': 'text/html; charset=utf-8',
    },
    body: minify(
      html({
        title: '<title>REST API</title>',
        meta: '<meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />',
        body: [
          '<div id="app"></div>',
          '<script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>',
          "<script>Scalar.createApiReference('#app', { url: '/openapi.json' })</script>",
        ].join(''),
      }),
    ),
  });
});

server(api(router.handle()));
