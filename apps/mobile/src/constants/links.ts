/**
 * Every address the app sends someone to, in one place.
 *
 * A URL written inside a screen is unreviewable: nobody greps for it, and a
 * domain that changes — as this one just did — leaves stale links in the one
 * place they matter (a store listing, a privacy policy, a support request).
 */
export const SITE_URL = 'https://mtd.name.ng';

/** The store listing's required privacy-policy URL, and the app's own copy of it. */
export const ABOUT_URL = `${SITE_URL}/about`;
export const PRIVACY_URL = `${SITE_URL}/privacy`;

export const TERMS_URL = `${SITE_URL}/terms`;

export const SUPPORT_URL = `${SITE_URL}/support`;

/** The only mailbox: support, privacy, corrections, complaints. */
export const SUPPORT_EMAIL = 'support@mtd.name.ng';

export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;
