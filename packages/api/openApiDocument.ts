import type { OpenApiDocument } from './types.js';

/**
 * Serve the OpenAPI document describing the tenant/run endpoints. Rendered by
 * Scalar (see {@link scalarPage}).
 */
export const openApiDocument: OpenApiDocument = async () => {
  return Promise.resolve({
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
        '/api/tenants/{tenantId}/runs': {
          parameters: [{ $ref: '#/components/parameters/TenantId' }],
          get: {
            summary: 'List tenant runs',
            operationId: 'listTenantRuns',
            responses: {
              '200': {
                description: 'A list of runs for the tenant',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/RunList',
                    },
                    example: {
                      tenantId: 'tenant-a',
                      runs: [],
                      mode: 'stub',
                    },
                  },
                },
              },
            },
          },
          post: {
            summary: 'Create a tenant run',
            operationId: 'createTenantRun',
            responses: {
              '200': {
                description: 'The created run',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/Run',
                    },
                    example: {
                      tenantId: 'tenant-a',
                      runId: 'stub-run-id',
                      status: 'created',
                      mode: 'stub',
                    },
                  },
                },
              },
            },
          },
        },
        '/api/tenants/{tenantId}/runs/{runId}': {
          parameters: [
            { $ref: '#/components/parameters/TenantId' },
            { $ref: '#/components/parameters/RunId' },
          ],
          get: {
            summary: 'Get a tenant run',
            operationId: 'getTenantRun',
            responses: {
              '200': {
                description: 'The requested run',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/Run',
                    },
                    example: {
                      tenantId: 'tenant-a',
                      runId: 'stub-run-id',
                      status: 'created',
                      mode: 'stub',
                    },
                  },
                },
              },
            },
          },
        },
      },
      components: {
        parameters: {
          TenantId: {
            name: 'tenantId',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
            example: 'tenant-a',
          },
          RunId: {
            name: 'runId',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
            example: 'stub-run-id',
          },
        },
        schemas: {
          Run: {
            type: 'object',
            required: [
              'tenantId',
              'runId',
              'status',
              'mode',
            ],
            properties: {
              tenantId: {
                type: 'string',
                example: 'tenant-a',
              },
              runId: {
                type: 'string',
                example: 'stub-run-id',
              },
              status: {
                type: 'string',
                example: 'created',
              },
              mode: {
                type: 'string',
                example: 'stub',
              },
            },
          },
          RunList: {
            type: 'object',
            required: ['tenantId', 'runs', 'mode'],
            properties: {
              tenantId: {
                type: 'string',
                example: 'tenant-a',
              },
              runs: {
                type: 'array',
                items: {
                  $ref: '#/components/schemas/Run',
                },
              },
              mode: {
                type: 'string',
                example: 'stub',
              },
            },
          },
        },
      },
    }),
  });
};
