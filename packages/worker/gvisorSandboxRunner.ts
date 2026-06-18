import { DockerSandboxRunner } from './dockerSandboxRunner.js';

/** Docker runner configured for gVisor/runsc when the host Docker daemon supports it. */
export class GVisorSandboxRunner extends DockerSandboxRunner {
  constructor() {
    super({ runtime: 'runsc' });
  }
}
