import { describe, expect, it } from '@jest/globals';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildDockerSandboxArgs, DockerSandboxRunner } from './dockerSandboxRunner.js';

describe('packages/worker/dockerSandboxRunner.ts', () => {
  it('builds a hardened no-network Docker sandbox command', () => {
    expect(
      buildDockerSandboxArgs({
        inputDir: '/tmp/input',
        outputDir: '/tmp/output',
        image: 'agent-sandbox:local',
      }),
    ).toEqual([
      'run',
      '--rm',
      '--network',
      'none',
      '--read-only',
      '--cpus',
      '1',
      '--memory',
      '512m',
      '--pids-limit',
      '128',
      '--security-opt',
      'no-new-privileges',
      '--cap-drop',
      'ALL',
      '--tmpfs',
      '/tmp:rw,noexec,nosuid,size=64m',
      '-v',
      '/tmp/input:/sandbox/input:ro',
      '-v',
      '/tmp/output:/sandbox/output:rw',
      'agent-sandbox:local',
    ]);
  });

  it('uses runsc when gVisor mode is selected', () => {
    expect(
      buildDockerSandboxArgs({
        inputDir: '/tmp/input',
        outputDir: '/tmp/output',
        runtime: 'runsc',
      }),
    ).toContain('--runtime=runsc');
  });

  it('prepares a writable output mount for the sandbox image user', async () => {
    const workspace = await mkdtemp(join(tmpdir(), 'fake-docker-'));
    const fakeDocker = join(workspace, 'docker');

    await writeFile(
      fakeDocker,
      [
        '#!/usr/bin/env node',
        "const { statSync, writeFileSync } = require('node:fs');",
        "const outputMountIndex = process.argv.findIndex((arg) => arg.endsWith(':/sandbox/output:rw'));",
        'const outputDir = process.argv[outputMountIndex].split(":")[0];',
        'const mode = statSync(outputDir).mode;',
        'if ((mode & 0o002) === 0) {',
        '  console.error("EACCES: permission denied, open \'/sandbox/output/output.json\'");',
        '  process.exit(13);',
        '}',
        'writeFileSync(`${outputDir}/output.json`, JSON.stringify({ ok: true }));',
      ].join('\n'),
    );
    await chmod(fakeDocker, 0o755);

    try {
      await expect(
        new DockerSandboxRunner({ dockerBinary: fakeDocker }).execute({
          runId: 'run-a',
          stepId: 'sandbox-worker',
          input: {},
        }),
      ).resolves.toEqual(expect.objectContaining({ output: { ok: true }, status: 'success' }));
    } finally {
      await rm(workspace, { force: true, recursive: true });
    }
  });
});
