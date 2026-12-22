import {
  HttpErrorResponse,
  HttpResponse,
  type HttpInterceptorFn,
} from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { finalize, tap } from 'rxjs';
import { sanitize } from './sanitize';

export interface Trace {
  id: number;
  method: string;
  url: string;
  state: 'pending' | 'cancelled' | 'answered' | 'unreachable';
  status?: number;
  durationMs?: number;
  request: unknown;
  response?: unknown;
}

const MAX_TRACES = 6;

/** What really went over the wire, newest first, without secrets. */
@Service()
export class TraceStore {
  private nextId = 1;
  private readonly entries = signal<readonly Trace[]>([]);
  readonly traces = this.entries.asReadonly();

  start(method: string, url: string, body: unknown): number {
    const id = this.nextId++;
    const trace: Trace = { id, method, url, state: 'pending', request: sanitize(body) };
    this.entries.update((traces) => [trace, ...traces].slice(0, MAX_TRACES));
    return id;
  }

  finish(id: number, result: Pick<Trace, 'state' | 'status' | 'durationMs' | 'response'>): void {
    this.entries.update((traces) =>
      traces.map((trace) => (trace.id === id ? { ...trace, ...result } : trace)),
    );
  }

  clear(): void {
    this.entries.set([]);
  }
}

export const traceInterceptor: HttpInterceptorFn = (request, next) => {
  const store = inject(TraceStore);
  const started = performance.now();
  const id = store.start(request.method, request.url, request.body);
  let settled = false;

  const finish = (state: Trace['state'], status?: number, body?: unknown) => {
    settled = true;
    const durationMs = performance.now() - started;
    store.finish(id, { state, status, durationMs, response: sanitize(body) });
  };

  return next(request).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) finish('answered', event.status, event.body);
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status > 0) {
          finish('answered', error.status, error.error);
        } else {
          finish('unreachable');
        }
      },
    }),
    finalize(() => {
      if (!settled) finish('cancelled');
    }),
  );
};
