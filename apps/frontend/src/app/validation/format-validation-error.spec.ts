import { clearTranslations, loadTranslations } from '@angular/localize';
import { ValidationErrorSchema, mapZodError, type ValidationError } from '@showcase/contracts';
import * as z from 'zod';
import de from '../../locale/messages.de.json';
import en from '../../locale/messages.en.json';
import { formatValidationError, translationIdOf } from './format-validation-error';
import { installLocalizedZodMessages } from './localized-zod-messages';

const bounds = { minimum: 7, maximum: 9 };
const params: Record<string, object> = {
  minValue: { ...bounds, inclusive: true },
  maxValue: { ...bounds, inclusive: true },
  invalidType: { expected: 'string' },
};
const errors = [
  ...ValidationErrorSchema.options.map(({ shape }) => {
    const code = shape.code.value;
    return { code, path: [], params: params[code] ?? bounds };
  }),
  { code: 'minValue', path: [], params: { ...bounds, inclusive: false } },
  { code: 'maxValue', path: [], params: { ...bounds, inclusive: false } },
] as ValidationError[];

const fill = (text: string) => text.replace('{$minimum}', '7').replace('{$maximum}', '9');

describe('formatValidationError', () => {
  afterEach(() => clearTranslations());

  it('has a source and a German text for every code', () => {
    const format = () => errors.map(formatValidationError);
    const expected = (catalog: Record<string, string>) =>
      errors.map((error) => fill(catalog[translationIdOf(error)]!));

    expect(format()).toEqual(expected(en.translations));
    loadTranslations(de.translations);
    expect(format()).toEqual(expected(de.translations));
  });

  it('gives Zod the same text the server error gets', () => {
    installLocalizedZodMessages();
    loadTranslations(de.translations);
    try {
      const result = z.string().min(12).safeParse('short');
      const [fromServer] = mapZodError(result.error!, 'short');
      expect(result.error!.issues[0]!.message).toBe('Gib mindestens 12 Zeichen ein.');
      expect(formatValidationError(fromServer!)).toBe('Gib mindestens 12 Zeichen ein.');
    } finally {
      z.config({ customError: undefined });
    }
  });
});
