import React from 'react';
import { useIsFocused } from '@react-navigation/native';
import { ErrorBoundary } from '../components/ErrorBoundary';

/**
 * A crash on one screen should cost one screen.
 *
 * The boundary used to exist only at the root of the tree, so any render error
 * anywhere replaced the entire app — including the dock, so there was no way to
 * navigate away from the broken screen, and no way back except a restart.
 *
 * Wrapping each screen keeps the navigator alive: the tab bar still works, the
 * other tabs still render, and leaving the broken screen and returning resets
 * the boundary, which is what a user tries first anyway.
 */
export function withScreenBoundary<P extends object>(
  Screen: React.ComponentType<P>,
  name: string,
): React.ComponentType<P> {
  function Bounded(props: P) {
    // `resetKey` changes on blur/focus, so coming back to a crashed screen gives
    // it one clean attempt instead of the same error page forever.
    const focused = useIsFocused();
    return (
      <ErrorBoundary resetKey={focused ? `${name}:focused` : `${name}:blurred`}>
        <Screen {...props} />
      </ErrorBoundary>
    );
  }

  Bounded.displayName = `WithScreenBoundary(${name})`;
  return Bounded;
}
