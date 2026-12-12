/**
 * Files, on a phone.
 *
 * There is no download folder to save into and no file input to open without a
 * document picker dependency, so the phone keeps the copyable block — which is
 * the interface that works on every device, and the one the export was built
 * around. `canUseFiles()` is how a screen asks, rather than branching on
 * `Platform.OS` in the middle of its layout.
 */

export function canUseFiles(): boolean {
  return false;
}

export async function downloadText(_filename: string, _text: string, _mime?: string): Promise<void> {
  throw new Error('Saving a file is a browser feature; copy the block instead.');
}

export function pickTextFile(): Promise<string | null> {
  return Promise.resolve(null);
}
