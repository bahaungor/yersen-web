import { sessionId } from './session.ts';

const TIMEOUT_MS = 10_000; // default time limit per call

// every failed call, to any server, throws this
//   status     HTTP status, or 0 = no answer (offline, blocked, timeout)
//   requestId  Server's X-Request-Id: the same id is in its logs (null if none)
//   code       Server's public error code, e.g. 'NAME_REQUIRED' (null if none)
export class HttpError extends Error {
  status: number;
  requestId: string | null;
  code: string | null;
  constructor(
    message: string,
    {
      status = 0,
      requestId = null,
      code = null,
    }: { status?: number; requestId?: string | null; code?: string | null } = {},
  ) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.requestId = requestId;
    this.code = code;
  }
}

// true = Server wrote this message for users (it has code). Show error.message
export const isUserError = (e: unknown): boolean => e instanceof HttpError && e.code !== null;

// Text to show a user when a call failed:
// The server's own message if it wrote one for users, otherwise your fallback
export const userMessage = (error: Error, fallback: string) =>
  isUserError(error) ? error.message : fallback;

type Options = RequestInit & {
  json?: unknown;   // request body, sent as JSON
  timeout?: number; // ms, default 10s
};

// Makes the call function for ONE server. base = Path its requests start with
const createClient =
  (base: string) =>
  async <T = unknown>(
    path: `/${string}`,
    { json, timeout = TIMEOUT_MS, ...init }: Options = {},
  ): Promise<T> => {

    const headers = new Headers(init.headers);

    // ties a user's requests together in logs, never auth
    headers.set('X-Session-Id', sessionId);

    if (json !== undefined) {
      headers.set('Content-Type', 'application/json');
      init.body = JSON.stringify(json);
    }

    const timer = AbortSignal.timeout(timeout);
    const signal = init.signal ? AbortSignal.any([timer, init.signal]) : timer;

    // built OUTSIDE the try: a coding mistake here
    // (e.g. GET with a body) shows up as the bug it is
    const req = new Request(`${base}${path}`, { ...init, headers, signal });

    let res: Response, text: string;

    try {
      res = await fetch(req);
      text = await res.text();
    } catch (err) {
      // Cancelled on purpose (e.g. left the page): not a failure
      if (init.signal?.aborted) throw err;
      throw new HttpError(timer.aborted ? 'Request timed out' : 'Network error');
    }

    // Success: the parsed JSON, or null when there's no body (e.g. 204).
    // Success that isn't JSON throws SyntaxError on purpose: that's server bug
    if (res.ok) return (text ? JSON.parse(text) : null) as T;

    let body: { message?: string; code?: string } | undefined;
    try {
      body = JSON.parse(text);
    } catch {
      // an HTML error page (e.g. from nginx): fall back to the status
    }

    // Tell the app "not logged in" (lib/auth.ts listens if you use real login).
    // An event, so this file knows nothing about login. `?.` = safe in Node
    if (res.status === 401) globalThis.dispatchEvent?.(new Event('http:401'));

    throw new HttpError(body?.message || `Request failed (${res.status})`, {
      status: res.status,
      requestId: res.headers.get('X-Request-Id'),
      code: body?.code,
    });
  };

// One line per server. Usage: api<Vehicle[]>('/vehicles')
export const api = createClient('/api/v1'); // API Versioning Also Done Here
// export const auth = createClient('/auth/v1');
// export const payment = createClient('/payment/v1');
