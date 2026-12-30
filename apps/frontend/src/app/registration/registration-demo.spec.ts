import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { submit } from '@angular/forms/signals';
import { CONSTRAINTS } from '@showcase/contracts';
import { TraceStore, traceInterceptor } from '../inspector/trace';
import { installLocalizedZodMessages } from '../validation/localized-zod-messages';
import { EMAIL_CHECK_URL, REGISTRATION_URL, RegistrationDemo } from './registration-demo';

const taken = { code: 'emailAlreadyRegistered', path: ['email'], params: {} };
const free = { available: true, errors: [] };

describe('RegistrationDemo', () => {
  let demo: RegistrationDemo;
  let http: HttpTestingController;

  beforeAll(() => installLocalizedZodMessages());

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([traceInterceptor])), provideHttpClientTesting()],
    });
    demo = TestBed.inject(RegistrationDemo);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.useRealTimers());

  const settle = async (ms = 0) => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(ms);
    TestBed.tick();
  };
  // What the submit button and [formRoot] do. The browser tests use the real ones.
  const submitForm = () => {
    demo.clearVerdict();
    return submit(demo.form);
  };
  const codes = () => demo.errors().map(({ stage, error }) => `${stage}:${error.code}`);
  const answerEmailCheck = async (body: object) => {
    http.expectOne(EMAIL_CHECK_URL).flush(body);
    await settle();
  };

  it('stage 1 reports schema errors at once and without a request', async () => {
    demo.applyPreset('shortPassword');
    expect(codes()).toEqual(['sync:minLength']);
    expect(demo.form.password().errors()[0]!.message).toBe(
      `Enter at least ${CONSTRAINTS.password.min} characters.`,
    );
    expect(demo.syncStatus()).toBe('failed');
    http.expectNone(() => true);
  });

  it('stage 1 treats an empty number input as missing', () => {
    demo.model.update((model) => ({ ...model, age: null }));
    expect(codes()).toEqual(['sync:required']);
  });

  it('stage 2 debounces, shows pending and rejects a taken address', async () => {
    // The first value is checked at once. Later ones wait for a pause.
    await settle();
    await answerEmailCheck(free);

    demo.applyPreset('existingEmail');
    await settle(299);
    http.expectNone(EMAIL_CHECK_URL);
    expect(demo.asyncStatus()).toBe('pending');

    await settle(1);
    await answerEmailCheck({ available: false, errors: [taken] });
    expect(codes()).toEqual(['async:emailAlreadyRegistered']);
    expect(demo.asyncStatus()).toBe('failed');
  });

  it('stage 2 waits for a locally valid address', async () => {
    demo.model.update((model) => ({ ...model, email: 'nope' }));
    await settle(500);
    http.expectNone(EMAIL_CHECK_URL);
    expect(demo.asyncStatus()).toBe('notExecuted');
  });

  it('stage 2 cancels a check when the address changes', async () => {
    demo.applyPreset('existingEmail');
    await settle(300);
    const stale = http.expectOne(EMAIL_CHECK_URL);

    demo.model.update((model) => ({ ...model, email: 'new@example.com' }));
    await settle(300);
    expect(stale.cancelled).toBe(true);
    await answerEmailCheck(free);

    expect(codes()).toEqual([]);
    expect(demo.asyncStatus()).toBe('passed');
    expect(TestBed.inject(TraceStore).traces().map((trace) => trace.state)).toEqual([
      'answered',
      'cancelled',
    ]);
  });

  it('stage 2 does not blame the input for a network failure', async () => {
    demo.applyPreset('valid');
    await settle(300);
    http.expectOne(EMAIL_CHECK_URL).error(new ProgressEvent('error'));
    await settle();
    expect(demo.asyncStatus()).toBe('unavailable');
    expect(demo.form().valid()).toBe(true);
  });

  it('does not submit while stage 1 fails', async () => {
    demo.applyPreset('mismatch');
    expect(await submitForm()).toBe(false);
    http.expectNone(REGISTRATION_URL);
    expect(demo.submitStatus()).toBe('notExecuted');
  });

  it('sends the raw invalid model when both stages are bypassed', async () => {
    demo.applyPreset('bypassBoth');
    expect(codes()).toEqual([]);

    const submitted = submitForm();
    const request = http.expectOne(REGISTRATION_URL);
    expect(request.request.body).toEqual(demo.model());
    expect(demo.submitStatus()).toBe('pending');
    request.flush(
      {
        code: 'VALIDATION_FAILED',
        errors: [
          { code: 'minLength', path: ['password'], params: { minimum: 8 } },
          { code: 'invalid', path: ['notAField'], params: {} },
        ],
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await submitted;
    expect(codes().sort()).toEqual(['submit:invalid', 'submit:minLength']);
    expect(demo.form.password().errors()[0]!.message).toBe('Enter at least 8 characters.');
  });

  it('drops server errors on any edit and allows sending the same data again', async () => {
    demo.applyPreset('bypassBoth');
    const reject = async () => {
      const submitted = submitForm();
      http.expectOne(REGISTRATION_URL).flush(
        {
          code: 'VALIDATION_FAILED',
          errors: [{ code: 'passwordMismatch', path: ['confirmPassword'], params: {} }],
        },
        { status: 400, statusText: 'Bad Request' },
      );
      await submitted;
    };
    await reject();
    await reject();
    expect(codes()).toEqual(['submit:passwordMismatch']);

    demo.form.password().value.set('corrected');
    expect(codes()).toEqual([]);
    expect(demo.submitStatus()).toBe('notExecuted');
  });

  it('ignores a server verdict for data that has changed meanwhile', async () => {
    demo.applyPreset('bypassBoth');
    const submitted = submitForm();
    demo.model.update((model) => ({ ...model, name: 'Changed' }));
    http
      .expectOne(REGISTRATION_URL)
      .flush({ code: 'VALIDATION_FAILED', errors: [taken] }, { status: 409, statusText: 'Conflict' });
    await submitted;
    expect(codes()).toEqual([]);
    expect(demo.submitStatus()).toBe('notExecuted');
  });

  it('separates server failures from rejected input', async () => {
    demo.applyPreset('bypassBoth');
    const submitted = submitForm();
    http.expectOne(REGISTRATION_URL).flush('boom', { status: 500, statusText: 'Server Error' });
    await submitted;
    expect(demo.submitStatus()).toBe('unavailable');
    expect(codes()).toEqual([]);
  });

  it('never keeps passwords in the trace', async () => {
    demo.applyPreset('bypassBoth');
    void submitForm();
    http.expectOne(REGISTRATION_URL);
    expect(TestBed.inject(TraceStore).traces()[0]!.request).toMatchObject({
      name: 'Al',
      password: '[redacted]',
      confirmPassword: '[redacted]',
    });
  });
});
