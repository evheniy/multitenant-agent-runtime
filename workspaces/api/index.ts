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
