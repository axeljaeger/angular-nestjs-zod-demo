// Starts everything for local development with reload on change.
import { spawn, spawnSync } from 'node:child_process';

const apiPort = process.env.PORT ?? '3000';
const webPort = process.env.WEB_PORT ?? '4200';
// Angular CLI reads PORT as well and would prefer it over --port.
const apiEnv = { ...process.env, PORT: apiPort, API_ONLY: '1' };
const webEnv = { ...process.env, PORT: webPort, API_PORT: apiPort };

// The watchers below expect a first build of their dependencies.
const build = spawnSync(
  'pnpm',
  ['--filter', '@showcase/contracts', '--filter', '@showcase/backend', 'run', 'build'],
  { stdio: 'inherit' },
);
if (build.status !== 0) process.exit(build.status ?? 1);

const children = [
  ['@showcase/contracts', 'dev', apiEnv],
  ['@showcase/backend', 'dev:compile', apiEnv],
  ['@showcase/backend', 'dev:run', apiEnv],
  ['@showcase/frontend', 'dev', webEnv],
].map(([project, script, env]) =>
  // Each child leads a process group, so its whole tree can be stopped.
  spawn('pnpm', ['--filter', project, 'run', script], {
    stdio: ['ignore', 'inherit', 'inherit'],
    env,
    detached: process.platform !== 'win32',
  }),
);

console.log(`\nApp: http://localhost:${webPort}\nAPI: http://localhost:${apiPort}/api/health\n`);

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null || child.pid === undefined) continue;
    try {
      if (process.platform === 'win32') child.kill();
      else process.kill(-child.pid, 'SIGTERM');
    } catch {
      // Already gone.
    }
  }
  process.exitCode = code;
}

for (const child of children) child.on('exit', (code) => stop(code ?? 0));
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
