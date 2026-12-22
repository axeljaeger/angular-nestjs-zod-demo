import { Module } from '@nestjs/common';
import { EmailAvailabilityService } from './email-availability.service.js';
import { HealthController } from './health.controller.js';
import { RegistrationController } from './registration.controller.js';
import { ValidationController } from './validation.controller.js';

@Module({
  controllers: [HealthController, ValidationController, RegistrationController],
  providers: [EmailAvailabilityService],
})
export class AppModule {}
