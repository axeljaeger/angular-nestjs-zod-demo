import 'reflect-metadata';
import { fileURLToPath } from 'node:url';
import { createApp } from './create-app.js';
import { serveFrontend } from './static-frontend.js';

const port = Number(process.env['PORT'] ?? 3000);
const host = process.env['HOST'] ?? '127.0.0.1';
const frontend = fileURLToPath(new URL('../../frontend/dist/browser', import.meta.url));

const app = await createApp();
app.enableShutdownHooks();
const servesFrontend = process.env['API_ONLY'] !== '1' && serveFrontend(app, frontend);
await app.listen(port, host);

const url = `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`;
console.log(servesFrontend ? `App and API: ${url}` : `API: ${url}/api/health`);
