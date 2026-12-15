import React from 'react';
import { Pressable, TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';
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
  /**
   * A secret — a passphrase.
   *
   * Masked, and masked with a way to look: typing a long passphrase blind is how
   * people end up with a backup nobody can open, and "type it again to be sure"
   * is a worse answer than a reveal button.
   */
  secureTextEntry?: boolean;
  /** On a secret, the keyboard should not capitalise or autocorrect it. */
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: TextInputProps['autoComplete'];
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
  secureTextEntry = false,
  autoCapitalize,
  autoComplete,
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = React.useState(false);
  const [revealed, setRevealed] = React.useState(false);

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
          // A secret is masked until asked otherwise; everything else behaves as
          // it always did, including the platform's own autocapitalisation.
          secureTextEntry={secureTextEntry && !revealed}
          autoCapitalize={autoCapitalize ?? (secureTextEntry ? 'none' : undefined)}
          autoCorrect={secureTextEntry ? false : undefined}
          autoComplete={autoComplete}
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
        {secureTextEntry ? (
          <Pressable
            onPress={() => setRevealed((previous) => !previous)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide passphrase' : 'Show passphrase'}
            hitSlop={10}
            style={{ padding: 6 }}
          >
            <MaterialIcons
              name={revealed ? 'visibility-off' : 'visibility'}
              size={18}
              color={theme.colors.textMuted}
            />
          </Pressable>
        ) : null}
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
