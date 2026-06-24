import type { OpenApiDocument } from './types.js';

const runExample = {
  tenantId: 'tenant-a',
  runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
  task: 'Prepare customer report',
  workflowId: 'tenant-a:2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
  status: 'waiting_approval',
  currentStep: 'reviewer',
  draft:
    'Draft result for tenant "tenant-a" run "2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1" task "Prepare customer report".',
  events: [
    {
      at: '2026-06-16T00:00:00.000Z',
      message: 'Run created',
    },
  ],
  traces: [
    {
      traceId: 'trace-2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
      observationId: 'worker-success',
      runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
      workflowId: 'tenant-a:2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
      stepId: 'worker',
      name: 'worker.execute',
      type: 'generation',
      status: 'success',
      startedAt: '2026-06-16T00:00:00.000Z',
      endedAt: '2026-06-16T00:00:01.000Z',
    },
  ],
  createdAt: '2026-06-16T00:00:00.000Z',
  updatedAt: '2026-06-16T00:00:01.000Z',
};

const agentExample = {
  id: 'agent-2f8f5a60',
  tenantId: 'tenant-a',
  name: 'Lease Agent',
  type: 'lease',
  description: 'Demo control-plane agent',
  lifecycleState: 'active',
  createdAt: '2026-06-24T10:00:00.000Z',
  updatedAt: '2026-06-24T10:00:00.000Z',
};

const agentStatusExample = {
  tenantId: 'tenant-a',
  agentId: 'agent-2f8f5a60',
  reportedStatus: 'running',
  computedStatus: 'running',
  message: 'Heartbeat received',
  lastHeartbeatAt: '2026-06-24T10:00:00.000Z',
  updatedAt: '2026-06-24T10:00:00.000Z',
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
        '/runs': {
          post: {
            summary: 'Create a demo run',
            operationId: 'createRun',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CreateRunRequest',
                  },
                  example: {
                    input: 'Analyze this task',
                    agents: ['planner', 'worker', 'reviewer'],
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
                      $ref: '#/components/schemas/DemoCreateRunResponse',
                    },
                    example: {
                      runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
                      workflowId: 'demo:2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
                      status: 'started',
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
        '/runs/{runId}': {
          parameters: [{ $ref: '#/components/parameters/RunId' }],
          get: {
            summary: 'Get a demo run',
            operationId: 'getRun',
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
                description: 'Run not found',
              },
            },
          },
        },
        '/runs/{runId}/stream': {
          parameters: [{ $ref: '#/components/parameters/RunId' }],
          get: {
            summary: 'Stream demo run status and trace events',
            operationId: 'streamRun',
            responses: {
              '200': {
                description: 'Server-Sent Events stream',
                content: {
                  'text/event-stream': {
                    schema: {
                      type: 'string',
                    },
                  },
                },
              },
              '404': {
                description: 'Run not found',
              },
            },
          },
        },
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
        '/api/tenants/{tenantId}/agents': {
          parameters: [{ $ref: '#/components/parameters/TenantId' }],
          get: {
            summary: 'List active tenant agents',
            operationId: 'listTenantAgents',
            responses: {
              '200': {
                description: 'A list of active registered agents for the tenant',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/AgentList',
                    },
                    example: {
                      tenantId: 'tenant-a',
                      agents: [agentExample],
                    },
                  },
                },
              },
            },
          },
          post: {
            summary: 'Create a tenant agent',
            operationId: 'createTenantAgent',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CreateAgentRequest',
                  },
                  example: {
                    name: 'Lease Agent',
                    type: 'lease',
                    description: 'Demo control-plane agent',
                  },
                },
              },
            },
            responses: {
              '201': {
                description: 'The created agent',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/Agent',
                    },
                    example: agentExample,
                  },
                },
              },
              '400': {
                description: 'Invalid request body',
              },
            },
          },
        },
        '/api/tenants/{tenantId}/agents/{agentId}': {
          parameters: [
            { $ref: '#/components/parameters/TenantId' },
            { $ref: '#/components/parameters/AgentId' },
          ],
          get: {
            summary: 'Get a tenant agent',
            operationId: 'getTenantAgent',
            responses: {
              '200': {
                description: 'The requested agent',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/Agent',
                    },
                    example: agentExample,
                  },
                },
              },
              '404': {
                description: 'Agent not found for the tenant',
              },
            },
          },
          patch: {
            summary: 'Update a tenant agent',
            operationId: 'updateTenantAgent',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/UpdateAgentRequest',
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'The updated agent',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/Agent',
                    },
                  },
                },
              },
              '400': {
                description: 'Invalid request body',
              },
              '404': {
                description: 'Agent not found for the tenant',
              },
            },
          },
        },
        '/api/tenants/{tenantId}/agents/{agentId}/archive': {
          parameters: [
            { $ref: '#/components/parameters/TenantId' },
            { $ref: '#/components/parameters/AgentId' },
          ],
          delete: {
            summary: 'Archive a tenant agent',
            operationId: 'archiveTenantAgent',
            responses: {
              '200': {
                description: 'The archived agent',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/Agent',
                    },
                  },
                },
              },
              '404': {
                description: 'Agent not found for the tenant',
              },
            },
          },
        },
        '/api/tenants/{tenantId}/agents/{agentId}/status': {
          parameters: [
            { $ref: '#/components/parameters/TenantId' },
            { $ref: '#/components/parameters/AgentId' },
          ],
          get: {
            summary: 'Get tenant agent runtime status',
            operationId: 'getTenantAgentStatus',
            responses: {
              '200': {
                description: 'The computed runtime status',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/AgentStatus',
                    },
                    example: agentStatusExample,
                  },
                },
              },
              '404': {
                description: 'Agent not found for the tenant',
              },
            },
          },
        },
        '/api/internal/tenants/{tenantId}/agents/{agentId}/status': {
          parameters: [
            { $ref: '#/components/parameters/TenantId' },
            { $ref: '#/components/parameters/AgentId' },
          ],
          post: {
            summary: 'Report tenant agent runtime status',
            operationId: 'reportTenantAgentStatus',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/ReportAgentStatusRequest',
                  },
                  example: {
                    status: 'running',
                    message: 'Heartbeat received',
                  },
                },
              },
            },
            responses: {
              '200': {
                description: 'The computed runtime status after the report',
                content: {
                  'application/json': {
                    schema: {
                      $ref: '#/components/schemas/AgentStatus',
                    },
                    example: agentStatusExample,
                  },
                },
              },
              '400': {
                description: 'Invalid request body',
              },
              '404': {
                description: 'Agent not found for the tenant',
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
          AgentId: {
            name: 'agentId',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
            },
            example: 'agent-2f8f5a60',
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
            properties: {
              task: {
                type: 'string',
                minLength: 1,
              },
              input: {
                type: 'string',
                minLength: 1,
              },
              agents: {
                type: 'array',
                items: {
                  type: 'string',
                },
              },
            },
            anyOf: [
              { required: ['task'] },
              { required: ['input'] },
            ],
          },
          DemoCreateRunResponse: {
            type: 'object',
            required: [
              'runId',
              'workflowId',
              'status',
            ],
            properties: {
              runId: {
                type: 'string',
                format: 'uuid',
              },
              workflowId: {
                type: 'string',
              },
              status: {
                type: 'string',
                enum: ['started'],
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
                enum: [
                  'running',
                  'started',
                ],
              },
            },
          },
          TraceEvent: {
            type: 'object',
            required: [
              'traceId',
              'observationId',
              'runId',
              'workflowId',
              'stepId',
              'name',
              'type',
              'status',
              'startedAt',
            ],
            properties: {
              traceId: {
                type: 'string',
              },
              observationId: {
                type: 'string',
              },
              parentObservationId: {
                type: 'string',
              },
              runId: {
                type: 'string',
              },
              workflowId: {
                type: 'string',
              },
              stepId: {
                type: 'string',
              },
              name: {
                type: 'string',
              },
              type: {
                type: 'string',
                enum: ['span', 'generation', 'event'],
              },
              status: {
                type: 'string',
                enum: [
                  'started',
                  'success',
                  'error',
                  'timeout',
                ],
              },
              input: {},
              output: {},
              metadata: {
                type: 'object',
              },
              startedAt: {
                type: 'string',
                format: 'date-time',
              },
              endedAt: {
                type: 'string',
                format: 'date-time',
              },
            },
          },
          Run: {
            type: 'object',
            required: [
              'tenantId',
              'runId',
              'task',
              'workflowId',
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
              workflowId: {
                type: 'string',
              },
              currentStep: {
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
                nullable: true,
              },
              events: {
                type: 'array',
                items: {
                  $ref: '#/components/schemas/AgentRunEvent',
                },
              },
              traces: {
                type: 'array',
                items: {
                  $ref: '#/components/schemas/TraceEvent',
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
          CreateAgentRequest: {
            type: 'object',
            required: ['name', 'type'],
            properties: {
              name: {
                type: 'string',
                minLength: 1,
              },
              type: {
                type: 'string',
                enum: ['lease', 'generic'],
              },
              description: {
                type: 'string',
              },
            },
          },
          UpdateAgentRequest: {
            type: 'object',
            properties: {
              name: {
                type: 'string',
                minLength: 1,
              },
              type: {
                type: 'string',
                enum: ['lease', 'generic'],
              },
              description: {
                type: 'string',
              },
            },
          },
          ReportAgentStatusRequest: {
            type: 'object',
            required: ['status'],
            properties: {
              status: {
                type: 'string',
                enum: ['running', 'idle', 'error'],
              },
              message: {
                type: 'string',
              },
              lastHeartbeatAt: {
                type: 'string',
                format: 'date-time',
              },
            },
          },
          Agent: {
            type: 'object',
            required: [
              'id',
              'tenantId',
              'name',
              'type',
              'lifecycleState',
              'createdAt',
              'updatedAt',
            ],
            properties: {
              id: {
                type: 'string',
              },
              tenantId: {
                type: 'string',
                example: 'tenant-a',
              },
              name: {
                type: 'string',
              },
              type: {
                type: 'string',
                enum: ['lease', 'generic'],
              },
              description: {
                type: 'string',
              },
              lifecycleState: {
                type: 'string',
                enum: ['active', 'archived'],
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
          AgentStatus: {
            type: 'object',
            required: [
              'agentId',
              'tenantId',
              'computedStatus',
              'updatedAt',
            ],
            properties: {
              agentId: {
                type: 'string',
              },
              tenantId: {
                type: 'string',
              },
              reportedStatus: {
                type: 'string',
                enum: ['running', 'idle', 'error'],
              },
              computedStatus: {
                type: 'string',
                enum: [
                  'running',
                  'idle',
                  'error',
                  'stale',
                  'unknown',
                ],
              },
              message: {
                type: 'string',
              },
              lastHeartbeatAt: {
                type: 'string',
                format: 'date-time',
              },
              updatedAt: {
                type: 'string',
                format: 'date-time',
              },
            },
          },
          AgentList: {
            type: 'object',
            required: ['tenantId', 'agents'],
            properties: {
              tenantId: {
                type: 'string',
                example: 'tenant-a',
              },
              agents: {
                type: 'array',
                items: {
                  $ref: '#/components/schemas/Agent',
                },
              },
            },
          },
        },
      },
    }),
  });
};
