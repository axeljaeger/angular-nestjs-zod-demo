import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ApiExceptionFilter } from './api-exception.filter.js';
import { AppModule } from './app.module.js';
import { ContractValidationPipe } from './contract-validation.pipe.js';

/** Builds the API without listening, so tests use the same setup as main.ts. */
export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn'],
  });
  app.disable('x-powered-by');
  app.useBodyParser('json', { limit: '16kb' });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ContractValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter());
  return app;
}
