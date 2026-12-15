import { Linking, View } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Chip } from '../components/Chip';
import { Button } from '../components/Button';
import { Page } from '../components/Page';
import { PageHeader } from '../components/PageHeader';
import { Tappable } from '../components/Tappable';
import { PRIVACY_EFFECTIVE, PRIVACY_SECTIONS, PRIVACY_SUMMARY, PRIVACY_VERSION } from '../content/legal';
import { PRIVACY_URL, SUPPORT_EMAIL, SUPPORT_MAILTO } from '../constants/links';

/**
 * The privacy policy, readable without a network.
 *
 * A store listing asks for a URL; a person deciding whether to install the app
 * wants an answer. Both are here: the same document as the website, rendered from
 * `content/legal.ts`, with a link to the web copy for anyone who prefers it.
 *
 * It is a screen rather than an `openURL` for the same reason the export is a
 * text block rather than a share sheet — it works everywhere, it cannot fail
 * silently, and it does not need the app to have a network it does not have.
 */
export function PrivacyScreen() {
  const theme = useTheme();

  return (
    <Page aurora="cool">
      <PageHeader
        eyebrow="Privacy"
        title="Nothing is collected."
        subtitle="The whole policy, on your phone, without a network connection."
      />

      <Card variant="quiet" style={{ marginBottom: theme.spacing.lg }}>
        <View style={{ rowGap: theme.spacing.xs }}>
          <View style={{ flexDirection: 'row', columnGap: theme.spacing.xxs, flexWrap: 'wrap' }}>
            <Chip label="No account" variant="success" size="sm" />
            <Chip label="No analytics" variant="success" size="sm" />
            <Chip label="On this device" variant="success" size="sm" />
          </View>
          <Text variant="body" color="textSecondary">
            {PRIVACY_SUMMARY}
          </Text>
          <Text variant="mono" color="textMuted">
            VERSION {PRIVACY_VERSION} · EFFECTIVE {PRIVACY_EFFECTIVE.toUpperCase()}
          </Text>
        </View>
      </Card>

      {PRIVACY_SECTIONS.map((section, index) => (
        <View key={section.id} style={{ marginBottom: theme.spacing.lg }}>
          <Text variant="h3" style={{ marginBottom: theme.spacing.xs }}>
            {index + 1}. {section.title}
          </Text>

          {section.blocks.map((block, position) => {
            if (block.kind === 'paragraph') {
              return (
                <Text
                  key={position}
                  variant="body"
                  color="textSecondary"
                  style={{ marginBottom: theme.spacing.xs }}
                >
                  {block.text}
                </Text>
              );
            }

            if (block.kind === 'note') {
              return (
                <Card key={position} variant="quiet" style={{ marginBottom: theme.spacing.xs }}>
                  <View style={{ flexDirection: 'row', columnGap: theme.spacing.xs }}>
                    <MaterialIcons name="info-outline" size={16} color={theme.colors.teal} />
                    <Text variant="caption" color="textSecondary" style={{ flex: 1 }}>
                      {block.text}
                    </Text>
                  </View>
                </Card>
              );
            }

            return (
              <View key={position} style={{ rowGap: theme.spacing.xxs, marginBottom: theme.spacing.xs }}>
                {block.items.map((item) => (
                  <View
                    key={item}
                    style={{ flexDirection: 'row', columnGap: theme.spacing.xs, alignItems: 'flex-start' }}
                  >
                    <View
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 3,
                        marginTop: 8,
                        backgroundColor: theme.colors.textMuted,
                      }}
                    />
                    <Text variant="callout" color="textSecondary" style={{ flex: 1 }}>
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
            );
          })}
        </View>
      ))}

      <Card style={{ rowGap: theme.spacing.sm }}>
        <Text variant="titleMd">Read it on the web, or ask a question</Text>
        <Text variant="caption" color="textMuted">
          The same document, at mtd.name.ng/privacy — and a person at the other end of the address.
        </Text>
        <View style={{ rowGap: theme.spacing.xs }}>
          <Button
            label="Open the web version"
            variant="secondary"
            icon="open-in-new"
            onPress={() => void Linking.openURL(PRIVACY_URL)}
          />
          <Tappable
            onPress={() => void Linking.openURL(SUPPORT_MAILTO)}
            accessibilityLabel={`Email ${SUPPORT_EMAIL}`}
            accessibilityHint="Opens your email app"
            scaleTo={0.98}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                columnGap: 6,
                paddingVertical: theme.spacing.xs,
              }}
            >
              <MaterialIcons name="mail-outline" size={16} color={theme.colors.brandStrong} />
              <Text variant="label" color="brandStrong">
                {SUPPORT_EMAIL}
              </Text>
            </View>
          </Tappable>
        </View>
      </Card>
    </Page>
  );
}
