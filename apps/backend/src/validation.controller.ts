import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import {
  EmailAvailabilitySchema,
  type EmailAvailability,
  type EmailAvailabilityResponse,
} from '@showcase/contracts';
import { EmailAvailabilityService } from './email-availability.service.js';
import { ZodValidationPipe } from './zod-validation.pipe.js';

@Controller('validation')
export class ValidationController {
  constructor(private readonly emails: EmailAvailabilityService) {}

  /** Answering "taken" is a successful check, so both answers are HTTP 200. */
  @Post('email')
  @HttpCode(200)
  checkEmail(
    @Body(new ZodValidationPipe(EmailAvailabilitySchema)) { email }: EmailAvailability,
  ): EmailAvailabilityResponse {
    const errors = this.emails.check(email);
    return { available: errors.length === 0, errors };
  }
}
