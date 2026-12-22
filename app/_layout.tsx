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
        <Stack.Screen name="index" options={{ title: 'My Decks', headerShown: false }} />
        <Stack.Screen
          name="decks/new"
          options={{ title: 'New deck', presentation: 'fullScreenModal' }}
        />
        <Stack.Screen name="decks/[id]/index" options={{ title: '' }} />
        <Stack.Screen
          name="decks/[id]/settings"
          options={{
            title: 'Deck settings',
            presentation: 'formSheet',
            sheetAllowedDetents: [0.9],
            sheetGrabberVisible: true,
            sheetCornerRadius: 16,
          }}
        />
        <Stack.Screen name="decks/[id]/cards" options={{ title: 'Cards' }} />
        <Stack.Screen
          name="decks/[id]/notes/new"
          options={{ title: 'New card', presentation: 'fullScreenModal', headerShown: false }}
        />
        <Stack.Screen
          name="decks/[id]/import"
          options={{ title: 'Paste import', presentation: 'fullScreenModal', headerShown: false }}
        />
        <Stack.Screen
          name="notes/[noteId]"
          options={{ title: 'Edit card', presentation: 'fullScreenModal', headerShown: false }}
        />
      </Stack>
      <StatusBar style="auto" />
    </DatabaseProvider>
  );
}
