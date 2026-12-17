import { StyleSheet, Text, View } from 'react-native';

export default function ParkingScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.icon}>P</Text>
        <Text style={styles.title}>Smart parking</Text>
        <Text style={styles.sub}>
          Bay finding, session tracking and payments arrive in Phase 6.
          Vehicle registration and consent-based location sharing will be
          configured here.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7FA', justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  icon: { fontSize: 40, fontWeight: '800', color: '#0879D1' },
  title: { fontSize: 20, fontWeight: '800', color: '#071B33', marginTop: 8 },
  sub: { fontSize: 13, color: '#64748B', textAlign: 'center', marginTop: 8, lineHeight: 19 },
});
