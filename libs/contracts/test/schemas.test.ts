import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONSTRAINTS,
  EmailAvailabilitySchema,
  EmailSchema,
  RegistrationSchema,
  mapZodError,
} from '@showcase/contracts';

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'p'.repeat(CONSTRAINTS.password.min),
  confirmPassword: 'p'.repeat(CONSTRAINTS.password.min),
  age: 36,
  acceptTerms: true,
};

function errorsFor(input: unknown) {
  const result = RegistrationSchema.safeParse(input);
  return result.success ? [] : mapZodError(result.error, input);
}

describe('RegistrationSchema', () => {
  it('accepts a valid registration and strips unknown keys', () => {
    assert.deepEqual(RegistrationSchema.parse({ ...valid, role: 'admin' }), valid);
  });

  it('composes the same email schema everywhere', () => {
    assert.equal(RegistrationSchema.shape.email, EmailSchema);
    assert.equal(EmailAvailabilitySchema.shape.email, EmailSchema);
  });

  it('enforces both ends of every range', () => {
    const { name, password, age } = CONSTRAINTS;
    const same = (value: string) => ({ password: value, confirmPassword: value });

    for (const accepted of [
      { name: 'n'.repeat(name.min) },
      { name: 'n'.repeat(name.max) },
      same('p'.repeat(password.max)),
      { age: age.min },
      { age: age.max },
    ]) {
      assert.deepEqual(errorsFor({ ...valid, ...accepted }), []);
    }

    const rejected = [
      [{ name: 'n'.repeat(name.min - 1) }, 'minLength', { minimum: name.min }],
      [{ name: 'n'.repeat(name.max + 1) }, 'maxLength', { maximum: name.max }],
      [same('p'.repeat(password.min - 1)), 'minLength', { minimum: password.min }],
      [same('p'.repeat(password.max + 1)), 'maxLength', { maximum: password.max }],
      [{ age: age.min - 1 }, 'minValue', { minimum: age.min, inclusive: true }],
      [{ age: age.max + 1 }, 'maxValue', { maximum: age.max, inclusive: true }],
    ] as const;
    for (const [change, code, params] of rejected) {
      const path = [Object.keys(change)[0]];
      assert.deepEqual(errorsFor({ ...valid, ...change }), [{ code, path, params }]);
    }
  });

  it('reports cross-field errors on the field the user has to fix', () => {
    assert.deepEqual(errorsFor({ ...valid, confirmPassword: 'different', acceptTerms: false }), [
      { code: 'passwordMismatch', path: ['confirmPassword'], params: {} },
      { code: 'termsRequired', path: ['acceptTerms'], params: {} },
    ]);
  });

  it('still runs cross-field rules when unrelated fields have the wrong type', () => {
    const codes = errorsFor({
      ...valid,
      age: null,
      name: 42,
      confirmPassword: 'different',
      acceptTerms: false,
    }).map((error) => error.code);
    assert.deepEqual(codes, ['invalidType', 'required', 'passwordMismatch', 'termsRequired']);
  });

  it('does not run a cross-field rule on fields of the wrong type', () => {
    assert.deepEqual(errorsFor({ ...valid, password: 12345678, acceptTerms: 'yes' }), [
      { code: 'invalidType', path: ['password'], params: { expected: 'string' } },
      { code: 'invalidType', path: ['acceptTerms'], params: { expected: 'boolean' } },
    ]);
  });

  it('survives input that is not an object', () => {
    for (const input of ['text', 7, []]) {
      assert.deepEqual(errorsFor(input), [
        { code: 'invalidType', path: [], params: { expected: 'object' } },
      ]);
    }
    for (const input of [null, undefined]) {
      assert.deepEqual(errorsFor(input), [{ code: 'required', path: [], params: {} }]);
    }
  });
});
