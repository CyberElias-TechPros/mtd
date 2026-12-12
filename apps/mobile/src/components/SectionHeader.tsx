import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Tappable } from './Tappable';
import { stops } from '../utils/gradient';

const RULE_HEIGHT = 1;

export type SectionHeaderProps = {
  title: string;
  /** A mono page reference or count, e.g. "3 DATED". */
  meta?: string;
  eyebrow?: string;
  actionLabel?: string;
  onAction?: () => void;
};

/**
 * Section opener: a serif title, mono metadata, and a gold rule that fades at
 * both ends — the almanac's way of separating chapters without a box.
 *
 * The rule is the cheapest thing in the whole design that makes a long screen
 * feel composed rather than stacked, so it earns its place on every section.
 */
export function SectionHeader({ title, meta, eyebrow, actionLabel, onAction }: SectionHeaderProps) {
  const theme = useTheme();

  return (
    <View style={{ marginBottom: theme.spacing.md }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          columnGap: theme.spacing.sm,
          marginBottom: theme.spacing.xs,
        }}
      >
        <View style={{ flexShrink: 1, rowGap: 2 }}>
          {eyebrow ? (
            <Text variant="eyebrow" color="textMuted">
              {eyebrow.toUpperCase()}
            </Text>
          ) : null}
          <Text variant="h2">{title}</Text>
        </View>
        {meta ? (
          <Text variant="mono" color="textMuted" style={{ paddingBottom: 3 }}>
            {meta}
          </Text>
        ) : actionLabel && onAction ? (
          <Tappable
            onPress={onAction}
            accessibilityLabel={actionLabel}
            accessibilityHint={`Opens ${actionLabel}`}
            scaleTo={0.94}
            hitSlop={10}
            borderlessRipple
            style={{ flexDirection: 'row', alignItems: 'center', columnGap: 2, paddingBottom: 3 }}
          >
            <Text variant="label" color="brandStrong">
              {actionLabel}
            </Text>
            <MaterialIcons name="chevron-right" size={18} color={theme.colors.brandStrong} />
          </Tappable>
        ) : null}
      </View>
      <LinearGradient
        colors={stops(theme.gradients.goldRule)}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ height: RULE_HEIGHT, opacity: theme.dark ? 0.7 : 1 }}
      />
    </View>
  );
}
