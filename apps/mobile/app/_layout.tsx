import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { loadSession } from '@/lib/api';

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void loadSession().finally(() => setReady(true));
  }, []);

  if (!ready) return null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#071B33' },
        headerTintColor: '#FFFFFF',
        headerTitleStyle: { fontWeight: '700' },
        contentStyle: { backgroundColor: '#F5F7FA' },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'MindsEYE Geo' }} />
      <Stack.Screen name="login" options={{ title: 'Sign in' }} />
      <Stack.Screen name="(app)" options={{ headerShown: false }} />
    </Stack>
  );
}
