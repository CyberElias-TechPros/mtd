/**
 * Files, on the web.
 *
 * The export was a block of text you copied by hand, because that works
 * everywhere. In a browser it should also be a file: a download you can put in
 * a folder, and a file picker for the restore. Both are the browser's own
 * controls — no library, no server, and the text never leaves the machine.
 */

/** Whether this platform has real files. */
export function canUseFiles(): boolean {
  return true;
}

/** Saves text as a file, through a Blob and a synthetic click. */
export async function downloadText(filename: string, text: string, mime = 'application/json'): Promise<void> {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the download a moment to start before the blob is released.
  setTimeout(() => URL.revokeObjectURL(url), 4_000);
}

/**
 * Opens the file picker and resolves with what the person chose.
 *
 * A cancelled picker never fires `change`, so the promise stays pending rather
 * than resolving with `null` — the screen is already showing its own idle state,
 * and a promise nobody awaits resolving wrongly is worse than one that never
 * resolves.
 */
export function pickTextFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json,.txt,text/plain';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      file
        .text()
        .then(resolve)
        .catch(() => resolve(null));
      input.remove();
    });
    document.body.appendChild(input);
    input.click();
  });
}
