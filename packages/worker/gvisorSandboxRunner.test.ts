import { describe, expect, it } from '@jest/globals';

import { DockerSandboxRunner } from './dockerSandboxRunner.js';
import { GVisorSandboxRunner } from './gvisorSandboxRunner.js';

describe('packages/worker/gvisorSandboxRunner.ts', () => {
  it('is a Docker sandbox runner configured for runsc', () => {
    expect(new GVisorSandboxRunner()).toBeInstanceOf(DockerSandboxRunner);
  });
});
