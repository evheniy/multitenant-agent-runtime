import { readFile, writeFile } from 'node:fs/promises';

import type { SandboxWorkerInput, SandboxWorkerOutput } from './types.js';

export const defaultInputPath = '/sandbox/input/input.json';
export const defaultOutputPath = '/sandbox/output/output.json';

export const createSandboxOutput = ({ input, stepId }: SandboxWorkerInput): SandboxWorkerOutput => ({
  message: 'Isolated worker completed without host network access.',
  stepId,
  task: input?.task ?? null,
  plan: input?.plan ?? null,
  agents: Array.isArray(input?.agents) ? input.agents : [],
});

export const runSandboxWorker = async ({
  inputPath = defaultInputPath,
  outputPath = defaultOutputPath,
}: {
  inputPath?: string;
  outputPath?: string;
} = {}): Promise<void> => {
  const execution = JSON.parse(await readFile(inputPath, 'utf8')) as SandboxWorkerInput;

  await writeFile(outputPath, JSON.stringify(createSandboxOutput(execution)));
};
