import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { TextField } from '../components/TextField';
import { PublicOccasionCard } from '../components/OccasionCard';
import { SectionHeader } from '../components/SectionHeader';
import { Card } from '../components/Card';
import { upcomingObservances } from '../data/mock';
import { useAppNavigation } from '../navigation/types';

export function ExploreScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useAppNavigation();
  const [query, setQuery] = React.useState('');

  const all = upcomingObservances(20);
  const results = query.trim()
    ? all.filter((o) => o.name.toLowerCase().includes(query.trim().toLowerCase()))
    : all;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.giant,
        rowGap: theme.spacing.lg,
      }}
    >
      <Text variant="h1">Explore</Text>

      <TextField
        label="Search observances"
        value={query}
        onChangeText={setQuery}
        placeholder="Name, country, or category"
        returnKeyType="search"
        helper="Public calendar only. Personal dates stay in My Dates."
      />

      {/* Coverage honesty is a feature, not a disclaimer (docs/05 §4 J) */}
      <Card>
        <View style={{ rowGap: theme.spacing.xxs }}>
          <Text variant="h3">Coverage</Text>
          <Text variant="callout" color="textSecondary">
            This build ships a five-record sample. A country is only marked covered once its
            records pass editorial review, and the coverage statement lists what is missing.
          </Text>
        </View>
      </Card>

      <View>
        <SectionHeader title={`${results.length} observance${results.length === 1 ? '' : 's'}`} />
        <View style={{ rowGap: theme.spacing.sm }}>
          {results.map((o) => (
            <PublicOccasionCard
              key={o.id}
              observance={o}
              date={o.date}
              onPress={() => navigation.navigate('ObservanceDetail', { id: o.id })}
            />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
