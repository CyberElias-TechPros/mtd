import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  ONBOARDING_VERSION,
  firstRunVerdict,
  isOnboardingDone,
  onboardingFlagKey,
  onboardingFlagValue,
} from './firstRun.ts';

test('a fresh install with nothing stored is shown the flow', () => {
  assert.equal(firstRunVerdict(null, false), 'onboarding');
  assert.equal(firstRunVerdict(undefined, false), 'onboarding');
  assert.equal(firstRunVerdict('', false), 'onboarding');
  assert.equal(firstRunVerdict('0', false), 'onboarding');
  assert.equal(firstRunVerdict('nonsense', false), 'onboarding');
});

test('finishing writes a flag that is read back as done', () => {
  assert.equal(onboardingFlagKey(), `onboarding_v${ONBOARDING_VERSION}`);
  assert.equal(onboardingFlagValue(), '1');
  assert.equal(isOnboardingDone(onboardingFlagValue()), true);
  assert.equal(firstRunVerdict(onboardingFlagValue(), false), 'app');
});

test('skipping is finishing: one flag, not two', () => {
  // There is one flag on purpose. A separate "skipped" state would exist only to
  // ask again later, and asking again is the thing this flag prevents.
  assert.equal(isOnboardingDone(onboardingFlagValue()), true);
  assert.ok(!onboardingFlagKey().includes('skip'));
});

test('an existing user is never interrupted, flag or no flag', () => {
  assert.equal(firstRunVerdict(null, true), 'app');
  assert.equal(firstRunVerdict('', true), 'app');
});

test('a flag from a newer build is honoured, not overwritten', () => {
  assert.equal(firstRunVerdict('2', false), 'app');
  assert.equal(firstRunVerdict('99', false), 'app');
  assert.equal(firstRunVerdict(' true ', false), 'app');
});

test('a version written as a float is still a version', () => {
  assert.equal(firstRunVerdict('1.0', false), 'app');
  assert.equal(firstRunVerdict('0.9', false), 'onboarding');
});
