import { Redirect } from 'expo-router';
import { getSession } from '@/lib/api';

export default function Index() {
  return <Redirect href={getSession() ? '/(app)/home' : '/login'} />;
}
