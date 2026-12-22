import * as z from 'zod';

const path = z.array(z.union([z.string(), z.int()]));
const noParams = z.object({});
const lowerBound = z.object({ minimum: z.number() });
const upperBound = z.object({ maximum: z.number() });
const lowerValue = z.object({ minimum: z.number(), inclusive: z.boolean() });
const upperValue = z.object({ maximum: z.number(), inclusive: z.boolean() });

// #region error-contract
/** Everything a client needs to render a message, and nothing it sent. */
export const ValidationErrorSchema = z.discriminatedUnion('code', [
  z.object({ code: z.literal('required'), path, params: noParams }),
  z.object({ code: z.literal('invalidType'), path, params: z.object({ expected: z.string() }) }),
  z.object({ code: z.literal('minLength'), path, params: lowerBound }),
  z.object({ code: z.literal('maxLength'), path, params: upperBound }),
  z.object({ code: z.literal('minItems'), path, params: lowerBound }),
  z.object({ code: z.literal('maxItems'), path, params: upperBound }),
  z.object({ code: z.literal('minValue'), path, params: lowerValue }),
  z.object({ code: z.literal('maxValue'), path, params: upperValue }),
  z.object({ code: z.literal('invalidEmail'), path, params: noParams }),
  z.object({ code: z.literal('invalidInteger'), path, params: noParams }),
  z.object({ code: z.literal('passwordMismatch'), path, params: noParams }),
  z.object({ code: z.literal('termsRequired'), path, params: noParams }),
  z.object({ code: z.literal('emailAlreadyRegistered'), path, params: noParams }),
  z.object({ code: z.literal('invalid'), path, params: noParams }),
]);

export type ValidationError = z.output<typeof ValidationErrorSchema>;
export type ValidationErrorCode = ValidationError['code'];
// #endregion error-contract

/** Codes that schemas may attach to custom issues through `params.code`. */
export type CustomIssueCode = 'passwordMismatch' | 'termsRequired';

/**
 * Client-side view of an error list. A code this build does not know, for
 * example from a newer backend, degrades to `invalid` instead of failing.
 */
const TolerantValidationErrorSchema = z.union([
  ValidationErrorSchema,
  z
    .object({ code: z.string(), path })
    .transform((error): ValidationError => ({ code: 'invalid', path: error.path, params: {} })),
]);

export const ValidationFailedSchema = z.object({
  code: z.literal('VALIDATION_FAILED'),
  errors: z.array(TolerantValidationErrorSchema),
});

export interface ValidationFailed {
  code: 'VALIDATION_FAILED';
  errors: ValidationError[];
}

/** Failures that are not about field values. They never carry field errors. */
export type RequestErrorCode =
  | 'MALFORMED_REQUEST'
  | 'PAYLOAD_TOO_LARGE'
  | 'NOT_FOUND'
  | 'REQUEST_FAILED'
  | 'UNEXPECTED_ERROR';

export interface RequestFailed {
  code: RequestErrorCode;
}

export const EmailAvailabilityResponseSchema = z.object({
  available: z.boolean(),
  errors: z.array(TolerantValidationErrorSchema),
});

export interface EmailAvailabilityResponse {
  available: boolean;
  errors: ValidationError[];
}

export interface RegistrationResponse {
  status: 'accepted';
}
