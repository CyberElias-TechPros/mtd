/**
 * Asserts the generated Android manifest says what the product needs.
 *
 * Run after `npx expo prebuild --platform android`. This is the check that would
 * have caught the silently-downgraded notification channel: the manifest, the
 * plugin config and the JS constants have to agree, and only the manifest is
 * generated from all three.
 *
 * Exit code 1 on the first missing guarantee, with the reason on stderr.
 */
import { readFileSync } from 'node:fs';

const MANIFEST = 'android/app/src/main/AndroidManifest.xml';

let xml;
try {
  xml = readFileSync(MANIFEST, 'utf8');
} catch {
  console.error(`No manifest at ${MANIFEST}. Run "npx expo prebuild --platform android" first.`);
  process.exit(1);
}

const checks = [
  ['notification permission is declared', /android\.permission\.POST_NOTIFICATIONS/],
  ['reminders survive a reboot', /android\.permission\.RECEIVE_BOOT_COMPLETED/],
  ['vibration is declared', /android\.permission\.VIBRATE/],
  ['backups are off (local-first)', /android:allowBackup="false"/],
  ['predictive back is enabled', /android:enableOnBackInvokedCallback="true"/],
  ['the mtd:// scheme is routable', /<data android:scheme="mtd"\/>/],
  ['the reminder channel is the default', /default_notification_channel_id" android:value="personal-dates"/],
  [
    'the notification icon is a drawable',
    /default_notification_icon" android:resource="@drawable\/notification_icon"/,
  ],
  ['storage permissions are removed', /READ_EXTERNAL_STORAGE" tools:node="remove"/],
];

const failures = checks.filter(([, pattern]) => !pattern.test(xml)).map(([label]) => label);

if (failures.length > 0) {
  console.error('Android manifest is missing guarantees:');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`Android manifest: ${checks.length} guarantees present.`);
