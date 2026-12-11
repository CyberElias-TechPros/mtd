/**
 * Registers the TypeScript-aware resolve hook used by `node --test`.
 * Loaded with `--import`, before any test file is evaluated.
 */
import { register } from 'node:module';

register('./ts-resolve.mjs', import.meta.url);
