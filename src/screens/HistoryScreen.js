import React from 'react';
import { View, Text, StyleSheet, FlatList, Image } from 'react-native';
import { colors, spacing, radii } from '../theme/colors';
import { useApp } from '../context/AppContext';

export default function HistoryScreen() {
  const { punchLog } = useApp();
  const data = [...punchLog].reverse();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Punch Log</Text>
      {data.length === 0 ? (
        <Text style={styles.empty}>No punches yet.</Text>
      ) : (
        <FlatList
          data={data}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <LedgerRow item={item} />}
          contentContainerStyle={{ paddingBottom: 40 }}
        />
      )}
    </View>
  );
}

function LedgerRow({ item }) {
  const time = new Date(item.timestamp).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const gps = item.lat != null ? `${item.lat.toFixed(5)}, ${item.lng.toFixed(5)}` : 'no gps';

  return (
    <View style={styles.row}>
      {item.photoBase64 ? (
        <Image source={{ uri: `data:image/jpeg;base64,${item.photoBase64}` }} style={styles.thumb} />
      ) : (
        <View style={[styles.thumb, styles.thumbEmpty]} />
      )}
      <View style={styles.rowBody}>
        <Text style={[styles.type, item.type === 'in' ? styles.typeIn : styles.typeOut]}>
          {item.type === 'in' ? 'Check In' : 'Check Out'}
        </Text>
        <Text style={styles.meta}>
          {time} · {gps}
        </Text>
      </View>
      <View style={[styles.badge, styles[`badge_${item.syncStatus}`] || styles.badge_pending]}>
        <Text style={styles.badgeText}>{item.syncStatus}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink, padding: spacing.lg, paddingTop: 24 },
  title: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.mist,
    marginBottom: spacing.md,
  },
  empty: { fontFamily: 'monospace', fontSize: 12, color: colors.mist, textAlign: 'center', marginTop: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  thumb: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.panel2 },
  thumbEmpty: { borderWidth: 1, borderColor: colors.hairline },
  rowBody: { flex: 1 },
  type: { fontWeight: '700', fontSize: 12, letterSpacing: 0.3 },
  typeIn: { color: colors.amber },
  typeOut: { color: colors.coral },
  meta: { fontFamily: 'monospace', fontSize: 10.5, color: colors.mist, marginTop: 2 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badge_synced: { backgroundColor: colors.amberDim },
  badge_pending: { backgroundColor: colors.panel2, borderWidth: 1, borderColor: colors.hairline },
  badge_offline: { backgroundColor: colors.panel2, borderWidth: 1, borderColor: colors.hairline },
  badge_failed: { backgroundColor: colors.coralDim },
  badgeText: {
    fontFamily: 'monospace',
    fontSize: 9,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.paper,
  },
});
