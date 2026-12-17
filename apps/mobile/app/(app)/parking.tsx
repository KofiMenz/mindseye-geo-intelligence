import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { api } from '@/lib/api';

interface Facility {
  id: string;
  name: string;
}

interface Availability {
  total: number;
  available: number;
  occupied: number;
  occupancyRate: number;
}

interface Session {
  id: string;
  status: string;
  bay?: { bayCode: string };
}

const GEO = '#0879D1';
const TEAL = '#16B89A';
const NAVY = '#071B33';

export default function ParkingScreen() {
  const [facilityId, setFacilityId] = useState<string | null>(null);
  const [facilityName, setFacilityName] = useState('');
  const [avail, setAvail] = useState<Availability | null>(null);
  const [active, setActive] = useState<Session | null>(null);
  const [plate, setPlate] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (fid: string) => {
    try {
      const [a, sessions] = await Promise.all([
        api.get<Availability>(`/facilities/${fid}/parking/availability`),
        api.get<Session[]>(`/parking/sessions?facilityId=${fid}&status=active&take=5`),
      ]);
      setAvail(a);
      setActive(sessions[0] ?? null);
    } catch {
      // facility may have no bays yet
    }
  }, []);

  useEffect(() => {
    api
      .get<Facility[]>('/facilities')
      .then((f) => {
        if (f.length) {
          setFacilityId(f[0].id);
          setFacilityName(f[0].name);
          void load(f[0].id);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load'));
  }, [load]);

  const start = async () => {
    if (!facilityId || !plate.trim()) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const r = await api.post<{ bay: { bayCode: string }; vehicle: { plateNumber: string } }>(
        '/parking/sessions/start',
        { facilityId, plateNumber: plate.trim(), entryMethod: 'app' },
      );
      setNotice(`Parked in bay ${r.bay.bayCode}`);
      setPlate('');
      await load(facilityId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start session');
    } finally {
      setBusy(false);
    }
  };

  const end = async () => {
    if (!active) return;
    setBusy(true);
    setError(null);
    try {
      await api.post(`/parking/sessions/${active.id}/end`, {});
      setNotice('Session ended');
      if (facilityId) await load(facilityId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not end session');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>{facilityName || 'Smart parking'}</Text>

      {avail && (
        <View style={styles.availRow}>
          <View style={styles.availCard}>
            <Text style={[styles.availNum, { color: TEAL }]}>{avail.available}</Text>
            <Text style={styles.availLabel}>free</Text>
          </View>
          <View style={styles.availCard}>
            <Text style={[styles.availNum, { color: GEO }]}>{avail.occupied}</Text>
            <Text style={styles.availLabel}>occupied</Text>
          </View>
          <View style={styles.availCard}>
            <Text style={styles.availNum}>{avail.total}</Text>
            <Text style={styles.availLabel}>total</Text>
          </View>
        </View>
      )}

      {active ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Active session</Text>
          <Text style={styles.cardSub}>Bay {active.bay?.bayCode ?? '—'}</Text>
          <Pressable style={[styles.btn, { backgroundColor: '#DC2626' }]} onPress={end} disabled={busy}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>End session</Text>}
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Park here</Text>
          <TextInput
            style={styles.input}
            placeholder="Plate number"
            autoCapitalize="characters"
            value={plate}
            onChangeText={setPlate}
          />
          <Pressable style={[styles.btn, { backgroundColor: GEO }]} onPress={start} disabled={busy || !plate.trim()}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Find bay & park</Text>}
          </Pressable>
        </View>
      )}

      {error && <Text style={styles.error}>{error}</Text>}
      {notice && <Text style={styles.notice}>{notice}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA' },
  title: { fontSize: 22, fontWeight: '800', color: NAVY, marginBottom: 16 },
  availRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  availCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  availNum: { fontSize: 26, fontWeight: '800' },
  availLabel: { fontSize: 11, color: '#64748B', textTransform: 'uppercase', marginTop: 2 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: NAVY },
  cardSub: { fontSize: 13, color: '#64748B', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
    fontSize: 15,
    color: NAVY,
  },
  btn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 14 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  error: { color: '#DC2626', fontSize: 13, marginTop: 12 },
  notice: { color: TEAL, fontSize: 13, marginTop: 12, fontWeight: '600' },
});
