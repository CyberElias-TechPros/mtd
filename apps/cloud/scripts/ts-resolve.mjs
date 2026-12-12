export async function resolve(specifier, context, next) {
  // The `@/` alias is Next's, and the tests need it too — otherwise a route file
  // cannot be imported outside the bundler it was written for.
  if (specifier.startsWith('@/')) {
    const base = new URL(`../src/${specifier.slice(2)}`, import.meta.url);
    for (const suffix of ['.ts', '/route.ts', '/index.ts']) {
      try {
        return await next(`${base.href}${suffix}`, context);
      } catch {
        // try the next shape
      }
    }
  }

  try {
    return await next(specifier, context);
  } catch (error) {
    const missing = error && error.code === 'ERR_MODULE_NOT_FOUND';
    const relative = specifier.startsWith('./') || specifier.startsWith('../');
    if (!missing || !relative) throw error;
    for (const candidate of [`${specifier}.ts`, `${specifier}/route.ts`, `${specifier}/index.ts`]) {
      try {
        return await next(candidate, context);
      } catch {
        // try the next shape
      }
    }
    throw error;
  }
}
