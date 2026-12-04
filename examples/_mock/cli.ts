/** Runs the built exponential-codegen command (dist/esm/cli.js) the way `npx exponential-codegen` does. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** dist/esm/cli.js of this repository (examples run from build-examples/<name>/main.js). */
export const CLI = fileURLToPath(new URL('../../dist/esm/cli.js', import.meta.url));

export interface CliResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

/** Runs the command with arguments and extra environment variables. */
export function runCli(args: string[], env: Record<string, string | undefined> = {}): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, ...args], { env: { ...process.env, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}
