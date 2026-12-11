import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications/build/NotificationChannelManager.types.js';
import { CHANNEL_IMPORTANCE_HIGH, CHANNEL_VISIBILITY_PUBLIC } from './androidChannels.ts';

/**
 * The regression test for the channel-importance bug.
 *
 * The scheduler shipped `importance: 3` with a comment reading
 * "0 UNKNOWN, 1 MIN, 2 LOW, 3 DEFAULT, 4 HIGH, 5 MAX". The SDK numbers them
 * UNKNOWN 0, UNSPECIFIED 1, NONE 2, MIN 3, LOW 4, DEFAULT 5, HIGH 6, MAX 7, so
 * every reminder was filed on a MIN channel: delivered, silent, invisible.
 *
 * These assertions read the SDK's own runtime enum, so an upgrade that renumbers
 * anything fails here rather than in the shade of a user's phone.
 */
test('channel importance matches the SDK enum', () => {
  assert.equal(CHANNEL_IMPORTANCE_HIGH, AndroidImportance.HIGH);
  assert.notEqual(CHANNEL_IMPORTANCE_HIGH, AndroidImportance.MIN);
});

test('lock-screen visibility matches the SDK enum', () => {
  assert.equal(CHANNEL_VISIBILITY_PUBLIC, AndroidNotificationVisibility.PUBLIC);
});

test('the enum still orders MIN < DEFAULT < HIGH', () => {
  assert.ok(AndroidImportance.MIN < AndroidImportance.DEFAULT);
  assert.ok(AndroidImportance.DEFAULT < AndroidImportance.HIGH);
});
