import { useNavigation, type NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type RootTabParamList = {
  Home: undefined;
  Explore: undefined;
  Calendar: undefined;
  /**
   * `add` and `edit` are timestamps: a new value acts once, an old one is
   * ignored. `anchor` pre-fills the date, so "add one here" from the calendar
   * opens the form with that day already chosen.
   */
  MyDates: { add?: number; edit?: { id: string; at: number }; anchor?: string } | undefined;
  Ideas: undefined;
};

export type RootStackParamList = {
  /** The tab navigator, addressable from a link (`mtd://dates`). */
  Tabs: NavigatorScreenParams<RootTabParamList>;
  Settings: undefined;
  SystemStates: undefined;
  /** The policy, offline. Store listings link to the web copy at mtd.name.ng. */
  Privacy: undefined;
  ObservanceDetail: { id: string };
  /**
   * A URL or deep link that matches no screen. Reachable only from the web's
   * catch-all or a bad `mtd://` link, never from a button.
   */
  NotFound: undefined;
};

/**
 * Tabs and stack are flattened into one navigation type so a screen can move
 * between them without composite-props gymnastics at every call site.
 */
export type AppNavigation = NativeStackNavigationProp<RootStackParamList & RootTabParamList>;

export function useAppNavigation(): AppNavigation {
  return useNavigation<AppNavigation>();
}
