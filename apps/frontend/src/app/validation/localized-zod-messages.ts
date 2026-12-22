import { mapZodIssue } from '@showcase/contracts';
import * as z from 'zod';
import { formatValidationError } from './format-validation-error';

/**
 * Lets every schema in the browser produce localized messages. Schemas stay
 * free of text, and Angular's Standard Schema support picks the message up.
 * Call after translations are loaded. The backend never does this.
 */
// #region zod-config
export function installLocalizedZodMessages(): void {
  z.config({ customError: (issue) => formatValidationError(mapZodIssue(issue)) });
}
// #endregion zod-config
