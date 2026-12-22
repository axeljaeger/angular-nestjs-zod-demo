import { Injectable } from '@nestjs/common';
import type { ValidationError } from '@showcase/contracts';

const REGISTERED_EMAILS: ReadonlySet<string> = new Set(['existing@example.com']);

/**
 * The one server-only business rule. It cannot live in the shared schema,
 * because the browser has no way to evaluate it.
 *
 * A real application must back this with a unique constraint in the database:
 * between this check and an insert, another request can take the address.
 */
@Injectable()
export class EmailAvailabilityService {
  check(email: string): ValidationError[] {
    return REGISTERED_EMAILS.has(email.toLowerCase())
      ? [{ code: 'emailAlreadyRegistered', path: ['email'], params: {} }]
      : [];
  }
}
