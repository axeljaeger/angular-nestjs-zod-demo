// Copies marked regions of the real source into a JSON file, so the
// code shown in the app is the code that runs.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../../../', import.meta.url);
const output = new URL('../src/generated/excerpts.json', import.meta.url);

const EXCERPTS = {
  schema: ['libs/contracts/src/schemas.ts', 'shared-schema'],
  form: ['apps/frontend/src/app/registration/registration-demo.ts', 'signal-form'],
  statusClasses: ['apps/frontend/src/bootstrap.ts', 'status-classes'],
  statusStyles: ['apps/frontend/src/styles.css', 'status-styles'],
  zodConfig: ['apps/frontend/src/app/validation/localized-zod-messages.ts', 'zod-config'],
  formatter: ['apps/frontend/src/app/validation/format-validation-error.ts', 'formatter'],
  pipe: ['apps/backend/src/contract-validation.pipe.ts', 'validation-pipe'],
  controller: ['apps/backend/src/registration.controller.ts', 'registration-controller'],
};

const excerpts = {};
for (const [name, [file, region]] of Object.entries(EXCERPTS)) {
  const source = await readFile(new URL(file, root), 'utf8');
  const match = source.match(
    // Markers are `//` comments in TypeScript and block comments in CSS.
    new RegExp(
      `^[ \\t]*(?://|/\\*) #region ${region}(?: \\*/)?\\n(.*?)^[ \\t]*(?://|/\\*) #endregion ${region}(?: \\*/)?$`,
      'ms',
    ),
  );
  if (!match) throw new Error(`Region "${region}" not found in ${file}`);
  excerpts[name] = { file, code: dedent(match[1]) };
}

const content = `${JSON.stringify(excerpts, null, 2)}\n`;
await mkdir(new URL('.', output), { recursive: true });
if ((await readFile(output, 'utf8').catch(() => '')) !== content) await writeFile(output, content);

function dedent(code) {
  const lines = code.trimEnd().split('\n');
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)));
  return lines.map((line) => line.slice(indent)).join('\n');
}
