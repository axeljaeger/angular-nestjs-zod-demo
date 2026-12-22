// Scenario E: raises the shared password minimum from 8 to 12 in a copy of the
// repository, rebuilds it and runs the browser tests against the result.
// Nothing but the constant changes, in particular no translation.
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const copy = await mkdtemp(join(tmpdir(), 'constraint-change-'));
const run = (command, args, env = {}) =>
  execFileSync(command, args, { cwd: copy, stdio: 'inherit', env: { ...process.env, ...env } });

try {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: root });
  for (const file of files.toString().split('\0').filter(Boolean)) {
    await cp(join(root, file), join(copy, file), { recursive: true });
  }

  const constraints = join(copy, 'libs/contracts/src/constraints.ts');
  const before = await readFile(constraints, 'utf8');
  const after = before.replace('password: { min: 8,', 'password: { min: 12,');
  if (after === before) throw new Error(`Password minimum not found in ${dirname(constraints)}`);
  await writeFile(constraints, after);

  run('pnpm', ['install', '--frozen-lockfile', '--prefer-offline']);
  run('pnpm', ['build']);
  run('pnpm', ['e2e'], { EXPECTED_PASSWORD_MIN: '12', E2E_PORT: '3112' });
  console.log('\nBrowser and server enforce 12 characters, messages follow in EN and DE.');
} finally {
  await rm(copy, { recursive: true, force: true });
}
