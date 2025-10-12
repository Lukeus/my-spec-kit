#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

const threshold = Number(process.env.PERF_THRESHOLD_MS ?? '5000');
const distEntry = path.resolve('dist', 'cli', 'cli.js');

if (!fs.existsSync(distEntry)) {
  console.error('FAIL Build artifacts missing at dist/cli/cli.js. Run "npm run build" before benchmarking.');
  process.exit(1);
}

const commands = [
  { label: 'my-spec-kit --help', args: ['--help'] },
  { label: 'my-spec-kit project extend --help', args: ['project', 'extend', '--help'] },
  { label: 'my-spec-kit doctor --help', args: ['doctor', '--help'] },
];

async function runCommand(label, args) {
  const start = performance.now();
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [distEntry, ...args], { stdio: 'ignore' });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Exit code ${code}`));
      }
    });
  });
  return performance.now() - start;
}

(async () => {
  let hasFailure = false;

  for (const command of commands) {
    try {
      const duration = await runCommand(command.label, command.args);
      const formatted = duration.toFixed(2);
      if (duration > threshold) {
        console.error(`FAIL ${command.label} took ${formatted}ms (threshold ${threshold}ms)`);
        hasFailure = true;
      } else {
        console.log(`PASS ${command.label} completed in ${formatted}ms`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`FAIL ${command.label} failed: ${message}`);
      hasFailure = true;
    }
  }

  if (hasFailure) {
    process.exit(1);
  }
})();
