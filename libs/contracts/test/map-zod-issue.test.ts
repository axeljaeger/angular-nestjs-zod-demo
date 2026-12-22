import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { z } from 'zod';
import {
  RegistrationSchema,
  ValidationErrorSchema,
  ValidationFailedSchema,
  mapZodError,
  mapZodIssue,
  type ValidationError,
} from '@showcase/contracts';

/** Parses once and returns the mapping of raw and of finalized issues. */
function mapBoth(schema: z.ZodType, input: unknown) {
  const raw: ValidationError[] = [];
  const result = schema.safeParse(input, {
    error: (issue) => {
      raw.push(mapZodIssue(issue));
      return undefined;
    },
  });
  assert.equal(result.success, false);
  return { raw, final: mapZodError(result.error!, input) };
}

function expectMapping(schema: z.ZodType, input: unknown, expected: ValidationError[]) {
  const { raw, final } = mapBoth(schema, input);
  assert.deepEqual(raw, expected, 'raw issues');
  assert.deepEqual(final, expected, 'finalized issues');
  for (const error of final) assert.deepEqual(ValidationErrorSchema.parse(error), error);
}

describe('mapZodIssue', () => {
  it('distinguishes missing, empty and wrongly typed values', () => {
    const schema = z.object({ email: z.email() });
    expectMapping(schema, {}, [{ code: 'required', path: ['email'], params: {} }]);
    expectMapping(schema, { email: null }, [{ code: 'required', path: ['email'], params: {} }]);
    expectMapping(schema, { email: '' }, [{ code: 'invalidEmail', path: ['email'], params: {} }]);
    expectMapping(schema, { email: 5 }, [
      { code: 'invalidType', path: ['email'], params: { expected: 'string' } },
    ]);
  });

  it('keeps nested paths and array indices', () => {
    const schema = z.object({ guests: z.array(z.object({ name: z.string().min(2) })) });
    expectMapping(schema, { guests: [{ name: 'Al' }, { name: 'B' }, {}] }, [
      { code: 'minLength', path: ['guests', 1, 'name'], params: { minimum: 2 } },
      { code: 'required', path: ['guests', 2, 'name'], params: {} },
    ]);
  });

  it('preserves inclusive and exclusive bounds', () => {
    const at = (code: 'minValue', inclusive: boolean): ValidationError[] => [
      { code, path: [], params: { minimum: 5, inclusive } },
    ];
    expectMapping(z.number().min(5), 4, at('minValue', true));
    expectMapping(z.number().gt(5), 5, at('minValue', false));
    expectMapping(z.number().lt(5), 5, [
      { code: 'maxValue', path: [], params: { maximum: 5, inclusive: false } },
    ]);
  });

  it('maps integers and collection sizes', () => {
    expectMapping(z.int(), 1.5, [{ code: 'invalidInteger', path: [], params: {} }]);
    expectMapping(z.array(z.string()).min(1), [], [
      { code: 'minItems', path: [], params: { minimum: 1 } },
    ]);
    expectMapping(z.array(z.string()).max(1), ['a', 'b'], [
      { code: 'maxItems', path: [], params: { maximum: 1 } },
    ]);
  });

  it('falls back to invalid for unmapped issues and unknown custom codes', () => {
    const fallback: ValidationError[] = [{ code: 'invalid', path: [], params: {} }];
    expectMapping(z.url(), 'nope', fallback);
    expectMapping(z.enum(['a']), 'b', fallback);
    expectMapping(z.string().refine(() => false, { params: { code: 'nope' } }), 'x', fallback);
  });

  it('never repeats submitted values', () => {
    const secret = 'hunter2';
    const { raw, final } = mapBoth(RegistrationSchema, {
      name: secret.slice(0, 2),
      email: secret,
      password: secret,
      confirmPassword: `${secret}!`,
      age: secret,
      acceptTerms: secret,
    });
    assert.equal(final.length, 6);
    assert.doesNotMatch(JSON.stringify([raw, final]), /hunter2/);
  });
});

describe('ValidationFailedSchema', () => {
  it('degrades codes from a newer backend to invalid', () => {
    const parsed = ValidationFailedSchema.parse({
      code: 'VALIDATION_FAILED',
      errors: [
        { code: 'minLength', path: ['name'], params: { minimum: 3 } },
        { code: 'fromTheFuture', path: ['name'], params: { x: 1 } },
      ],
    });
    assert.deepEqual(parsed.errors, [
      { code: 'minLength', path: ['name'], params: { minimum: 3 } },
      { code: 'invalid', path: ['name'], params: {} },
    ]);
  });
});
