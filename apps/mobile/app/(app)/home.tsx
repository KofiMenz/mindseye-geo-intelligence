import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, getSession } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
  type: string;
}

export default function HomeScreen() {
  const session = getSession();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Facility[]>('/facilities')
      .then(setFacilities)
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'));
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.greeting}>Welcome back,</Text>
      <Text style={styles.name}>
        {session?.user.firstName} {session?.user.lastName}
      </Text>
      <Text style={styles.role}>{session?.user.role?.replace(/_/g, ' ')}</Text>

      {error && <Text style={styles.error}>{error}</Text>}

      <Text style={styles.section}>Your facilities</Text>
      {facilities.map((f) => (
        <View key={f.id} style={styles.card}>
          <Text style={styles.cardTitle}>{f.name}</Text>
          <Text style={styles.cardSub}>{f.type.replace(/_/g, ' ')}</Text>
        </View>
      ))}
      {facilities.length === 0 && !error && (
        <Text style={styles.empty}>No facilities linked to your account yet.</Text>
      )}

      <View style={styles.notice}>
        <Text style={styles.noticeTitle}>Privacy first</Text>
        <Text style={styles.noticeText}>
          Location tracking is off until you grant consent. Manage permissions
          anytime in Profile. We comply with Ghana's Data Protection Act 2012
          (Act 843) — no covert tracking, ever.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  greeting: { fontSize: 14, color: '#64748B' },
  name: { fontSize: 24, fontWeight: '800', color: '#071B33', marginTop: 2 },
  role: { fontSize: 12, color: '#16B89A', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 },
  section: { fontSize: 13, fontWeight: '700', color: '#071B33', marginTop: 24, marginBottom: 10, textTransform: 'uppercase' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#071B33' },
  cardSub: { fontSize: 12, color: '#64748B', marginTop: 2, textTransform: 'capitalize' },
  empty: { color: '#94A3B8', fontSize: 14, textAlign: 'center', marginTop: 12 },
  error: { color: '#DC2626', fontSize: 13, marginTop: 8 },
  notice: {
    marginTop: 28,
    backgroundColor: '#071B33',
    borderRadius: 14,
    padding: 18,
  },
  noticeTitle: { color: '#16B89A', fontWeight: '700', fontSize: 13, textTransform: 'uppercase', letterSpacing: 1 },
  noticeText: { color: '#CBD5E1', fontSize: 13, marginTop: 8, lineHeight: 19 },
});
