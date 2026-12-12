import React from 'react';
import { TextInput, View, type KeyboardTypeOptions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  helper?: string;
  error?: string;
  multiline?: boolean;
  autoFocus?: boolean;
  keyboardType?: KeyboardTypeOptions;
  maxLength?: number;
  returnKeyType?: 'done' | 'next' | 'search';
  /** Dates and counts use the mono face, as an almanac's tables do. */
  mono?: boolean;
  icon?: React.ComponentProps<typeof MaterialIcons>['name'];
};

/**
 * Input. Flat label above, a soft raised field below, and a focus ring in the
 * ember accent that appears as a second border rather than by changing weight,
 * so the field does not shift when it gains focus.
 *
 * The border is `borderStrong`, not the decorative hairline: a control's
 * boundary has to clear 3:1.
 */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  helper,
  error,
  multiline = false,
  autoFocus = false,
  keyboardType,
  maxLength,
  returnKeyType,
  mono = false,
  icon,
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = React.useState(false);

  const borderColor = error ? theme.colors.danger : focused ? theme.colors.brand : theme.colors.borderStrong;

  return (
    <View style={{ rowGap: 6 }}>
      <Text variant="eyebrow" color="textMuted">
        {label.toUpperCase()}
      </Text>

      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          columnGap: theme.spacing.xs,
          borderRadius: theme.radius.md,
          borderWidth: focused ? 2 : 1,
          borderColor,
          backgroundColor: theme.colors.surfaceRaised,
          paddingHorizontal: theme.spacing.sm,
          ...(focused ? theme.shadows.soft : null),
        }}
      >
        {icon ? (
          <MaterialIcons
            name={icon}
            size={18}
            color={focused ? theme.colors.brand : theme.colors.textMuted}
            style={{ marginTop: multiline ? 14 : 0 }}
          />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          multiline={multiline}
          autoFocus={autoFocus}
          keyboardType={keyboardType}
          maxLength={maxLength}
          returnKeyType={returnKeyType}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          accessibilityHint={helper}
          maxFontSizeMultiplier={2}
          style={{
            flex: 1,
            minHeight: multiline ? 100 : 50,
            color: theme.colors.textPrimary,
            paddingVertical: theme.spacing.sm,
            fontFamily: mono ? theme.type.mono.fontFamily : theme.type.bodyLg.fontFamily,
            fontSize: mono ? 14 : theme.type.bodyLg.fontSize,
            lineHeight: mono ? 20 : 24,
            textAlignVertical: multiline ? 'top' : 'center',
          }}
        />
        {maxLength ? (
          <Text variant="mono" color="textDisabled" style={{ marginTop: multiline ? 16 : 0 }}>
            {value.length}/{maxLength}
          </Text>
        ) : null}
      </View>

      {error ? (
        <Text variant="caption" color="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : helper ? (
        <Text variant="caption" color="textMuted">
          {helper}
        </Text>
      ) : null}
    </View>
  );
}
