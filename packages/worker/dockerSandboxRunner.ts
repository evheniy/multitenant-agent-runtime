/* istanbul ignore file */
/* c8 ignore start */
/* node:coverage ignore file */
import { execFile } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import type { SandboxExecutionInput, SandboxExecutionResult, SandboxRunner } from './types.js';

const execFileAsync = promisify(execFile);

export type DockerSandboxRunnerOptions = {
  image?: string;
  runtime?: 'docker' | 'runsc';
  dockerBinary?: string;
};

const defaultImage = 'agent-sandbox:local';

export const buildDockerSandboxArgs = ({
  inputDir,
  outputDir,
  image = defaultImage,
  runtime,
}: {
  inputDir: string;
  outputDir: string;
  image?: string;
  runtime?: 'docker' | 'runsc';
}): string[] => [
  'run',
  '--rm',
  ...(runtime === 'runsc' ? ['--runtime=runsc'] : []),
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
  `${inputDir}:/sandbox/input:ro`,
  '-v',
  `${outputDir}:/sandbox/output:rw`,
  image,
];

const createTimeoutResult = (
  input: SandboxExecutionInput,
  startedAt: string,
  error: string,
): SandboxExecutionResult => ({
  stepId: input.stepId,
  status: 'timeout',
  error,
  startedAt,
  endedAt: new Date().toISOString(),
});

const createErrorResult = (input: SandboxExecutionInput, startedAt: string, error: string): SandboxExecutionResult => ({
  stepId: input.stepId,
  status: 'error',
  error,
  startedAt,
  endedAt: new Date().toISOString(),
});

export class DockerSandboxRunner implements SandboxRunner {
  readonly #dockerBinary: string;
  readonly #image: string;
  readonly #runtime?: 'docker' | 'runsc';

  constructor({ dockerBinary = 'docker', image = defaultImage, runtime }: DockerSandboxRunnerOptions = {}) {
    this.#dockerBinary = dockerBinary;
    this.#image = image;
    this.#runtime = runtime;
  }

  async execute(input: SandboxExecutionInput): Promise<SandboxExecutionResult> {
    const startedAt = new Date().toISOString();
    const workspace = await mkdtemp(join(tmpdir(), 'agent-sandbox-'));
    const inputDir = join(workspace, 'input');
    const outputDir = join(workspace, 'output');

    try {
      await mkdir(inputDir, { recursive: true });
      await mkdir(outputDir, { recursive: true });
      await chmod(outputDir, 0o777);
      await writeFile(join(inputDir, 'input.json'), JSON.stringify(input));

      const args = buildDockerSandboxArgs({
        inputDir,
        outputDir,
        image: this.#image,
        runtime: this.#runtime,
      });

      await execFileAsync(this.#dockerBinary, args, {
        timeout: input.timeoutMs ?? 30_000,
      });

      const output = JSON.parse(await readFile(join(outputDir, 'output.json'), 'utf8')) as unknown;

      return {
        stepId: input.stepId,
        status: 'success',
        output,
        startedAt,
        endedAt: new Date().toISOString(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      return message.includes('timed out')
        ? createTimeoutResult(input, startedAt, message)
        : createErrorResult(input, startedAt, message);
    } finally {
      await rm(workspace, { force: true, recursive: true });
    }
  }
}
