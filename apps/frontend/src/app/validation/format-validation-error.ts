import type { ValidationError } from '@showcase/contracts';

// #region formatter
/** The only place where an error code becomes text, for all three stages. */
export function formatValidationError(error: ValidationError): string {
  switch (error.code) {
    case 'required':
      return $localize`:@@validation.required:This field is required.`;
    case 'invalidType':
      return $localize`:@@validation.invalidType:This value has the wrong type.`;
    case 'minLength':
      return $localize`:@@validation.minLength:Enter at least ${error.params.minimum}:minimum: characters.`;
    case 'maxLength':
      return $localize`:@@validation.maxLength:Enter at most ${error.params.maximum}:maximum: characters.`;
    case 'minItems':
      return $localize`:@@validation.minItems:Add at least ${error.params.minimum}:minimum: entries.`;
    case 'maxItems':
      return $localize`:@@validation.maxItems:Add at most ${error.params.maximum}:maximum: entries.`;
    case 'minValue':
      return error.params.inclusive
        ? $localize`:@@validation.minValue:Enter ${error.params.minimum}:minimum: or more.`
        : $localize`:@@validation.minValueExclusive:Enter more than ${error.params.minimum}:minimum:.`;
    case 'maxValue':
      return error.params.inclusive
        ? $localize`:@@validation.maxValue:Enter ${error.params.maximum}:maximum: or less.`
        : $localize`:@@validation.maxValueExclusive:Enter less than ${error.params.maximum}:maximum:.`;
    case 'invalidEmail':
      return $localize`:@@validation.invalidEmail:Enter a valid email address.`;
    case 'invalidInteger':
      return $localize`:@@validation.invalidInteger:Enter a whole number.`;
    case 'passwordMismatch':
      return $localize`:@@validation.passwordMismatch:The passwords do not match.`;
    case 'termsRequired':
      return $localize`:@@validation.termsRequired:Accept the terms to continue.`;
    case 'emailAlreadyRegistered':
      return $localize`:@@validation.emailAlreadyRegistered:This email address is already registered.`;
    case 'invalid':
      return $localize`:@@validation.invalid:This value is not valid.`;
  }
}
// #endregion formatter

/** For the inspector only. Messages are never looked up by this ID. */
export function translationIdOf(error: ValidationError): string {
  const exclusive = 'inclusive' in error.params && !error.params.inclusive;
  return `validation.${error.code}${exclusive ? 'Exclusive' : ''}`;
}
