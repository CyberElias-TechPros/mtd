import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import type { ISODate } from '../utils/dates';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

export type DateTone = 'ember' | 'teal' | 'rose' | 'gold' | 'ink';

export type DateBadgeProps = {
  date: ISODate | null;
  tone?: DateTone;
  /** `lg` for the hero, `md` for list rows, `sm` for dense rails. */
  size?: 'sm' | 'md' | 'lg';
  /** Renders a dash instead of a date, for a rule this build cannot compute. */
  placeholder?: string;
};

/**
 * The date, as a physical object.
 *
 * A day numeral in Bodoni over a mono month is the most legible way to scan a
 * list of dates, and it gives every row a fixed left column so the eye can run
 * straight down it. Colour is decoration here: the numeral and the month are
 * both text, so the badge survives greyscale.
 */
export function DateBadge({ date, tone = 'ember', size = 'md', placeholder = '—' }: DateBadgeProps) {
  const theme = useTheme();

  const dims =
    size === 'lg'
      ? { width: 84, height: 92, numeral: 'numeral' as const, numeralSize: 40, radius: theme.radius.lg }
      : size === 'sm'
        ? { width: 42, height: 48, numeral: 'titleMd' as const, numeralSize: 15, radius: theme.radius.sm }
        : { width: 56, height: 62, numeral: 'numeral' as const, numeralSize: 27, radius: theme.radius.md };

  const palette: Record<DateTone, { bg: string; fg: string; soft: string }> = {
    ember: { bg: theme.colors.emberTint, fg: theme.colors.brandStrong, soft: theme.colors.ember },
    teal: { bg: theme.colors.tealTint, fg: theme.colors.teal, soft: theme.colors.teal },
    rose: { bg: theme.colors.roseTint, fg: theme.colors.personalLabel, soft: theme.colors.personalLabel },
    gold: { bg: theme.colors.goldTint, fg: theme.colors.gold, soft: theme.colors.gold },
    ink: { bg: theme.colors.surfaceSunken, fg: theme.colors.textPrimary, soft: theme.colors.textMuted },
  };
  const toneSet = palette[tone];

  const day = date ? Number(date.slice(8, 10)) : null;
  const month = date ? MONTHS[Number(date.slice(5, 7)) - 1] : null;

  return (
    <View
      style={{
        width: dims.width,
        height: dims.height,
        borderRadius: dims.radius,
        backgroundColor: toneSet.bg,
        alignItems: 'center',
        justifyContent: 'center',
        rowGap: size === 'lg' ? 2 : 0,
      }}
      accessible={false}
    >
      <Text
        variant="eyebrow"
        style={{
          color: toneSet.soft,
          fontSize: size === 'lg' ? 12 : 9,
          letterSpacing: size === 'lg' ? 2 : 1.2,
        }}
      >
        {month ?? placeholder}
      </Text>
      <Text
        variant={dims.numeral}
        style={{
          color: toneSet.fg,
          fontSize: dims.numeralSize,
          lineHeight: dims.numeralSize + 4,
          letterSpacing: -0.8,
        }}
      >
        {day ?? ''}
      </Text>
    </View>
  );
}
