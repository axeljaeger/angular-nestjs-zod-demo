import * as z from 'zod';
import { CONSTRAINTS } from './constraints.js';

// #region shared-schema
export const EmailSchema = z.email();

export const PasswordSchema = z
  .string()
  .min(CONSTRAINTS.password.min)
  .max(CONSTRAINTS.password.max);

export const EmailAvailabilitySchema = z.object({ email: EmailSchema });

export const RegistrationSchema = z
  .object({
    name: z.string().min(CONSTRAINTS.name.min).max(CONSTRAINTS.name.max),
    email: EmailSchema,
    password: PasswordSchema,
    confirmPassword: z.string(),
    age: z.int().min(CONSTRAINTS.age.min).max(CONSTRAINTS.age.max),
    acceptTerms: z.boolean(),
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    params: { code: 'passwordMismatch' },
    when: ({ value }) => hasStrings(value, 'password', 'confirmPassword'),
  })
  .refine((value) => value.acceptTerms, {
    path: ['acceptTerms'],
    params: { code: 'termsRequired' },
    when: ({ value }) => isRecord(value) && typeof value['acceptTerms'] === 'boolean',
  });

export type RegistrationInput = z.input<typeof RegistrationSchema>;
export type Registration = z.output<typeof RegistrationSchema>;
// #endregion shared-schema

export type EmailAvailabilityInput = z.input<typeof EmailAvailabilitySchema>;
export type EmailAvailability = z.output<typeof EmailAvailabilitySchema>;

/*
 * By default Zod skips object refinements as soon as any field has an aborting
 * issue such as a wrong type. An empty age would then hide a password mismatch.
 * `when` lets each refinement depend only on the fields it actually reads.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function hasStrings(value: unknown, ...keys: string[]): boolean {
  return isRecord(value) && keys.every((key) => typeof value[key] === 'string');
}
