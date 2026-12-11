import React from 'react';
import { TextInput, View, type KeyboardTypeOptions } from 'react-native';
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
  /** Dates and counts use the mono face, as the export does for date inputs. */
  mono?: boolean;
};

/**
 * Input from the export: 16 pt radius, raised surface, label above.
 *
 * One deliberate change: the border uses `borderStrong` rather than the
 * decorative hairline. The export's input border is 1.6:1 against the canvas,
 * which fails the 3:1 non-text minimum for a control boundary.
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
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = React.useState(false);

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.borderFocus
      : theme.colors.borderStrong;

  return (
    <View style={{ rowGap: theme.spacing.xs }}>
      <Text variant="label" color="textSecondary">
        {label}
      </Text>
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
          minHeight: multiline ? 96 : 48,
          borderRadius: theme.radius.lg,
          borderWidth: 1,
          borderColor,
          backgroundColor: theme.colors.surfaceRaised,
          color: theme.colors.textPrimary,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
          fontFamily: mono ? theme.type.mono.fontFamily : theme.type.body.fontFamily,
          fontSize: mono ? theme.type.mono.fontSize : theme.type.bodyLg.fontSize,
          textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
      {error ? (
        <Text variant="caption" color="danger" accessibilityRole="alert">
          {error}
        </Text>
      ) : helper ? (
        <Text variant="caption" color="textMuted">
          {helper}
        </Text>
      ) : null}
      {maxLength ? (
        <Text variant="mono" color="textMuted" align="right">
          {value.length}/{maxLength}
        </Text>
      ) : null}
    </View>
  );
}
