import type { OpenApiDocument } from './types.js';

const runExample = {
  tenantId: 'tenant-a',
  runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
  task: 'Prepare customer report',
  status: 'waiting_approval',
  draft:
    'Draft result for tenant "tenant-a" run "2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1" task "Prepare customer report".',
  events: [
    {
      at: '2026-06-16T00:00:00.000Z',
      message: 'Run created',
    },
  ],
  createdAt: '2026-06-16T00:00:00.000Z',
  updatedAt: '2026-06-16T00:00:01.000Z',
};

/**
 * Serve the OpenAPI document describing the tenant/run endpoints. Rendered by
 * Scalar (see {@link scalarPage}).
 */
export const openApiDocument: OpenApiDocument = async () => {
  return Promise.resolve({
    body: JSON.stringify({
      openapi: '3.0.0',
      info: {
        title: 'Multi-tenant Agent Runtime API',
        description: 'Temporal-backed tenant run API for the local PoC.',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'http://localhost:4000',
          description: 'Local API server',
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
                      runs: [runExample],
                    },
                  },
                },
              },
            },
          },
          post: {
            summary: 'Create a tenant run',
            operationId: 'createTenantRun',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CreateRunRequest',
                  },
                  example: {
                    task: 'Prepare customer report',
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'The started run',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/CreateRunResponse',
                    },
                    example: {
                      tenantId: 'tenant-a',
                      runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
                      workflowId: 'tenant-a:2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
                      status: 'running',
                    },
                  },
                },
              },
              '400': {
                description: 'Invalid request body',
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
                    example: runExample,
                  },
                },
              },
              '404': {
                description: 'Run not found for the tenant',
              },
            },
          },
        },
        '/api/tenants/{tenantId}/runs/{runId}/approve': {
          parameters: [
            { $ref: '#/components/parameters/TenantId' },
            { $ref: '#/components/parameters/RunId' },
          ],
          post: {
            summary: 'Approve a tenant run',
            operationId: 'approveTenantRun',
            responses: {
              '200': {
                description: 'The updated run state or acknowledgement',
                content: {
                  'application/json': {
                    schema: {
                      oneOf: [
                        { $ref: '#/components/schemas/Run' },
                        { $ref: '#/components/schemas/Acknowledgement' },
                      ],
                    },
                  },
                },
              },
              '404': {
                description: 'Run not found for the tenant',
              },
            },
          },
        },
        '/api/tenants/{tenantId}/runs/{runId}/reject': {
          parameters: [
            { $ref: '#/components/parameters/TenantId' },
            { $ref: '#/components/parameters/RunId' },
          ],
          post: {
            summary: 'Reject a tenant run',
            operationId: 'rejectTenantRun',
            responses: {
              '200': {
                description: 'The updated run state or acknowledgement',
                content: {
                  'application/json': {
                    schema: {
                      oneOf: [
                        { $ref: '#/components/schemas/Run' },
                        { $ref: '#/components/schemas/Acknowledgement' },
                      ],
                    },
                  },
                },
              },
              '404': {
                description: 'Run not found for the tenant',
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
              format: 'uuid',
            },
            example: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
          },
        },
        schemas: {
          Acknowledgement: {
            type: 'object',
            required: ['ok'],
            properties: {
              ok: {
                type: 'boolean',
                enum: [true],
              },
            },
          },
          AgentRunEvent: {
            type: 'object',
            required: ['at', 'message'],
            properties: {
              at: {
                type: 'string',
                format: 'date-time',
              },
              message: {
                type: 'string',
              },
            },
          },
          CreateRunRequest: {
            type: 'object',
            required: ['task'],
            properties: {
              task: {
                type: 'string',
                minLength: 1,
              },
            },
          },
          CreateRunResponse: {
            type: 'object',
            required: [
              'tenantId',
              'runId',
              'workflowId',
              'status',
            ],
            properties: {
              tenantId: {
                type: 'string',
              },
              runId: {
                type: 'string',
                format: 'uuid',
              },
              workflowId: {
                type: 'string',
              },
              status: {
                type: 'string',
                enum: ['running'],
              },
            },
          },
          Run: {
            type: 'object',
            required: [
              'tenantId',
              'runId',
              'task',
              'status',
              'events',
              'createdAt',
              'updatedAt',
            ],
            properties: {
              tenantId: {
                type: 'string',
                example: 'tenant-a',
              },
              runId: {
                type: 'string',
                format: 'uuid',
              },
              task: {
                type: 'string',
              },
              status: {
                type: 'string',
                enum: [
                  'running',
                  'waiting_approval',
                  'completed',
                  'rejected',
                  'failed',
                ],
              },
              draft: {
                type: 'string',
              },
              result: {
                type: 'string',
              },
              events: {
                type: 'array',
                items: {
                  $ref: '#/components/schemas/AgentRunEvent',
                },
              },
              createdAt: {
                type: 'string',
                format: 'date-time',
              },
              updatedAt: {
                type: 'string',
                format: 'date-time',
              },
            },
          },
          RunList: {
            type: 'object',
            required: ['tenantId', 'runs'],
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
            },
          },
        },
      },
    }),
  });
};
