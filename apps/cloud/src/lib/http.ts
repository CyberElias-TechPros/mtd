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
  const started = Date.now();
  // The path without its query string: query strings carry the cron secret and
  // unsubscribe tokens, and a log that records them is a log that leaks them.
  let routeName = 'unknown';
  let method = 'GET';
  try {
    const url = new URL(request.url);
    routeName = url.pathname;
    method = request.method;
  } catch {
    // A request whose URL cannot be parsed is still worth answering.
  }

  let response: Response;
  try {
    response = await handler();
  } catch (error) {
    if (error instanceof HttpError) {
      response = json({ error: error.message, code: error.code }, { status: error.status, request });
    } else {
      response = json({ error: 'Something went wrong on the server.', code: 'internal' }, { status: 500, request });
      log({ method, route: routeName, status: 500, ms: Date.now() - started, error: String(error) });
      return response;
    }
  }

  // One line per request, structured, no personal data. Without this a 500 in
  // production is a stack trace with no way to say which call produced it.
  log({ method, route: routeName, status: response.status, ms: Date.now() - started });
  return response;
}

/**
 * A log line, as JSON, on one line.
 *
 * `console.error` with an Error object was the only observability this server
 * had, and it printed a stack with no route, no status and no duration — enough
 * to know something broke, not enough to know what.
 */
function log(entry: Record<string, unknown>): void {
  console.log(JSON.stringify({ at: new Date().toISOString(), ...entry }));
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

/**
 * The caller's address, as far as the platform will vouch for it.
 *
 * It exists only to key a rate limit, so the one property that matters is that
 * the caller cannot choose it. On Vercel it cannot: the edge *overwrites*
 * `x-forwarded-for` with the address that connected to it and explicitly does
 * not forward an outside value, which is why the first entry is the right one
 * here and the wrong one almost everywhere else. One function, one comment, so
 * that nobody has to rediscover which is which.
 *
 * What is deliberately *not* read:
 *
 *  - **`cf-connecting-ip`.** If Cloudflare is ever put in front of this
 *    deployment, `x-forwarded-for` becomes the Cloudflare edge's address and
 *    everyone behind that edge shares one bucket — `cf-connecting-ip` would look
 *    like the obvious fix. It is not: the origin is reachable directly on Hobby,
 *    so anyone can send that header and mint a fresh bucket per request. What
 *    actually bounds magic-link abuse is the per-address limit in the database;
 *    this counter only has to stop one script from fanning out. The proxy stays
 *    grey-cloud for this reason as well as the others in `docs/11-server.md`.
 *  - **Geo, ASN, anything else about the caller.** Nothing here needs it.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const real = request.headers.get('x-real-ip')?.trim();
  return forwarded || real || 'unknown';
}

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
