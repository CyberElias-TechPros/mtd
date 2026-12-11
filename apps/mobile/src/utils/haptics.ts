import * as Haptics from 'expo-haptics';

/**
 * Haptics, kept behind three named intents rather than exposed raw.
 *
 * This exists because a phone that answers when you touch it reads as
 * finished. It is deliberately narrow: a light tick for a selection, a success
 * tap when something is saved, a warning tap when something is removed. Every
 * call is fire-and-forget and every failure is swallowed — a device without a
 * taptic engine, or a browser, must never see an error because of decoration.
 */

function swallow(promise: Promise<void>): void {
  promise.catch(() => undefined);
}

export function tick(): void {
  swallow(Haptics.selectionAsync());
}

export function saved(): void {
  swallow(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function removed(): void {
  swallow(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}
