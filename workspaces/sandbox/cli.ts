/* c8 ignore file -- exercised by the sandbox container runtime. */
import { runSandboxWorker } from './index.js';

void runSandboxWorker().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`${message}\n`);
  process.exit(1);
});
