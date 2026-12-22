import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { mapZodError, type ValidationFailed } from '@showcase/contracts';
import type * as z from 'zod';

// #region zod-pipe
/** Parses a request part with any Zod schema and hands on the parsed output. */
export class ZodValidationPipe<TSchema extends z.ZodType>
  implements PipeTransform<unknown, z.output<TSchema>>
{
  constructor(private readonly schema: TSchema) {}

  transform(value: unknown): z.output<TSchema> {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    throw new BadRequestException({
      code: 'VALIDATION_FAILED',
      errors: mapZodError(result.error, value),
    } satisfies ValidationFailed);
  }
}
// #endregion zod-pipe
