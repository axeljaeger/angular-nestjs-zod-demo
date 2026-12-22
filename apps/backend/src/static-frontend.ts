import type { NestExpressApplication } from '@nestjs/platform-express';
import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';

interface PageRequest {
  method: string;
  path: string;
}

interface PageResponse {
  sendFile(path: string): void;
}

/**
 * Serves the compiled Angular app next to the API. Unknown API routes and
 * missing files such as /old-chunk.js still reach Nest and end as 404.
 */
export function serveFrontend(app: NestExpressApplication, directory: string): boolean {
  const index = join(directory, 'index.html');
  if (!existsSync(index)) return false;

  app.useStaticAssets(directory);
  app.use((request: PageRequest, response: PageResponse, next: () => void) => {
    const isPage =
      request.method === 'GET' && !/^\/api(\/|$)/.test(request.path) && !extname(request.path);
    if (isPage) response.sendFile(index);
    else next();
  });
  return true;
}
