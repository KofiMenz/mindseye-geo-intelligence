import { Redirect, Tabs } from 'expo-router';
import { getSession, clearSession } from '@/lib/api';

export default function AppLayout() {
  if (!getSession()) {
    clearSession();
    return <Redirect href="/login" />;
  }
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#0879D1',
        tabBarInactiveTintColor: '#64748B',
        headerStyle: { backgroundColor: '#071B33' },
        headerTintColor: '#fff',
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home' }} />
      <Tabs.Screen name="map" options={{ title: 'Map' }} />
      <Tabs.Screen name="parking" options={{ title: 'Parking' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
