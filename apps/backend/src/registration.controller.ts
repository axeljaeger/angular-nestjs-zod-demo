import { Body, ConflictException, Controller, HttpCode, Post } from '@nestjs/common';
import {
  RegistrationSchema,
  type Registration,
  type RegistrationResponse,
  type ValidationFailed,
} from '@showcase/contracts';
import { EmailAvailabilityService } from './email-availability.service.js';
import { ZodValidationPipe } from './zod-validation.pipe.js';

// #region registration-controller
@Controller('registration')
export class RegistrationController {
  constructor(private readonly emails: EmailAvailabilityService) {}

  @Post()
  @HttpCode(200)
  register(
    @Body(new ZodValidationPipe(RegistrationSchema)) registration: Registration,
  ): RegistrationResponse {
    // Repeated on purpose: the earlier check is advice, this one is the rule.
    const errors = this.emails.check(registration.email);
    if (errors.length > 0) {
      throw new ConflictException({ code: 'VALIDATION_FAILED', errors } satisfies ValidationFailed);
    }
    // The demo stops here. Nothing is stored or logged.
    return { status: 'accepted' };
  }
}
// #endregion registration-controller
