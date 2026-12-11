import assert from 'node:assert/strict';
import { test } from 'node:test';
import { IosAuthorizationStatus } from 'expo-notifications/build/NotificationPermissions.types.js';
import {
  IOS_STATUS_AUTHORIZED,
  IOS_STATUS_DENIED,
  IOS_STATUS_EPHEMERAL,
  IOS_STATUS_NOT_DETERMINED,
  IOS_STATUS_PROVISIONAL,
  mapPermissionStatus,
  promptIsAvailable,
} from './permissionStatus.ts';

test('the iOS status constants match the SDK enum', () => {
  assert.equal(IOS_STATUS_NOT_DETERMINED, IosAuthorizationStatus.NOT_DETERMINED);
  assert.equal(IOS_STATUS_DENIED, IosAuthorizationStatus.DENIED);
  assert.equal(IOS_STATUS_AUTHORIZED, IosAuthorizationStatus.AUTHORIZED);
  assert.equal(IOS_STATUS_PROVISIONAL, IosAuthorizationStatus.PROVISIONAL);
  assert.equal(IOS_STATUS_EPHEMERAL, IosAuthorizationStatus.EPHEMERAL);
});

test('provisional and ephemeral authorisation deliver, so they are granted', () => {
  assert.equal(mapPermissionStatus('undetermined', IOS_STATUS_PROVISIONAL), 'granted');
  assert.equal(mapPermissionStatus('undetermined', IOS_STATUS_EPHEMERAL), 'granted');
  assert.equal(mapPermissionStatus('undetermined', IOS_STATUS_AUTHORIZED), 'granted');
});

test('denied stays denied, and an unanswered prompt is not a refusal', () => {
  assert.equal(mapPermissionStatus('denied', IOS_STATUS_DENIED), 'denied');
  assert.equal(mapPermissionStatus('denied'), 'denied');
  assert.equal(mapPermissionStatus('undetermined', IOS_STATUS_NOT_DETERMINED), 'undetermined');
  assert.equal(mapPermissionStatus('undetermined'), 'undetermined');
});

test('a granted status wins even when the iOS detail is missing', () => {
  assert.equal(mapPermissionStatus('granted', null), 'granted');
  assert.equal(mapPermissionStatus('granted', undefined), 'granted');
});

test('Android has no iOS detail and is reported from the neutral status alone', () => {
  assert.equal(mapPermissionStatus('granted'), 'granted');
  assert.equal(mapPermissionStatus('denied'), 'denied');
  assert.equal(mapPermissionStatus('undetermined'), 'undetermined');
});

test('a prompt is only offered while the OS will still show one', () => {
  assert.equal(promptIsAvailable(false, true), true);
  assert.equal(promptIsAvailable(false, false), false, 'asking again would do nothing');
  assert.equal(promptIsAvailable(true, true), false, 'already granted');
});
