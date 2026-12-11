import React from 'react';
import { Pressable, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type Choice<T> = {
  value: T;
  label: string;
  icon?: React.ComponentProps<typeof MaterialIcons>['name'];
};

export type ChoiceChipsProps<T> = {
  label: string;
  options: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Optional line under the field, used for consequences rather than description. */
  helper?: string;
};

/**
 * Single-choice pills for the date editor.
 *
 * The export has chips but never a selected state, and a chip that looks the
 * same whether or not it is chosen is a control nobody can use without guessing.
 * So: selected reads as filled with a check glyph, unselected reads as outlined,
 * and the whole group is announced as a radio set with 48 pt targets.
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
      <Text variant="label" color="textSecondary">
        {label}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={String(option.value)}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={option.label}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: 5,
                minHeight: theme.sizing.touchAndroid,
                paddingHorizontal: theme.spacing.sm,
                paddingVertical: theme.spacing.xs,
                borderRadius: theme.radius.pill,
                borderWidth: 1,
                borderColor: selected ? theme.colors.brand : theme.colors.borderStrong,
                backgroundColor: selected ? theme.colors.brand : theme.colors.surfaceRaised,
              }}
            >
              {selected ? (
                <MaterialIcons name="check" size={14} color={theme.colors.onBrand} />
              ) : option.icon ? (
                <MaterialIcons name={option.icon} size={14} color={theme.colors.textSecondary} />
              ) : null}
              <Text
                variant="label"
                style={{ color: selected ? theme.colors.onBrand : theme.colors.textPrimary }}
              >
                {option.label}
              </Text>
            </Pressable>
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
