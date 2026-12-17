import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, clearSession, getSession } from '@/lib/api';

export default function ProfileScreen() {
  const router = useRouter();
  const session = getSession();

  const recordConsent = async (granted: boolean) => {
    await api.post('/auth/consent', {
      purpose: 'location_tracking',
      granted,
      policyVersion: '1.0',
    });
  };

  const logout = () => {
    clearSession();
    router.replace('/login');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.card}>
        <Text style={styles.name}>
          {session?.user.firstName} {session?.user.lastName}
        </Text>
        <Text style={styles.email}>{session?.user.email}</Text>
        <Text style={styles.role}>{session?.user.role?.replace(/_/g, ' ')}</Text>
      </View>

      <Text style={styles.section}>Privacy & consent</Text>
      <View style={styles.card}>
        <Text style={styles.consentTitle}>Location tracking</Text>
        <Text style={styles.consentText}>
          Used only for navigation, geofence alerts and consented analytics.
          You can revoke at any time — revocation takes effect immediately.
        </Text>
        <View style={styles.consentButtons}>
          <Pressable style={[styles.consentBtn, { backgroundColor: '#16B89A' }]}
            onPress={() => void recordConsent(true)}>
            <Text style={styles.consentBtnText}>Grant consent</Text>
          </Pressable>
          <Pressable style={[styles.consentBtn, { backgroundColor: '#F1F5F9' }]}
            onPress={() => void recordConsent(false)}>
            <Text style={[styles.consentBtnText, { color: '#334155' }]}>Revoke</Text>
          </Pressable>
        </View>
      </View>

      <Pressable style={styles.logout} onPress={logout}>
        <Text style={styles.logoutText}>Sign out</Text>
      </Pressable>

      <Text style={styles.legal}>
        MindsEYE Geo Intelligence · MindsEYE Cr8tive Ltd.{`\n`}
        Compliant with Ghana Data Protection Act 2012 (Act 843).
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  name: { fontSize: 18, fontWeight: '800', color: '#071B33' },
  email: { fontSize: 13, color: '#64748B', marginTop: 2 },
  role: { fontSize: 11, color: '#16B89A', textTransform: 'uppercase', letterSpacing: 1, marginTop: 6 },
  section: { fontSize: 13, fontWeight: '700', color: '#071B33', textTransform: 'uppercase', marginTop: 12, marginBottom: 10 },
  consentTitle: { fontSize: 15, fontWeight: '700', color: '#071B33' },
  consentText: { fontSize: 13, color: '#64748B', marginTop: 6, lineHeight: 19 },
  consentButtons: { flexDirection: 'row', gap: 10, marginTop: 14 },
  consentBtn: { flex: 1, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  consentBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  logout: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  logoutText: { color: '#DC2626', fontWeight: '700', fontSize: 14 },
  legal: { fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 20, lineHeight: 16 },
});
