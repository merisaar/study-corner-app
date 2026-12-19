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
      </Stack>
      <StatusBar style="auto" />
    </DatabaseProvider>
  );
}
