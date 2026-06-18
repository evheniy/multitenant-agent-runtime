import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from '@jest/globals';

import { createSandboxOutput, runSandboxWorker } from './index.js';

describe('workspaces/sandbox/index.ts', () => {
  const workspaces: string[] = [];

  afterEach(async () => {
    await Promise.all(workspaces.map((workspace) => rm(workspace, { force: true, recursive: true })));
    workspaces.length = 0;
  });

  it('creates deterministic sandbox output from mounted input', () => {
    expect(
      createSandboxOutput({
        runId: 'run-a',
        stepId: 'worker',
        input: {
          task: 'Analyze this task',
          plan: 'plan-a',
          agents: ['planner', 'worker'],
        },
      }),
    ).toEqual({
      message: 'Isolated worker completed without host network access.',
      stepId: 'worker',
      task: 'Analyze this task',
      plan: 'plan-a',
      agents: ['planner', 'worker'],
    });
  });

  it('falls back to null and empty values when optional input is absent', () => {
    expect(
      createSandboxOutput({
        runId: 'run-a',
        stepId: 'worker',
      }),
    ).toEqual({
      message: 'Isolated worker completed without host network access.',
      stepId: 'worker',
      task: null,
      plan: null,
      agents: [],
    });
  });

  it('reads input JSON and writes output JSON', async () => {
    const workspace = await mkdtemp(join(tmpdir(), 'sandbox-workspace-'));
    workspaces.push(workspace);

    const inputPath = join(workspace, 'input.json');
    const outputPath = join(workspace, 'output.json');

    await writeFile(
      inputPath,
      JSON.stringify({
        runId: 'run-a',
        stepId: 'worker',
        input: {
          task: 'Analyze this task',
        },
      }),
    );

    await runSandboxWorker({ inputPath, outputPath });

    await expect(readFile(outputPath, 'utf8')).resolves.toBe(
      JSON.stringify({
        message: 'Isolated worker completed without host network access.',
        stepId: 'worker',
        task: 'Analyze this task',
        plan: null,
        agents: [],
      }),
    );
  });
});
