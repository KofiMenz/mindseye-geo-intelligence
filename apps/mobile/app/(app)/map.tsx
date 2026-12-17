import { StyleSheet, Text, View } from 'react-native';

export default function MapScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.mapPlaceholder}>
        <Text style={styles.mapIcon}>◎</Text>
        <Text style={styles.mapTitle}>Facility map</Text>
        <Text style={styles.mapSub}>
          Interactive 2D/3D maps arrive in Phase 5 (navigation).{`\n`}
          Outdoor geofence evaluation is live via the API.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E2E8F0', justifyContent: 'center', padding: 24 },
  mapPlaceholder: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  mapIcon: { fontSize: 48, color: '#0879D1' },
  mapTitle: { fontSize: 20, fontWeight: '800', color: '#071B33', marginTop: 8 },
  mapSub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 8, lineHeight: 19 },
});
