import React from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { Button } from './Button';

type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

export type StateViewProps = {
  icon?: IconName;
  /** A drawn scene instead of a glyph — used for empty states, where a symbol reads as an error. */
  illustration?: ImageSourcePropType;
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  tone?: 'neutral' | 'offline' | 'error';
  detail?: string;
};

/**
 * Empty, offline and error states.
 *
 * The three tones are deliberately different shapes: an empty state gets a
 * drawn scene and no alarm colour, because "you have not added a date yet" is
 * not a failure; offline gets a warm notice; an error gets the danger tint and
 * the technical detail kept quietly at the bottom.
 */
export function StateView({
  icon,
  illustration,
  title,
  body,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
  tone = 'neutral',
  detail,
}: StateViewProps) {
  const theme = useTheme();

  const accent =
    tone === 'error' ? theme.colors.danger : tone === 'offline' ? theme.colors.warning : theme.colors.brand;

  return (
    <View
      style={{
        alignItems: 'center',
        paddingVertical: theme.spacing.xl,
        paddingHorizontal: theme.spacing.md,
        rowGap: theme.spacing.sm,
      }}
    >
      {illustration ? (
        <Image
          source={illustration}
          accessibilityIgnoresInvertColors
          resizeMode="contain"
          style={{ width: 180, height: 180, marginBottom: theme.spacing.xs }}
        />
      ) : icon ? (
        <View
          style={{
            width: 62,
            height: 62,
            borderRadius: theme.radius.pill,
            backgroundColor:
              tone === 'error'
                ? theme.colors.dangerBg
                : tone === 'offline'
                  ? theme.colors.provisionalBg
                  : theme.colors.emberTint,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: theme.spacing.xs,
          }}
        >
          <MaterialIcons name={icon} size={28} color={accent} />
        </View>
      ) : null}

      <Text variant="h2" align="center">
        {title}
      </Text>
      <Text variant="callout" color="textMuted" align="center" style={{ maxWidth: 320 }}>
        {body}
      </Text>

      {actionLabel && onAction ? (
        <View style={{ marginTop: theme.spacing.xs }}>
          <Button label={actionLabel} onPress={onAction} variant="primary" />
        </View>
      ) : null}

      {secondaryLabel && onSecondary ? (
        <Button label={secondaryLabel} onPress={onSecondary} variant="ghost" size="sm" />
      ) : null}

      {detail ? (
        <Text variant="mono" color="textDisabled" align="center" style={{ marginTop: theme.spacing.xs }}>
          {detail}
        </Text>
      ) : null}
    </View>
  );
}
