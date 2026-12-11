import { ScrollView, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { useContent } from '../hooks/useContent';

const KIND_ICON = {
  gift: 'card-giftcard',
  message: 'chat-bubble-outline',
  experience: 'restaurant',
  kindness: 'volunteer-activism',
} as const;

export function IdeasScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { ideas } = useContent();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
        rowGap: theme.spacing.md,
      }}
    >
      <View style={{ rowGap: theme.spacing.xxs }}>
        <Text variant="h1">Ideas</Text>
        <Text variant="callout" color="textMuted">
          Every suggestion has a no-cost alternative. Nothing here is ranked by what it earns us, because it
          earns us nothing.
        </Text>
      </View>

      {ideas.map((idea) => (
        <Card key={idea.id}>
          <View style={{ rowGap: theme.spacing.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.xs }}>
              <MaterialIcons name={KIND_ICON[idea.kind]} size={18} color={theme.colors.textSecondary} />
              <Text variant="caption" color="textMuted" style={{ textTransform: 'capitalize' }}>
                {idea.kind}
              </Text>
            </View>
            <Text variant="h3">{idea.title}</Text>
            <Text variant="callout" color="textSecondary">
              {idea.detail}
            </Text>
            <View
              style={{
                flexDirection: 'row',
                columnGap: theme.spacing.xs,
                flexWrap: 'wrap',
                rowGap: theme.spacing.xxs,
              }}
            >
              <Chip label={idea.budget ?? 'Any budget'} variant="tonal" />
              <Chip label={`${idea.effort} effort`} variant="neutral" />
              {idea.requirements?.length ? <Chip label="Check requirements" variant="warning" /> : null}
            </View>
            {idea.requirements?.map((req) => (
              <Text key={req} variant="caption" color="textMuted">
                · {req}
              </Text>
            ))}
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
