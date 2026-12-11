import React from 'react';
import { RefreshControl, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { layout } from '../theme/tokens';
import { Aurora } from './Aurora';

export type PageProps = {
  children: React.ReactNode;
  /** Screens that own their own scroll (Calendar) pass false. */
  scroll?: boolean;
  aurora?: 'warm' | 'cool' | 'mixed' | 'none';
  /** Extra bottom space; defaults to clear the floating dock. */
  bottomSpace?: number;
  contentStyle?: StyleProp<ViewStyle>;
  /** Pull-to-refresh, where the screen has something to refresh. */
  refreshing?: boolean;
  onRefresh?: () => void;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
};

/**
 * The canvas every screen sits on: paper, a bloom of colour, and the padding
 * that keeps content clear of the floating dock.
 *
 * Centralising this is what stops screens drifting apart — before, every screen
 * re-declared its own `paddingTop: insets.top + 16` and its own bottom padding,
 * which is why four screens had four different bottom gaps.
 */
export function Page({
  children,
  scroll = true,
  aurora = 'warm',
  bottomSpace,
  contentStyle,
  refreshing,
  onRefresh,
  keyboardShouldPersistTaps = 'handled',
}: PageProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const paddingBottom = bottomSpace ?? insets.bottom + theme.sizing.dockSpace;

  /**
   * The measure. Phones are already narrower than this, so nothing changes
   * there; a tablet, a foldable, or the browser preview gets a centred column
   * instead of a line of text 1,200 pt wide. `layout.appMaxWidth` was declared
   * in the tokens from the beginning and used by nothing.
   */
  const contentFrame = {
    width: '100%',
    maxWidth: layout.appMaxWidth,
    alignSelf: 'center',
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.canvas }}>
      {aurora === 'none' ? null : <Aurora variant={aurora} />}
      {scroll ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={[
            { paddingBottom, paddingHorizontal: theme.spacing.pageMargin },
            contentStyle,
          ]}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing ?? false}
                onRefresh={onRefresh}
                tintColor={theme.colors.brand}
                colors={[theme.colors.brand]}
                progressBackgroundColor={theme.colors.surfaceRaised}
              />
            ) : undefined
          }
        >
          <View style={contentFrame}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, paddingBottom }, contentStyle]}>
          <View style={contentFrame}>{children}</View>
        </View>
      )}
    </View>
  );
}
