// HTTP entry point: builds the Vyriy router, maps the tenant/run routes (plus
// OpenAPI and Scalar docs) to the `@p/api` handlers, and starts the server.
import { server } from '@vyriy/server';
import { api } from '@vyriy/handler';
import { createRouter } from '@vyriy/router';
import * as handlers from '@p/api';

const router = createRouter();

router.post('/runs', async ({ body }) => handlers.createRun(body ?? null));

router.get('/runs/:runId', async ({ pathParameters }) => {
  const { runId } = pathParameters as { runId: string };

  return handlers.getRun(runId);
});

router.get('/runs/:runId/stream', async ({ pathParameters }) => {
  const { runId } = pathParameters as { runId: string };

  return handlers.streamRun(runId);
});

router.get('/api/tenants/:tenantId/runs', async ({ pathParameters }) => {
  const { tenantId } = pathParameters as { tenantId: string };

  return handlers.listTenantRuns(tenantId);
});

router.get('/api/tenants/:tenantId/agents', async ({ pathParameters }) => {
  const { tenantId } = pathParameters as { tenantId: string };

  return handlers.listTenantAgents(tenantId);
});

router.post('/api/tenants/:tenantId/agents', async ({ body, pathParameters }) => {
  const { tenantId } = pathParameters as { tenantId: string };

  return handlers.createTenantAgent(tenantId, body ?? null);
});

router.get('/api/tenants/:tenantId/agents/:agentId', async ({ pathParameters }) => {
  const { tenantId, agentId } = pathParameters as { tenantId: string; agentId: string };

  return handlers.getTenantAgent(tenantId, agentId);
});

router.patch('/api/tenants/:tenantId/agents/:agentId', async ({ body, pathParameters }) => {
  const { tenantId, agentId } = pathParameters as { tenantId: string; agentId: string };

  return handlers.updateTenantAgent(tenantId, agentId, body ?? null);
});

router.delete('/api/tenants/:tenantId/agents/:agentId/archive', async ({ pathParameters }) => {
  const { tenantId, agentId } = pathParameters as { tenantId: string; agentId: string };

  return handlers.archiveTenantAgent(tenantId, agentId);
});

router.get('/api/tenants/:tenantId/agents/:agentId/status', async ({ pathParameters }) => {
  const { tenantId, agentId } = pathParameters as { tenantId: string; agentId: string };

  return handlers.getTenantAgentStatus(tenantId, agentId);
});

router.post('/api/internal/tenants/:tenantId/agents/:agentId/status', async ({ body, pathParameters }) => {
  const { tenantId, agentId } = pathParameters as { tenantId: string; agentId: string };

  return handlers.reportTenantAgentStatus(tenantId, agentId, body ?? null);
});

router.post('/api/tenants/:tenantId/runs', async ({ body, pathParameters }) => {
  const { tenantId } = pathParameters as { tenantId: string };

  return handlers.createTenantRun(tenantId, body ?? null);
});

router.get('/api/tenants/:tenantId/runs/:runId', async ({ pathParameters }) => {
  const { tenantId, runId } = pathParameters as { tenantId: string; runId: string };

  return handlers.getTenantRun(tenantId, runId);
});

router.post('/api/tenants/:tenantId/runs/:runId/approve', async ({ pathParameters }) => {
  const { tenantId, runId } = pathParameters as { tenantId: string; runId: string };

  return handlers.approveTenantRun(tenantId, runId);
});

router.post('/api/tenants/:tenantId/runs/:runId/reject', async ({ pathParameters }) => {
  const { tenantId, runId } = pathParameters as { tenantId: string; runId: string };

  return handlers.rejectTenantRun(tenantId, runId);
});

router.get('/openapi.json', async () => handlers.openApiDocument());

router.get('/', async () => handlers.scalarPage());

server(api(router.handle()));
