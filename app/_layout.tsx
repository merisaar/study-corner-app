import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { DatabaseProvider } from '../src/db/DatabaseProvider';
import { useTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { colors } = useTheme();

  return (
    <DatabaseProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'StudyCorner' }} />
        <Stack.Screen name="decks/new" options={{ title: 'New deck' }} />
        <Stack.Screen name="decks/[id]/index" options={{ title: '' }} />
        <Stack.Screen name="decks/[id]/settings" options={{ title: 'Deck settings' }} />
        <Stack.Screen name="decks/[id]/notes/new" options={{ title: 'New note' }} />
        <Stack.Screen name="notes/[noteId]" options={{ title: 'Edit note' }} />
      </Stack>
      <StatusBar style="auto" />
    </DatabaseProvider>
  );
}
