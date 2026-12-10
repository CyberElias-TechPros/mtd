import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../components/Text';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Sheet } from '../components/Sheet';
import { TextField } from '../components/TextField';
import { PersonalDateCard } from '../components/OccasionCard';
import { StateView } from '../components/StateView';
import { upcomingPersonalDates } from '../data/mock';

export function MyDatesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [name, setName] = React.useState('');
  const [date, setDate] = React.useState('');
  const dates = upcomingPersonalDates(20);

  const nameError = name.trim().length === 0 && name.length > 0 ? 'A name is needed to identify this date' : undefined;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.colors.canvas }}
      contentContainerStyle={{
        paddingTop: insets.top + theme.spacing.md,
        paddingHorizontal: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
        rowGap: theme.spacing.lg,
      }}
    >
      <View style={{ rowGap: theme.spacing.xxs }}>
        <Text variant="h1">My Dates</Text>
        <Text variant="callout" color="textMuted">
          Private by default, stored on this device, never in public search.
        </Text>
      </View>

      {dates.length === 0 ? (
        <StateView
          icon="favorite-border"
          title="No dates yet"
          body="Add a birthday, an anniversary, or a day you want to remember. It stays on this device."
          actionLabel="Add your first date"
          onAction={() => setSheetOpen(true)}
        />
      ) : (
        <View style={{ rowGap: theme.spacing.sm }}>
          {dates.map((d) => (
            <PersonalDateCard key={d.id} personalDate={d} date={d.date} />
          ))}
        </View>
      )}

      <Button label="Add a date" icon="add" onPress={() => setSheetOpen(true)} fullWidth />

      <Sheet visible={sheetOpen} onClose={() => setSheetOpen(false)} title="Add a personal date">
        <TextField
          label="What is it?"
          value={name}
          onChangeText={setName}
          placeholder="Ada's birthday, work anniversary, memorial"
          error={nameError}
          autoFocus
          maxLength={60}
        />
        <TextField
          label="Date"
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          helper="Date-only: no time zone, no time of day. Recurrence comes next."
        />
        <Card>
          <Text variant="caption" color="textMuted">
            Scaffold note: this form validates and explains storage, but persistence arrives with
            the local database step (Option A in the build plan). Nothing entered here is saved yet.
          </Text>
        </Card>
        <Button label="Save date" onPress={() => setSheetOpen(false)} fullWidth disabled={!name || !date} />
      </Sheet>
    </ScrollView>
  );
}
