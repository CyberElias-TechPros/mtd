/**
 * Registers the resolve hook used by `node --test`.
 *
 * The server is written with extensionless relative imports (`./db`), which is
 * what TypeScript and Next both accept. Node's resolver wants `./db.ts`, and
 * refuses the bare specifier — so the tests could not import the modules they
 * exist to test. The hook fills that single gap and hands everything else to
 * Node.
 */
import { register } from 'node:module';

register('./ts-resolve.mjs', import.meta.url);
