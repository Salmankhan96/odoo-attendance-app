import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { colors, spacing, radii } from '../theme/colors';
import { useApp } from '../context/AppContext';
import { captureLocation } from '../services/location';

function fmtElapsed(ms) {
  const s = Math.floor(ms / 1000);
  const hh = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export default function HomeScreen() {
  const { checkedIn, checkInAt, punch, isConfigured } = useApp();
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState('00:00:00');
  const [gpsLabel, setGpsLabel] = useState('—');
  const [accLabel, setAccLabel] = useState('—');
  const [lastPhoto, setLastPhoto] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (checkedIn && checkInAt) {
      timerRef.current = setInterval(() => setElapsed(fmtElapsed(Date.now() - checkInAt)), 1000);
    } else {
      clearInterval(timerRef.current);
      setElapsed('00:00:00');
    }
    return () => clearInterval(timerRef.current);
  }, [checkedIn, checkInAt]);

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error('Camera permission denied.');
    const result = await ImagePicker.launchCameraAsync({
      base64: true,
      quality: 0.5,
      cameraType: ImagePicker.CameraType.front,
    });
    if (result.canceled) return null;
    return result.assets[0];
  };

  const onPunch = async () => {
    setBusy(true);
    const type = checkedIn ? 'out' : 'in';
    try {
      setGpsLabel('Locating…');
      const loc = await captureLocation();
      setGpsLabel(`${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`);
      setAccLabel(`±${Math.round(loc.accuracy)} m`);

      const photo = await takePhoto();
      if (photo) setLastPhoto(photo.uri);

      await punch({
        type,
        lat: loc.lat,
        lng: loc.lng,
        accuracy: loc.accuracy,
        photoBase64: photo ? photo.base64 : null,
      });

      Alert.alert(
        type === 'in' ? 'Checked in' : 'Checked out',
        isConfigured ? 'Synced to Odoo.' : 'Saved locally — connect Odoo in Settings to sync.'
      );
    } catch (e) {
      Alert.alert('Punch failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.statusStrip}>
        <View style={styles.statusLeft}>
          <View style={[styles.dot, checkedIn ? styles.dotOn : styles.dotOff]} />
          <Text style={styles.statusLabel}>{checkedIn ? 'ON SITE' : 'OFF SITE'}</Text>
        </View>
        <Text style={styles.timer}>{elapsed}</Text>
      </View>

      <View style={styles.badgeWrap}>
        <View style={[styles.ring, busy && styles.ringPulse]}>
          {lastPhoto ? (
            <Image source={{ uri: lastPhoto }} style={styles.badgePhoto} />
          ) : (
            <Pressable
              style={[styles.punchBtn, checkedIn && styles.punchBtnOut]}
              onPress={onPunch}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator color={colors.ink} />
              ) : (
                <>
                  <Text style={styles.punchLabel}>{checkedIn ? 'CHECK OUT' : 'CHECK IN'}</Text>
                  <Text style={styles.punchSub}>TAP TO PUNCH</Text>
                </>
              )}
            </Pressable>
          )}
        </View>
        <Text style={styles.hint}>
          {checkedIn
            ? "You're clocked in. Tap to check out with a fresh photo + location."
            : 'Captures your photo + GPS location and syncs to Odoo Attendance.'}
        </Text>
      </View>

      <View style={styles.readout}>
        <Row k="GPS" v={gpsLabel} />
        <Row k="ACCURACY" v={accLabel} />
        <Row k="ODOO" v={isConfigured ? 'Connected' : 'Not connected'} ok={isConfigured} />
      </View>
    </View>
  );
}

function Row({ k, v, ok }) {
  return (
    <View style={styles.readoutRow}>
      <Text style={styles.readoutKey}>{k}</Text>
      <Text style={[styles.readoutVal, ok && { color: colors.amber }]}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink, padding: spacing.lg, paddingTop: 24 },
  statusStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    padding: 14,
    marginBottom: spacing.xl,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  dotOn: { backgroundColor: colors.amber },
  dotOff: { backgroundColor: colors.coral },
  statusLabel: { color: colors.paper, fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  timer: { color: colors.paperDim, fontFamily: 'monospace', fontSize: 15 },

  badgeWrap: { alignItems: 'center', marginBottom: spacing.xl },
  ring: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: colors.hairline,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  ringPulse: { borderColor: colors.amber },
  badgePhoto: { width: '92%', height: '92%', borderRadius: 100 },
  punchBtn: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  punchBtnOut: { backgroundColor: colors.coral },
  punchLabel: { fontWeight: '700', fontSize: 16, letterSpacing: 1, color: colors.ink },
  punchSub: { fontFamily: 'monospace', fontSize: 10, color: colors.ink, opacity: 0.7, marginTop: 4 },
  hint: {
    fontFamily: 'monospace',
    fontSize: 11,
    color: colors.mist,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 17,
  },

  readout: {
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.hairline,
    borderRadius: radii.md,
    padding: 14,
  },
  readoutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  readoutKey: { fontFamily: 'monospace', fontSize: 11, color: colors.mist },
  readoutVal: { fontFamily: 'monospace', fontSize: 11, color: colors.paper },
});
