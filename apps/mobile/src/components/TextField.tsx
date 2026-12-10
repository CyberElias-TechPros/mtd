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
};

/**
 * The label is rendered visually *and* given to the input, so screen readers
 * announce the same words a sighted user sees. Errors are text, never colour
 * alone, and are marked as alerts.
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
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = React.useState(false);

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.borderFocus
      : theme.colors.borderDefault;

  return (
    <View style={{ rowGap: theme.spacing.xs }}>
      <Text variant="callout" color="textSecondary" style={{ fontWeight: '600' }}>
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
          borderRadius: theme.radius.xs,
          borderWidth: 1,
          borderColor,
          backgroundColor: theme.colors.surface,
          color: theme.colors.textPrimary,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
          fontSize: theme.type.body.fontSize,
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
        <Text variant="caption" color="textMuted" align="right" style={{ fontVariant: ['tabular-nums'] }}>
          {value.length}/{maxLength}
        </Text>
      ) : null}
    </View>
  );
}
