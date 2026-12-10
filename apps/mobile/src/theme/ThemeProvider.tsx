import React, { createContext, useContext, useMemo } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import {
  colorSchemes,
  easing,
  motion,
  radius,
  sizing,
  spacing,
  type,
  type SchemeName,
  type ThemeColors,
} from './tokens';

export type Theme = {
  scheme: SchemeName;
  dark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  type: typeof type;
  motion: typeof motion;
  sizing: typeof sizing;
  easing: typeof easing;
  reduceMotion: boolean;
};

const ThemeContext = createContext<Theme | null>(null);

/**
 * Provides the active theme. Follows the OS appearance setting; an explicit
 * override can be wired to Settings → Appearance later (SET-08).
 */
export function ThemeProvider({
  children,
  override,
}: {
  children: React.ReactNode;
  override?: SchemeName;
}) {
  const system = useColorScheme();
  const scheme: SchemeName = override ?? (system === 'dark' ? 'dark' : 'light');

  const [reduceMotion, setReduceMotion] = React.useState(false);
  React.useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const value = useMemo<Theme>(
    () => ({
      scheme,
      dark: scheme === 'dark',
      colors: colorSchemes[scheme],
      spacing,
      radius,
      type,
      motion,
      sizing,
      easing,
      reduceMotion,
    }),
    [scheme, reduceMotion],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>');
  return theme;
}
