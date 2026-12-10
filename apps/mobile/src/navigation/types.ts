import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type RootTabParamList = {
  Home: undefined;
  Explore: undefined;
  Calendar: undefined;
  MyDates: undefined;
  Ideas: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  Settings: undefined;
  SystemStates: undefined;
  ObservanceDetail: { id: string };
};

/**
 * Tabs and stack are flattened into one navigation type so a screen can move
 * between them without composite-props gymnastics at every call site.
 */
export type AppNavigation = NativeStackNavigationProp<RootStackParamList & RootTabParamList>;

export function useAppNavigation(): AppNavigation {
  return useNavigation<AppNavigation>();
}
