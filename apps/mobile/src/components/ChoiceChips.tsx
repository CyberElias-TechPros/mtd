import React from 'react';
import { View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Tappable } from './Tappable';

export type Choice<T> = {
  value: T;
  label: string;
  icon?: React.ComponentProps<typeof MaterialIcons>['name'];
  /** Shown under the pill when chosen, e.g. "Reminds you 3 days before". */
  detail?: string;
};

export type ChoiceChipsProps<T> = {
  label: string;
  options: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  helper?: string;
};

/**
 * Single-choice pills for the date editor.
 *
 * Selection has to be unmistakable at a glance: the chosen pill fills with the
 * ember accent, gains a check glyph and a soft shadow, and drops its outline.
 * The group is a radio set with 48 pt targets, so it is a control rather than
 * a decorative row — which is exactly what the old chat-chip filter row was not.
 */
export function ChoiceChips<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
  helper,
}: ChoiceChipsProps<T>) {
  const theme = useTheme();

  return (
    <View style={{ rowGap: theme.spacing.xs }}>
      <Text variant="eyebrow" color="textMuted">
        {label.toUpperCase()}
      </Text>

      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Tappable
              key={String(option.value)}
              onPress={() => onChange(option.value)}
              scaleTo={0.93}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: selected }}
              style={{
                minHeight: 44,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: 10,
                borderRadius: theme.radius.pill,
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: 6,
                backgroundColor: selected ? theme.colors.brand : theme.colors.surfaceRaised,
                borderWidth: 1,
                borderColor: selected ? theme.colors.brand : theme.colors.borderStrong,
                ...(selected ? theme.shadows.soft : null),
              }}
            >
              {option.icon ? (
                <MaterialIcons
                  name={option.icon}
                  size={16}
                  color={selected ? theme.colors.onBrand : theme.colors.textSecondary}
                />
              ) : null}
              <Text
                variant="label"
                style={{ color: selected ? theme.colors.onBrand : theme.colors.textSecondary }}
              >
                {option.label}
              </Text>
              {selected ? <MaterialIcons name="check" size={15} color={theme.colors.onBrand} /> : null}
            </Tappable>
          );
        })}
      </View>

      {helper ? (
        <Text variant="caption" color="textMuted">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}
