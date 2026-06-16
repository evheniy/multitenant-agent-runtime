import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readWorkerEnvironment, runWorker } from '@p/worker';

const workspaceDir = dirname(fileURLToPath(import.meta.url));
const workflowsPath = process.env.TEMPORAL_WORKFLOWS_PATH ?? join(workspaceDir, 'workflows.js');

runWorker({
  environment: readWorkerEnvironment(process.env),
  workflowsPath,
}).catch((error) => {
  console.error('[worker] fatal error', error);
  process.exit(1);
});
