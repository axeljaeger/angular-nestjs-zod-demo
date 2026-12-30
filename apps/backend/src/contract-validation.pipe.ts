import { BadRequestException, StandardSchemaValidationPipe } from '@nestjs/common';
import { mapZodIssue, type AnyZodIssue, type ValidationFailed } from '@showcase/contracts';
import type { StandardSchemaV1 } from '@standard-schema/spec';

// #region validation-pipe
/**
 * NestJS validates every parameter that declares a `schema`. This subclass only
 * puts the issues into the shared error format. It overrides `validate` because
 * `exceptionFactory` does not receive the value, and without it a missing field
 * cannot be told from one of the wrong type.
 */
export class ContractValidationPipe extends StandardSchemaValidationPipe {
  protected override async validate<T>(
    value: unknown,
    schema: StandardSchemaV1,
    options?: Record<string, unknown>,
  ): Promise<StandardSchemaV1.Result<T>> {
    const result = await super.validate<T>(value, schema, options);
    if (!result.issues) return result;

    throw new BadRequestException({
      code: 'VALIDATION_FAILED',
      errors: result.issues.map((issue) => mapZodIssue(issue as AnyZodIssue, value)),
    } satisfies ValidationFailed);
  }
}
// #endregion validation-pipe
