/**
 * A resolve hook for `node --test`, so the tests can import the app's modules.
 *
 * React Native code is written without file extensions — `import { getStore }
 * from './store'` is what Metro and TypeScript both accept, and what the app
 * uses. Node's ESM resolver is stricter: it wants `./store.ts`, and refuses the
 * bare specifier. That single mismatch made whole modules untestable
 * (`data/appOpens.ts`, `data/personalDatesRepository.ts`), which is a poor
 * reason for a module to have no tests.
 *
 * This hook only fills the gap, and only for relative specifiers that failed to
 * resolve anyway; everything else is handed straight to Node's own resolver.
 *
 * It also makes the *web* store the one the tests see, which is deliberate: the
 * shipping store is chosen by Metro at build time, and `sqliteStore.test.ts`
 * covers it explicitly against a real SQLite engine.
 */
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (error) {
    const missing = error && error.code === 'ERR_MODULE_NOT_FOUND';
    const relative = specifier.startsWith('./') || specifier.startsWith('../');
    if (!missing || !relative) throw error;

    for (const candidate of [`${specifier}.ts`, `${specifier}/index.ts`]) {
      try {
        return await next(candidate, context);
      } catch {
        // Try the next shape, then rethrow the original error.
      }
    }
    throw error;
  }
}
