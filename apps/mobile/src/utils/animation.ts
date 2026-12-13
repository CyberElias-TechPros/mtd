/**
 * Whether an animation may be driven on the native thread.
 *
 * On a phone the answer is always yes: it is what keeps a spring at sixty frames
 * a second while JavaScript is busy writing a date. On the web there is no
 * native animated module, so `useNativeDriver: true` makes React Native Web
 * print "Animated: `useNativeDriver` is not supported" and then run the very
 * same animation in JavaScript — the warning is the only difference, and it
 * arrives in the console of every visitor.
 *
 * So: asked once, here, instead of eleven times in nine components.
 */
import { Platform } from 'react-native';

export const NATIVE_DRIVER = Platform.OS !== 'web';
