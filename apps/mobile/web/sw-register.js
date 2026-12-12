/*
 * Registers the service worker, from a file rather than an inline script.
 *
 * The deployment's Content-Security-Policy is `script-src 'self'`, which refuses
 * inline scripts — including the three lines that would otherwise live in the
 * shell's `<head>`. That policy is worth keeping: it is what makes a stray tag
 * from a future change fail loudly instead of running.
 *
 * Registration waits for `load`, so it never competes with the first paint, and
 * a failure is silent: the app works without the worker, only not offline.
 */
(function () {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;

  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {
      /* no worker: the app still runs, it just needs the network */
    });
  });
})();
