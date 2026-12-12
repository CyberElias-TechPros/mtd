import React from 'react';
import { ScrollView, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Page } from '../components/Page';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { StateView } from '../components/StateView';
import { useContent } from '../hooks/useContent';
import { useBreakpoint } from '../hooks/useBreakpoint';
import type { IdeaKind } from '../content/catalogue';
import emptyIdeasArt from '../../assets/illustrations/empty-ideas.jpg';

const KINDS: {
  value: IdeaKind | 'all';
  label: string;
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
}[] = [
  { value: 'all', label: 'All', icon: 'auto-awesome' },
  { value: 'gift', label: 'Gifts', icon: 'card-giftcard' },
  { value: 'message', label: 'Messages', icon: 'chat-bubble-outline' },
  { value: 'experience', label: 'Together', icon: 'restaurant' },
  { value: 'kindness', label: 'Kindness', icon: 'volunteer-activism' },
];

const KIND_STYLE: Record<
  IdeaKind,
  { icon: React.ComponentProps<typeof MaterialIcons>['name']; bg: string; fg: string }
> = {
  gift: { icon: 'card-giftcard', bg: 'gold', fg: 'gold' },
  message: { icon: 'chat-bubble-outline', bg: 'teal', fg: 'teal' },
  experience: { icon: 'restaurant', bg: 'ember', fg: 'brandStrong' },
  kindness: { icon: 'volunteer-activism', bg: 'rose', fg: 'personalLabel' },
};

/**
 * Ideas — the suggestion layer.
 *
 * The screen states its own rule in the header and then follows it: nothing is
 * ranked by what it earns the product, and every idea has a no-cost path. That
 * only reads as credible if the layout is as plain as the promise, so the cards
 * are quiet, generous, and free of badges that look like advertising.
 */
export function IdeasScreen() {
  const theme = useTheme();
  const { wide } = useBreakpoint();
  const { ideas } = useContent();
  const [kind, setKind] = React.useState<IdeaKind | 'all'>('all');

  const visible = kind === 'all' ? ideas : ideas.filter((idea) => idea.kind === kind);

  return (
    <Page aurora="mixed">
      <PageHeader
        eyebrow="No cost, no catch"
        title="Ideas"
        subtitle="Ways to mark a day that do not require a purchase. Nothing here is ranked by what it earns us, because it earns us nothing."
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          columnGap: theme.spacing.xs,
          paddingBottom: theme.spacing.lg,
          paddingHorizontal: theme.spacing.pageMargin,
        }}
        style={{ marginHorizontal: -theme.spacing.pageMargin }}
      >
        {KINDS.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            icon={option.icon}
            variant="outline"
            selected={kind === option.value}
            onPress={() => setKind(option.value)}
          />
        ))}
      </ScrollView>

      {visible.length === 0 ? (
        <StateView
          illustration={emptyIdeasArt}
          title="Nothing in this category"
          body="The idea set is small on purpose — a handful that are actually doable, rather than a hundred that are not."
          actionLabel="Show all ideas"
          onAction={() => setKind('all')}
        />
      ) : (
        <View style={{ flexDirection: wide ? 'row' : 'column', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {visible.map((idea, index) => {
            const style = KIND_STYLE[idea.kind];
            const medallionBg =
              style.bg === 'gold'
                ? theme.colors.goldTint
                : style.bg === 'teal'
                  ? theme.colors.tealTint
                  : style.bg === 'ember'
                    ? theme.colors.emberTint
                    : theme.colors.roseTint;
            const medallionFg = theme.colors[style.fg as keyof typeof theme.colors];

            return (
              <Reveal key={idea.id} index={index} style={wide ? { width: '48.6%' } : { width: '100%' }}>
                <Card>
                  <View style={{ flexDirection: 'row', columnGap: theme.spacing.md }}>
                    <View
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: theme.radius.md,
                        backgroundColor: medallionBg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MaterialIcons name={style.icon} size={22} color={medallionFg} />
                    </View>

                    <View style={{ flex: 1, rowGap: 4 }}>
                      <Text variant="h3">{idea.title}</Text>
                      <Text variant="callout" color="textSecondary">
                        {idea.detail}
                      </Text>

                      <View style={{ flexDirection: 'row', columnGap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                        <Chip label={idea.budget ?? 'No cost'} variant="neutral" size="sm" />
                        <Chip label={`${idea.effort} effort`} variant="neutral" size="sm" />
                        {idea.requirements?.length ? (
                          <Chip label="Check requirements" variant="warning" size="sm" />
                        ) : null}
                      </View>

                      {idea.requirements?.length ? (
                        <View style={{ rowGap: 1, marginTop: 2 }}>
                          {idea.requirements.map((requirement) => (
                            <Text key={requirement} variant="caption" color="textMuted">
                              · {requirement}
                            </Text>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Card>
              </Reveal>
            );
          })}
        </View>
      )}
    </Page>
  );
}
