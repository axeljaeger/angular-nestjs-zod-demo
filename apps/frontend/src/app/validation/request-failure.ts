import { HttpErrorResponse } from '@angular/common/http';
import { ValidationFailedSchema, type ValidationError } from '@showcase/contracts';

/** `rejected`: the server judged the input. `unavailable`: it never got to. */
export type RequestFailure =
  | { kind: 'rejected'; errors: ValidationError[] }
  | { kind: 'unavailable' };

export function readRequestFailure(error: unknown): RequestFailure {
  if (error instanceof HttpErrorResponse) {
    const body = ValidationFailedSchema.safeParse(error.error);
    if (body.success) return { kind: 'rejected', errors: body.data.errors };
  }
  return { kind: 'unavailable' };
}
