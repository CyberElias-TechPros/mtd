import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getStateFromPath } from '@react-navigation/core';
import { pathConfig } from './linking.ts';

/**
 * Resolves a path the way the app does, and returns the route names it lands on.
 * `getStateFromPath` returns a nested state; this flattens it to the names a
 * person would see, deepest last.
 */
function resolve(path: string): { names: string[]; params: Record<string, string | undefined> } {
  const state = getStateFromPath(path, pathConfig);
  const names: string[] = [];
  let params: Record<string, string | undefined> = {};
  let route = state?.routes[0] as
    | {
        name: string;
        params?: Record<string, string>;
        state?: { routes: { name: string; params?: Record<string, string> }[] };
      }
    | undefined;

  while (route) {
    names.push(route.name);
    params = { ...params, ...(route.params ?? {}) };
    const nested = route.state?.routes[0];
    route = nested ? { name: nested.name, params: nested.params } : undefined;
  }

  return { names, params };
}

const lands = (path: string) => resolve(path).names.at(-1);

test('the root is Home', () => {
  assert.equal(lands('/'), 'Home');
});

test('each tab has its own URL', () => {
  assert.deepEqual(resolve('/calendar').names, ['Tabs', 'Calendar']);
  assert.deepEqual(resolve('/dates').names, ['Tabs', 'MyDates']);
  assert.deepEqual(resolve('/explore').names, ['Tabs', 'Explore']);
  assert.deepEqual(resolve('/ideas').names, ['Tabs', 'Ideas']);
});

test('an observance keeps its id', () => {
  const { names, params } = resolve('/observance/world-water-day');
  assert.equal(names.at(-1), 'ObservanceDetail');
  assert.equal(params.id, 'world-water-day');
});

test('the in-app policy lives under settings, never at /privacy', () => {
  // /privacy is the static page in the deployment. If the app claimed it, a
  // reload of the in-app copy would serve a different document.
  assert.equal(lands('/settings/privacy'), 'Privacy');
  assert.equal(lands('/privacy'), 'NotFound');
  assert.equal(lands('/terms'), 'NotFound');
});

test('settings is a route of its own', () => {
  assert.equal(lands('/settings'), 'Settings');
});

test('anything else is a not-found, not a silent Home', () => {
  assert.equal(lands('/nope'), 'NotFound');
  assert.equal(lands('/calendar/2026'), 'NotFound');
  assert.equal(lands('/settings/privacy/extra'), 'NotFound');
});

test('a trailing slash resolves the same as no slash', () => {
  assert.equal(lands('/calendar/'), 'Calendar');
  assert.equal(lands('/'), 'Home');
});
