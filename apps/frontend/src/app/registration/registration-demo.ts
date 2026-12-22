import { HttpClient } from '@angular/common/http';
import { Service, computed, inject, linkedSignal, signal } from '@angular/core';
import {
  form,
  submit,
  validateHttp,
  validateStandardSchema,
  validateTree,
  type ReadonlyFieldTree,
  type ValidationError as FormError,
} from '@angular/forms/signals';
import {
  EmailAvailabilityResponseSchema,
  RegistrationSchema,
  mapZodIssue,
  type AnyZodIssue,
  type RegistrationInput,
  type ValidationError,
} from '@showcase/contracts';
import { firstValueFrom } from 'rxjs';
import { TraceStore } from '../inspector/trace';
import { formatValidationError } from '../validation/format-validation-error';
import { readRequestFailure } from '../validation/request-failure';

/** An empty number input has no number, so the form model allows `null`. */
export type RegistrationModel = Omit<RegistrationInput, 'age'> & { age: number | null };

export type Stage = 'sync' | 'async' | 'submit';
export type StageStatus =
  | 'bypassed'
  | 'notExecuted'
  | 'pending'
  | 'passed'
  | 'failed'
  | 'unavailable';

export interface StageError {
  stage: Stage;
  error: ValidationError;
  message: string;
}

/** A form error that keeps the structured contract error next to the text. */
interface ContractFormError extends FormError {
  kind: 'async' | 'submit';
  message: string;
  contract: ValidationError;
}

export const EMAIL_CHECK_URL = '/api/validation/email';
export const REGISTRATION_URL = '/api/registration';

const VALID: RegistrationModel = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'only-for-this-demo',
  confirmPassword: 'only-for-this-demo',
  age: 36,
  acceptTerms: true,
};

const EMPTY: RegistrationModel = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  age: null,
  acceptTerms: false,
};

interface Preset {
  model: RegistrationModel;
  sync: boolean;
  async: boolean;
}

const PRESETS = {
  valid: { model: VALID, sync: true, async: true },
  shortPassword: {
    model: { ...VALID, password: 'short', confirmPassword: 'short' },
    sync: true,
    async: true,
  },
  mismatch: { model: { ...VALID, confirmPassword: 'something-else' }, sync: true, async: true },
  existingEmail: { model: { ...VALID, email: 'existing@example.com' }, sync: true, async: true },
  bypassAsync: { model: { ...VALID, email: 'existing@example.com' }, sync: true, async: false },
  bypassBoth: {
    model: { ...EMPTY, name: 'Al', email: 'not-an-email', password: 'short', age: 17 },
    sync: false,
    async: false,
  },
} satisfies Record<string, Preset>;

export type PresetName = keyof typeof PRESETS;

@Service()
export class RegistrationDemo {
  private readonly http = inject(HttpClient);
  private readonly traceStore = inject(TraceStore);

  readonly syncEnabled = signal(true);
  readonly asyncEnabled = signal(true);
  readonly model = signal<RegistrationModel>(VALID);

  /*
   * The server judged one exact payload, so any edit voids its verdict. Native
   * submission errors only clear when their own field changes. A mismatch shown
   * on `confirmPassword` would survive a correction of `password`, and it would
   * also block sending the unchanged form a second time.
   */
  private readonly serverErrors = linkedSignal<RegistrationModel, ValidationError[]>({
    source: this.model,
    computation: () => [],
  });
  private readonly submitOutcome = linkedSignal<RegistrationModel, StageStatus>({
    source: this.model,
    computation: () => 'notExecuted',
  });

  // #region signal-form
  readonly form = form(
    this.model,
    (path) => {
      // Stage 1: the shared schema, unchanged, through Standard Schema.
      validateStandardSchema(path, () => (this.syncEnabled() ? RegistrationSchema : undefined));

      // Stage 2: runs once stage 1 has no complaint about this field.
      validateHttp(path.email, {
        when: ({ value }) => this.asyncEnabled() && value() !== '',
        request: ({ value }) => ({ url: '/api/validation/email', method: 'POST', body: { email: value() } }),
        debounce: 300,
        options: { parse: EmailAvailabilityResponseSchema.parse },
        onSuccess: ({ errors }) => errors.map((error) => toFormError('async', error)),
        onError: (error) => {
          const failure = readRequestFailure(error);
          // An unreachable server says nothing about the input. Stage 3 decides.
          if (failure.kind === 'unavailable') return undefined;
          return failure.errors.map((entry) => toFormError('async', entry));
        },
      });

      // Stage 3: the verdict of the last submission.
      validateTree(path, ({ fieldTreeOf }) =>
        this.serverErrors().map((error) => ({
          ...toFormError('submit', error),
          fieldTree: resolveField(fieldTreeOf(path), error.path),
        })),
      );
    },
    {
      submission: {
        action: () => this.register(),
        onInvalid: () => this.focusFirstError(),
      },
    },
  );
  // #endregion signal-form

  readonly errors = computed(() =>
    this.form()
      .errorSummary()
      .map((error) => toStageError(error, this.model()))
      .filter((error) => error !== undefined),
  );

  readonly syncStatus = computed<StageStatus>(() => {
    if (!this.syncEnabled()) return 'bypassed';
    return this.hasErrors('sync') ? 'failed' : 'passed';
  });

  readonly asyncStatus = computed<StageStatus>(() => {
    const email = this.form.email();
    if (!this.asyncEnabled()) return 'bypassed';
    if (email.pending()) return 'pending';
    if (this.hasErrors('async')) return 'failed';
    if (email.value() === '' || email.invalid()) return 'notExecuted';

    const last = this.traceStore.traces().find((trace) => trace.url === EMAIL_CHECK_URL);
    if (!last) return 'notExecuted';
    return EmailAvailabilityResponseSchema.safeParse(last.response).success
      ? 'passed'
      : 'unavailable';
  });

  readonly submitStatus = this.submitOutcome.asReadonly();

  /** `submit` marks fields as touched and, by default, stops on known errors. */
  submit(): Promise<boolean> {
    this.serverErrors.set([]);
    this.submitOutcome.set('notExecuted');
    return submit(this.form);
  }

  bypassBoth(): void {
    this.syncEnabled.set(false);
    this.asyncEnabled.set(false);
  }

  applyPreset(name: PresetName): void {
    const preset: Preset = PRESETS[name];
    this.syncEnabled.set(preset.sync);
    this.asyncEnabled.set(preset.async);
    this.form().reset({ ...preset.model });
    this.form().markAsTouched();
  }

  reset(): void {
    this.syncEnabled.set(true);
    this.asyncEnabled.set(true);
    this.form().reset({ ...EMPTY });
    this.traceStore.clear();
  }

  private async register(): Promise<undefined> {
    const submitted = this.model();
    let errors: ValidationError[] = [];
    let outcome: StageStatus = 'passed';
    this.submitOutcome.set('pending');

    try {
      await firstValueFrom(this.http.post(REGISTRATION_URL, submitted));
    } catch (error) {
      const failure = readRequestFailure(error);
      outcome = failure.kind === 'rejected' ? 'failed' : 'unavailable';
      if (failure.kind === 'rejected') errors = failure.errors;
    }

    // The form moved on while the request was under way.
    if (this.model() !== submitted) return undefined;
    this.submitOutcome.set(outcome);
    this.serverErrors.set(errors);
    if (errors.length > 0) this.focusFirstError();
    return undefined;
  }

  private focusFirstError(): void {
    this.form().errorSummary()[0]?.fieldTree().focusBoundControl();
  }

  private hasErrors(stage: Stage): boolean {
    return this.errors().some((error) => error.stage === stage);
  }
}

function toFormError(kind: ContractFormError['kind'], contract: ValidationError): ContractFormError {
  return { kind, message: formatValidationError(contract), contract };
}

/** Paths come from the server, so an unknown one falls back to its parent. */
function resolveField(
  root: ReadonlyFieldTree<RegistrationModel>,
  path: ValidationError['path'],
): ReadonlyFieldTree<unknown> {
  let field = root as ReadonlyFieldTree<unknown>;
  for (const key of path) {
    const child = (field as unknown as Record<string | number, typeof field | undefined>)[key];
    if (!child) break;
    field = child;
  }
  return field;
}

function toStageError(error: FormError, model: RegistrationModel): StageError | undefined {
  if (error.kind === 'standardSchema' && 'issue' in error) {
    // Standard Schema types only message and path. At runtime this is Zod's issue.
    const contract = mapZodIssue(error.issue as AnyZodIssue, model);
    return { stage: 'sync', error: contract, message: error.message ?? '' };
  }
  if (error.kind === 'async' || error.kind === 'submit') {
    const { kind, contract, message } = error as ContractFormError;
    return { stage: kind, error: contract, message };
  }
  return undefined;
}
