import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { RequestErrorCode, RequestFailed, ValidationFailed } from '@showcase/contracts';
import type { ServerResponse } from 'node:http';

const REQUEST_ERRORS: Readonly<Record<number, RequestErrorCode>> = {
  400: 'MALFORMED_REQUEST',
  404: 'NOT_FOUND',
  413: 'PAYLOAD_TOO_LARGE',
};

/**
 * Gives every failure a stable body. Framework messages are dropped, because
 * the JSON parser quotes the offending request text, which may hold a password.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const status = exception instanceof HttpException ? exception.getStatus() : clientStatus(exception);
    const body = exception instanceof HttpException ? exception.getResponse() : undefined;

    if (status >= 500) {
      this.logger.error(`Request failed: ${exception instanceof Error ? exception.name : 'unknown'}`);
    }

    const response = host.switchToHttp().getResponse<ServerResponse>();
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(isValidationFailed(body) ? body : requestFailed(status)));
  }
}

/** Body parser errors are plain errors that carry a 4xx status. */
function clientStatus(exception: unknown): number {
  const status =
    typeof exception === 'object' && exception !== null && 'status' in exception
      ? exception.status
      : undefined;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500;
}

function requestFailed(status: number): RequestFailed {
  return { code: REQUEST_ERRORS[status] ?? (status < 500 ? 'REQUEST_FAILED' : 'UNEXPECTED_ERROR') };
}

function isValidationFailed(body: unknown): body is ValidationFailed {
  return (
    typeof body === 'object' && body !== null && 'code' in body && body.code === 'VALIDATION_FAILED'
  );
}
