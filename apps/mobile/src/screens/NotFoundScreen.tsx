import { Linking, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Page } from '../components/Page';
import { PageHeader } from '../components/PageHeader';
import { useAppNavigation } from '../navigation/types';
import { ABOUT_URL } from '../constants/links';

/**
 * A URL that is not a screen.
 *
 * Needed because the deployment sends every unmatched path to the app's shell:
 * without a route for that case, a typo lands on Home while the address bar
 * insists otherwise, which is a small lie of the kind that makes a web app feel
 * unfinished. With it, the address bar is right and the way out is a button.
 *
 * Unreachable on a phone except through a bad `mtd://` link, which is exactly
 * the other case this is for.
 */
export function NotFoundScreen() {
  const theme = useTheme();
  const navigation = useAppNavigation();

  return (
    <Page aurora="mixed">
      <PageHeader
        eyebrow="404"
        title="That page is not here."
        subtitle="The address you opened does not match a screen in Mark The Date."
      />

      <Card variant="quiet" style={{ marginBottom: theme.spacing.lg }}>
        <View style={{ rowGap: theme.spacing.xs }}>
          <Text variant="titleMd">Nothing is lost</Text>
          <Text variant="caption" color="textMuted">
            Your dates are stored by this app, not by the address. Everything you have saved is one tap away.
          </Text>
        </View>
      </Card>

      <View style={{ rowGap: theme.spacing.xs }}>
        <Button
          label="Back to today"
          icon="today"
          fullWidth
          onPress={() => navigation.navigate('Tabs', { screen: 'Home' })}
        />
        <Button
          label="See your dates"
          icon="favorite-border"
          variant="secondary"
          fullWidth
          onPress={() => navigation.navigate('Tabs', { screen: 'MyDates' })}
        />
        <Button
          label="What Mark The Date is"
          variant="ghost"
          fullWidth
          onPress={() => void Linking.openURL(ABOUT_URL)}
        />
      </View>
    </Page>
  );
}
