import 'reflect-metadata';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { CONSTRAINTS } from '@showcase/contracts';
import { createApp } from '../dist/create-app.js';
import { serveFrontend } from '../dist/static-frontend.js';

// These tests run the compiled output, which also proves decorator metadata
// and workspace imports work in plain Node.
let app: Awaited<ReturnType<typeof createApp>>;
let base: string;
let assets: string;

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'p'.repeat(CONSTRAINTS.password.min),
  confirmPassword: 'p'.repeat(CONSTRAINTS.password.min),
  age: 36,
  acceptTerms: true,
};

before(async () => {
  assets = await mkdtemp(join(tmpdir(), 'showcase-'));
  await writeFile(join(assets, 'index.html'), '<title>spa</title>');
  await writeFile(join(assets, 'main.js'), 'export {};');
  app = await createApp();
  assert.equal(serveFrontend(app, assets), true);
  await app.listen(0, '127.0.0.1');
  base = await app.getUrl();
});

after(async () => {
  await app.close();
  await rm(assets, { recursive: true });
});

async function post(path: string, body: unknown) {
  const response = await fetch(base + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

const failed = (...errors: unknown[]) => ({ code: 'VALIDATION_FAILED', errors });
const taken = { code: 'emailAlreadyRegistered', path: ['email'], params: {} };

describe('GET /api/health', () => {
  it('is ok', async () => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });
});

describe('POST /api/validation/email', () => {
  it('answers 200 for available and for taken addresses', async () => {
    assert.deepEqual(await post('/api/validation/email', { email: 'new@example.com' }), {
      status: 200,
      body: { available: true, errors: [] },
    });
    for (const email of ['existing@example.com', 'Existing@Example.com']) {
      assert.deepEqual(await post('/api/validation/email', { email }), {
        status: 200,
        body: { available: false, errors: [taken] },
      });
    }
  });

  it('rejects an invalid address', async () => {
    assert.deepEqual(await post('/api/validation/email', { email: 'nope' }), {
      status: 400,
      body: failed({ code: 'invalidEmail', path: ['email'], params: {} }),
    });
  });
});

describe('POST /api/registration', () => {
  it('accepts a valid registration without echoing it', async () => {
    assert.deepEqual(await post('/api/registration', valid), {
      status: 200,
      body: { status: 'accepted' },
    });
  });

  it('enforces the shared schema', async () => {
    const result = await post('/api/registration', {
      ...valid,
      password: 'short',
      age: null,
      acceptTerms: false,
    });
    assert.deepEqual(result, {
      status: 400,
      body: failed(
        {
          code: 'minLength',
          path: ['password'],
          params: { minimum: CONSTRAINTS.password.min },
        },
        { code: 'required', path: ['age'], params: {} },
        { code: 'passwordMismatch', path: ['confirmPassword'], params: {} },
        { code: 'termsRequired', path: ['acceptTerms'], params: {} },
      ),
    });
  });

  it('reports missing fields and a missing body', async () => {
    const { body } = await post('/api/registration', {});
    assert.deepEqual(
      (body['errors'] as { code: string }[]).map((error) => error.code),
      Array(6).fill('required'),
    );
    const empty = await fetch(`${base}/api/registration`, { method: 'POST' });
    assert.equal(empty.status, 400);
    assert.deepEqual(await empty.json(), failed({ code: 'required', path: [], params: {} }));
  });

  it('repeats the business rule', async () => {
    assert.deepEqual(await post('/api/registration', { ...valid, email: 'existing@example.com' }), {
      status: 409,
      body: failed(taken),
    });
  });
});

describe('requests that are not validation failures', () => {
  it('rejects malformed JSON without quoting it', async () => {
    assert.deepEqual(await post('/api/registration', '{"password": hunter2'), {
      status: 400,
      body: { code: 'MALFORMED_REQUEST' },
    });
  });

  it('limits the body size', async () => {
    assert.deepEqual(await post('/api/registration', { name: 'x'.repeat(20_000) }), {
      status: 413,
      body: { code: 'PAYLOAD_TOO_LARGE' },
    });
  });

  it('answers unknown API routes as API errors', async () => {
    for (const path of ['/api', '/api/unknown']) {
      const response = await fetch(base + path);
      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { code: 'NOT_FOUND' });
    }
  });
});

describe('static frontend', () => {
  it('serves files and falls back to index.html for pages only', async () => {
    const get = async (path: string) => {
      const response = await fetch(base + path);
      return [response.status, response.headers.get('content-type')?.split(';')[0]];
    };
    assert.deepEqual(await get('/'), [200, 'text/html']);
    assert.deepEqual(await get('/some/page?locale=de'), [200, 'text/html']);
    assert.deepEqual(await get('/main.js'), [200, 'text/javascript']);
    assert.equal((await get('/missing.js'))[0], 404);
  });
});
