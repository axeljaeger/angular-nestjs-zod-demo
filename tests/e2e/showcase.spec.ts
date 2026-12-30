import { expect, test, type Page, type Request } from '@playwright/test';

// Set by scripts/verify-constraint-change.mjs, which rebuilds with another limit.
const minimum = process.env['EXPECTED_PASSWORD_MIN'] ?? '8';

const TEXTS = {
  en: {
    minLength: `Enter at least ${minimum} characters.`,
    taken: 'This email address is already registered.',
    mismatch: 'The passwords do not match.',
    accepted: 'The server accepted this registration. Nothing was stored.',
    submit: 'Register',
  },
  de: {
    minLength: `Gib mindestens ${minimum} Zeichen ein.`,
    taken: 'Diese E-Mail-Adresse ist bereits registriert.',
    mismatch: 'Die Passwörter stimmen nicht überein.',
    accepted: 'Der Server hat diese Registrierung angenommen. Es wurde nichts gespeichert.',
    submit: 'Registrieren',
  },
} as const;

function recordApiCalls(page: Page): Request[] {
  const calls: Request[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/api/')) calls.push(request);
  });
  return calls;
}

const preset = (page: Page, name: string) => page.locator(`[data-preset="${name}"]`).click();
const stage = (page: Page, name: 'sync' | 'async' | 'submit') => page.getByTestId(`stage-${name}`);
const errorsOf = (page: Page, field: string) => page.locator(`#${field}-errors`);

for (const locale of ['en', 'de'] as const) {
  const text = TEXTS[locale];

  test.describe(`locale ${locale}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/?locale=${locale}`);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(stage(page, 'async')).toHaveAttribute('data-status', 'passed');
    });

    test('A: a short password fails at once, without a request', async ({ page }) => {
      const calls = recordApiCalls(page);
      await page.locator('#password').fill('short');
      await expect(errorsOf(page, 'password')).toHaveText(text.minLength);
      await expect(stage(page, 'sync')).toHaveAttribute('data-status', 'failed');
      await page.waitForTimeout(500);
      expect(calls).toHaveLength(0);
    });

    test('B: a taken address is pending, then rejected by the server', async ({ page }) => {
      await page.route('**/api/validation/email', async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        await route.continue();
      });
      await page.locator('#email').fill('existing@example.com');
      await expect(stage(page, 'async')).toHaveAttribute('data-status', 'pending');
      await expect(errorsOf(page, 'email')).toHaveText(text.taken);
      await expect(stage(page, 'async')).toHaveAttribute('data-status', 'failed');
    });

    test('C: with both stages off, the server rejects the same input the same way', async ({
      page,
    }) => {
      await preset(page, 'shortPassword');
      const local = await page.getByTestId('errors').locator('li').innerText();

      await page.getByRole('switch').nth(0).uncheck();
      await page.getByRole('switch').nth(1).uncheck();
      await expect(page.getByTestId('errors')).toHaveCount(0);

      const answer = page.waitForResponse('**/api/registration');
      await page.getByRole('button', { name: text.submit, exact: true }).click();
      const response = await answer;
      expect(response.status()).toBe(400);
      expect(response.request().postDataJSON().password).toBe('short');
      expect(await response.json()).toEqual({
        code: 'VALIDATION_FAILED',
        errors: [{ code: 'minLength', path: ['password'], params: { minimum: Number(minimum) } }],
      });

      await expect(errorsOf(page, 'password')).toHaveText(text.minLength);
      const remote = await page.getByTestId('errors').locator('li').innerText();
      expect(remote.replace(/\d/, '#')).toBe(local.replace(/\d/, '#'));
      await expect(stage(page, 'sync')).toHaveAttribute('data-status', 'bypassed');
      await expect(stage(page, 'async')).toHaveAttribute('data-status', 'bypassed');
      await expect(stage(page, 'submit')).toHaveAttribute('data-status', 'failed');

      // Both stages now agree. The inspector lists both, the field says it once.
      await page.getByRole('switch').nth(0).check();
      await expect(page.getByTestId('errors').locator('li')).toHaveCount(2);
      await expect(errorsOf(page, 'password')).toHaveText(text.minLength);
    });

    test('D: with stage 2 off, the taken address is rejected on submit', async ({ page }) => {
      await preset(page, 'bypassAsync');
      await expect(stage(page, 'sync')).toHaveAttribute('data-status', 'passed');
      await page.getByRole('button', { name: text.submit, exact: true }).click();
      await expect(errorsOf(page, 'email')).toHaveText(text.taken);
      await expect(page.locator('#email')).toBeFocused();

      await page.locator('#name').fill('Grace Hopper');
      await expect(errorsOf(page, 'email')).toHaveText('');
    });

    test('F: different passwords are reported locally and remotely', async ({ page }) => {
      await preset(page, 'mismatch');
      await expect(errorsOf(page, 'confirmPassword')).toHaveText(text.mismatch);
      await page.getByRole('switch').nth(0).uncheck();
      await expect(errorsOf(page, 'confirmPassword')).toHaveText('');
      await page.getByRole('button', { name: text.submit, exact: true }).click();
      await expect(errorsOf(page, 'confirmPassword')).toHaveText(text.mismatch);
    });

    test('H: a valid registration succeeds', async ({ page }) => {
      await page.getByRole('button', { name: text.submit, exact: true }).click();
      await expect(page.getByTestId('outcome')).toHaveText(text.accepted);
      await expect(stage(page, 'submit')).toHaveAttribute('data-status', 'passed');
    });
  });
}

test('G: the locale switch translates the same build', async ({ page }) => {
  await page.goto('/');
  await preset(page, 'shortPassword');
  await expect(errorsOf(page, 'password')).toHaveText(TEXTS.en.minLength);
  await page.getByRole('link', { name: 'Deutsch' }).click();
  await expect(page).toHaveURL(/\?locale=de$/);
  await preset(page, 'shortPassword');
  await expect(errorsOf(page, 'password')).toHaveText(TEXTS.de.minLength);
});

test('marks invalid fields through the status classes of Signal Forms', async ({ page }) => {
  await page.goto('/');
  const password = page.locator('#password');
  const borderColor = () => password.evaluate((input) => getComputedStyle(input).borderColor);
  const neutral = await borderColor();

  // Invalid, but untouched: an empty form does not start out red.
  await page.getByRole('button', { name: 'Clear form' }).click();
  await expect(password).toHaveClass(/ng-invalid/);
  expect(await borderColor()).toBe(neutral);

  await password.fill('short');
  await expect(password).toHaveClass(/ng-dirty/);
  expect(await borderColor()).not.toBe(neutral);

  await password.fill('only-for-this-demo');
  await expect(password).toHaveClass(/ng-valid/);
  expect(await borderColor()).toBe(neutral);

  // Errors from the server count as well.
  await preset(page, 'existingEmail');
  await expect(page.locator('#email')).toHaveClass(/ng-invalid/);
});

test('sends the same data again after a rejection, by click and by Enter', async ({ page }) => {
  // Enter does nothing while a submission is under way, so wait for each answer.
  const answered = page
    .getByTestId('traces')
    .locator('li', { hasText: '/api/registration' })
    .locator('[data-state="answered"]');
  const button = page.getByRole('button', { name: 'Register', exact: true });
  const expectRejections = async (count: number) => {
    await expect(answered).toHaveCount(count);
    await expect(button).toBeEnabled();
    await expect(errorsOf(page, 'email')).toHaveText(TEXTS.en.taken);
  };

  await page.goto('/');
  await preset(page, 'bypassAsync');
  await button.click();
  await expectRejections(1);
  await button.click();
  await expectRejections(2);
  await page.locator('#email').press('Enter');
  await expectRejections(3);
});

test('I: a network failure is not presented as invalid input', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort());
  await page.goto('/');
  await expect(stage(page, 'async')).toHaveAttribute('data-status', 'unavailable');
  await expect(page.getByTestId('async-unavailable')).toBeVisible();
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(stage(page, 'submit')).toHaveAttribute('data-status', 'unavailable');
  await expect(page.getByTestId('errors')).toHaveCount(0);
});

test('shows requests without passwords', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  const trace = page.getByTestId('traces').locator('li').first();
  await trace.locator('summary').click();
  await expect(trace).toContainText('/api/registration');
  await expect(trace).toContainText('"password": "[redacted]"');
  await expect(page.locator('body')).not.toContainText('only-for-this-demo');
});

test('has no horizontal overflow on a phone and no console errors', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/?locale=de');
  await expect(stage(page, 'async')).toHaveAttribute('data-status', 'passed');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  expect(problems).toEqual([]);
});
