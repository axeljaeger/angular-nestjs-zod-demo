import type * as z from 'zod';
import type { CustomIssueCode, ValidationError } from './errors.js';

/**
 * Zod shows an issue in two shapes: the raw one passed to `customError`, which
 * carries `input`, and the finalized one in `ZodError.issues`, which does not.
 */
export type AnyZodIssue = z.core.$ZodRawIssue | z.core.$ZodIssue;

type Path = ValidationError['path'];

const CUSTOM_CODES: ReadonlySet<string> = new Set<CustomIssueCode>([
  'passwordMismatch',
  'termsRequired',
]);

/**
 * Translates a Zod issue into the public error contract.
 *
 * @param parsedInput the value handed to the schema. Finalized issues need it
 *   to tell a missing value from a wrong type. It is only inspected for
 *   presence and never copied into the result.
 */
export function mapZodIssue(issue: AnyZodIssue, ...parsedInput: [unknown?]): ValidationError {
  const path = normalizePath(issue.path);

  switch (issue.code) {
    case 'invalid_type': {
      if (isMissing(issue, path, parsedInput)) return { code: 'required', path, params: {} };
      const expected = String(issue.expected);
      return expected === 'int'
        ? { code: 'invalidInteger', path, params: {} }
        : { code: 'invalidType', path, params: { expected } };
    }
    case 'too_small': {
      const minimum = Number(issue.minimum);
      const inclusive = issue.inclusive ?? true;
      switch (issue.origin) {
        case 'string':
          return { code: 'minLength', path, params: { minimum } };
        case 'array':
        case 'set':
          return { code: 'minItems', path, params: { minimum } };
        case 'number':
        case 'int':
          return { code: 'minValue', path, params: { minimum, inclusive } };
      }
      break;
    }
    case 'too_big': {
      const maximum = Number(issue.maximum);
      const inclusive = issue.inclusive ?? true;
      switch (issue.origin) {
        case 'string':
          return { code: 'maxLength', path, params: { maximum } };
        case 'array':
        case 'set':
          return { code: 'maxItems', path, params: { maximum } };
        case 'number':
        case 'int':
          return { code: 'maxValue', path, params: { maximum, inclusive } };
      }
      break;
    }
    case 'invalid_format':
      if (issue.format === 'email') return { code: 'invalidEmail', path, params: {} };
      break;
    case 'custom': {
      const code: unknown = issue.params?.['code'];
      if (isCustomIssueCode(code)) return { code, path, params: {} };
      break;
    }
  }

  return { code: 'invalid', path, params: {} };
}

/** Maps all issues of a failed `safeParse`. Pass the value that was parsed. */
export function mapZodError(error: z.core.$ZodError, parsedInput: unknown): ValidationError[] {
  return error.issues.map((issue) => mapZodIssue(issue, parsedInput));
}

function normalizePath(path: readonly PropertyKey[] | undefined): Path {
  return (path ?? []).map((key) => (typeof key === 'symbol' ? String(key) : key));
}

/** `undefined` and `null` count as missing. An empty string is a value. */
function isMissing(issue: AnyZodIssue, path: Path, parsedInput: [unknown?]): boolean {
  if ('input' in issue) return issue.input === undefined || issue.input === null;
  if (parsedInput.length === 0) return false;

  let value: unknown = parsedInput[0];
  for (const key of path) {
    if (value === null || value === undefined) return true;
    value = (value as Record<string | number, unknown>)[key];
  }
  return value === undefined || value === null;
}

function isCustomIssueCode(code: unknown): code is CustomIssueCode {
  return typeof code === 'string' && CUSTOM_CODES.has(code);
}
