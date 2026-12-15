/**
 * Who is allowed to call this API with a cookie.
 *
 * An allow-list, parsed once, defaulting to the app itself. `*` is never a valid
 * answer: `Access-Control-Allow-Origin: *` with credentials is refused by every
 * browser anyway, and pretending otherwise hides the bug until production.
 */
const DEFAULT_ORIGINS = ['https://mtd.name.ng'];

export function allowedOrigins(): string[] {
  const configured = process.env.ALLOWED_ORIGINS;
  if (!configured) return DEFAULT_ORIGINS;
  return configured
    .split(',')
    .map((value) => value.trim())
    .filter((value) => value.length > 0 && value !== '*');
}

/** Returns the origin to echo back, or null when the caller is not on the list. */
export function cookiesAllowedOrigin(origin: string | null): string | null {
  if (!origin) return null;
  return allowedOrigins().includes(origin) ? origin : null;
}
