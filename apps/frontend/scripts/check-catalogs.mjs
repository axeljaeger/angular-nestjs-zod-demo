// Covers two gaps of @angular-i18n-tools/core 0.0.3: it does not compare
// placeholders between catalogs, and it does not notice changed source text.
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { promisify } from 'node:util';

const SOURCE = 'messages.en.json';
const localeDir = 'src/locale';
const problems = [];

const readCatalog = async (path) => JSON.parse(await readFile(path, 'utf8')).translations;
const placeholders = (text) => (text.match(/\{\$[^}]+\}/g) ?? []).sort().join(' ');

const source = await readCatalog(join(localeDir, SOURCE));

for (const file of await readdir(localeDir)) {
  if (file === SOURCE) continue;
  for (const [id, text] of Object.entries(await readCatalog(join(localeDir, file)))) {
    if (id in source && placeholders(text) !== placeholders(source[id])) {
      problems.push(`${file}: placeholders of "${id}" differ from ${SOURCE}`);
    }
  }
}

const temporary = await mkdtemp('.angular-i18n-');
try {
  await promisify(execFile)('ng', ['extract-i18n', '--output-path', relative('.', temporary)]);
  const extracted = await readCatalog(join(temporary, SOURCE));
  for (const id of new Set([...Object.keys(source), ...Object.keys(extracted)])) {
    if (source[id] !== extracted[id]) problems.push(`${SOURCE}: "${id}" is out of date`);
  }
} finally {
  await rm(temporary, { recursive: true });
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error('Run "pnpm extract-i18n", then update the translations.');
  process.exitCode = 1;
} else {
  console.log('Placeholders match and the source catalog is up to date.');
}
