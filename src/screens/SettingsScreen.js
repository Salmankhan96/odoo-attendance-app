import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, ScrollView, Alert, ActivityIndicator } from 'react-native';
import { colors, spacing, radii } from '../theme/colors';
import { useApp } from '../context/AppContext';

export default function SettingsScreen() {
  const { credentials, logout, fieldConfig, updateFieldConfig, retryFailedSyncs } = useApp();
  const [cfg, setCfg] = useState(fieldConfig || {});
  const [busy, setBusy] = useState(false);

  const set = (key) => (val) => setCfg((prev) => ({ ...prev, [key]: val }));

  const onSave = async () => {
    await updateFieldConfig(cfg);
    Alert.alert('Saved', 'Field mapping updated.');
  };

  const onRetry = async () => {
    setBusy(true);
    try {
      const { retried, failed } = await retryFailedSyncs();
      Alert.alert('Sync retry', `${retried} synced, ${failed} still failing.`);
    } catch (e) {
      Alert.alert('Retry failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
      <Text style={styles.section}>Connection</Text>
      <View style={styles.card}>
        <Row label="URL" value={credentials?.url} />
        <Row label="Database" value={credentials?.db} />
        <Row label="User" value={credentials?.user} />
      </View>
      <Pressable style={styles.linkBtn} onPress={logout}>
        <Text style={styles.linkBtnText}>Disconnect / switch account</Text>
      </Pressable>

      <Text style={[styles.section, { marginTop: spacing.xl }]}>Employee</Text>
      <Field
        label="Employee ID (optional)"
        value={cfg.empId}
        onChangeText={set('empId')}
        placeholder="Leave blank to auto-detect from login"
      />

      <Text style={[styles.section, { marginTop: spacing.xl }]}>Custom Fields — Check In</Text>
      <Field label="Photo field" value={cfg.fieldPhotoIn} onChangeText={set('fieldPhotoIn')} placeholder="x_checkin_photo" />
      <Field label="Latitude field" value={cfg.fieldLatIn} onChangeText={set('fieldLatIn')} placeholder="x_checkin_lat" />
      <Field label="Longitude field" value={cfg.fieldLngIn} onChangeText={set('fieldLngIn')} placeholder="x_checkin_lng" />

      <Text style={[styles.section, { marginTop: spacing.xl }]}>Custom Fields — Check Out</Text>
      <Field label="Photo field" value={cfg.fieldPhotoOut} onChangeText={set('fieldPhotoOut')} placeholder="x_checkout_photo" />
      <Field label="Latitude field" value={cfg.fieldLatOut} onChangeText={set('fieldLatOut')} placeholder="x_checkout_lat" />
      <Field label="Longitude field" value={cfg.fieldLngOut} onChangeText={set('fieldLngOut')} placeholder="x_checkout_lng" />

      <Pressable style={styles.btn} onPress={onSave}>
        <Text style={styles.btnLabel}>SAVE FIELD MAPPING</Text>
      </Pressable>

      <Pressable style={[styles.btn, styles.btnOutline]} onPress={onRetry} disabled={busy}>
        {busy ? <ActivityIndicator color={colors.amber} /> : <Text style={[styles.btnLabel, { color: colors.amber }]}>RETRY FAILED SYNCS</Text>}
      </Pressable>
    </ScrollView>
  );
}

function Row({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoKey}>{label}</Text>
      <Text style={styles.infoVal} numberOfLines={1}>{value || '—'}</Text>
    </View>
  );
}

function Field(props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={colors.mist}
        autoCapitalize="none"
        {...props}
        value={props.value || ''}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink },
  section: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.mist,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    padding: 12,
  },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  infoKey: { fontFamily: 'monospace', fontSize: 11, color: colors.mist },
  infoVal: { fontFamily: 'monospace', fontSize: 11, color: colors.paper, flexShrink: 1, marginLeft: 12 },
  linkBtn: { marginTop: 10 },
  linkBtnText: { fontFamily: 'monospace', fontSize: 11, color: colors.coral, textDecorationLine: 'underline' },
  field: { marginBottom: spacing.sm },
  label: {
    fontFamily: 'monospace',
    fontSize: 10,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.mist,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.panel2,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.paper,
    fontFamily: 'monospace',
    fontSize: 12.5,
  },
  btn: {
    backgroundColor: colors.amber,
    borderRadius: radii.sm,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  btnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.amber,
  },
  btnLabel: { color: colors.ink, fontWeight: '700', fontSize: 12, letterSpacing: 1 },
});
