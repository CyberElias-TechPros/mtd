/**
 * Responses, errors and the things a browser needs before it will talk to an API
 * on another origin.
 *
 * Route handlers return plain `Response` objects rather than Next's
 * `NextResponse`, for one reason worth the extra words: the tests import these
 * handlers directly and call them with a `Request`, and a handler that needs the
 * Next runtime to produce a response can only be tested by starting the Next
 * runtime. `Response` is a standard, so the test is the deployment.
 */
import { cookiesAllowedOrigin } from './origins';

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code = 'error') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const BASE_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

/** Echoes the caller's origin when it is one we allow, so credentials can travel. */
function corsHeaders(request?: Request): Record<string, string> {
  if (!request) return {};
  const origin = request.headers.get('origin');
  const allowed = cookiesAllowedOrigin(origin);
  if (!allowed) return {};
  return {
    'access-control-allow-origin': allowed,
    'access-control-allow-credentials': 'true',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'access-control-max-age': '600',
    vary: 'origin',
  };
}

export function json(body: unknown, init: { status?: number; request?: Request; headers?: Record<string, string> } = {}): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { ...BASE_HEADERS, ...corsHeaders(init.request), ...(init.headers ?? {}) },
  });
}

export function noContent(request?: Request): Response {
  return new Response(null, { status: 204, headers: { ...corsHeaders(request) } });
}

/** The preflight a cross-origin fetch sends before it will include a cookie. */
export function preflight(request: Request): Response {
  return noContent(request);
}

export async function readJson<T>(request: Request, limitBytes = 512 * 1024): Promise<T> {
  const text = await request.text();
  if (text.length > limitBytes) throw new HttpError(413, 'That body is larger than this endpoint accepts.', 'too_large');
  if (text.trim().length === 0) throw new HttpError(400, 'A JSON body is required.', 'empty_body');
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(400, 'That body is not JSON.', 'bad_json');
  }
}

/**
 * Wraps a handler so an `HttpError` becomes its status and anything else becomes
 * a 500 that says nothing about the internals.
 */
export async function route(request: Request, handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof HttpError) {
      return json({ error: error.message, code: error.code }, { status: error.status, request });
    }
    console.error('[mtd] unhandled route error', error);
    return json({ error: 'Something went wrong on the server.', code: 'internal' }, { status: 500, request });
  }
}

/**
 * A fixed-window counter in memory.
 *
 * Per instance, not per fleet — which is exactly right for the job it does:
 * stopping one client from making a thousand magic links a second. Anything
 * that must hold across instances (how many links an address gets per hour)
 * lives in the database instead, where it is shared.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    throw new HttpError(429, 'Too many requests. Try again in a minute.', 'rate_limited');
  }
}

/** Test hook: the limiter is global, and a test should not inherit a count. */
export function resetRateLimits(): void {
  buckets.clear();
}
