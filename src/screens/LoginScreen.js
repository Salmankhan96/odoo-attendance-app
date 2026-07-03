import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { colors, spacing, radii } from '../theme/colors';
import { useApp } from '../context/AppContext';

export default function LoginScreen() {
  const { login } = useApp();
  const [url, setUrl] = useState('');
  const [db, setDb] = useState('');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const onSubmit = async () => {
    setError(null);
    setBusy(true);
    try {
      await login({ url: url.trim().replace(/\/$/, ''), db: db.trim(), user: user.trim(), pass });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.brand}>
          SITE<Text style={{ color: colors.amber }}>PUNCH</Text>
        </Text>
        <Text style={styles.sub}>Connect to your Odoo instance to begin.</Text>

        <Field label="Odoo URL" value={url} onChangeText={setUrl} placeholder="https://yourcompany.odoo.com" autoCapitalize="none" keyboardType="url" />
        <Field label="Database name" value={db} onChangeText={setDb} placeholder="yourcompany" autoCapitalize="none" />
        <Field label="Username / email" value={user} onChangeText={setUser} placeholder="employee@company.com" autoCapitalize="none" keyboardType="email-address" />
        <Field label="Password or API key" value={pass} onChangeText={setPass} placeholder="••••••••" secureTextEntry />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={[styles.btn, busy && styles.btnDisabled]} onPress={onSubmit} disabled={busy}>
          {busy ? <ActivityIndicator color={colors.ink} /> : <Text style={styles.btnLabel}>CONNECT</Text>}
        </Pressable>

        <Text style={styles.hint}>
          Credentials are stored securely on this device (Keychain / Keystore), never sent anywhere except your Odoo server.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field(props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={styles.input}
        placeholderTextColor={colors.mist}
        {...props}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.ink },
  container: { padding: spacing.lg, paddingTop: 80, paddingBottom: 60 },
  brand: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 2,
    color: colors.paper,
    marginBottom: 6,
  },
  sub: {
    fontFamily: 'monospace',
    fontSize: 12,
    color: colors.mist,
    marginBottom: spacing.xl,
  },
  field: { marginBottom: spacing.md },
  label: {
    fontFamily: 'monospace',
    fontSize: 10,
    letterSpacing: 1,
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
    paddingVertical: 12,
    color: colors.paper,
    fontFamily: 'monospace',
    fontSize: 13,
  },
  error: {
    color: colors.coral,
    fontFamily: 'monospace',
    fontSize: 12,
    marginBottom: spacing.md,
  },
  btn: {
    backgroundColor: colors.amber,
    borderRadius: radii.sm,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  btnDisabled: { opacity: 0.6 },
  btnLabel: {
    color: colors.ink,
    fontWeight: '700',
    letterSpacing: 1,
    fontSize: 13,
  },
  hint: {
    fontFamily: 'monospace',
    fontSize: 10.5,
    color: colors.mist,
    marginTop: spacing.lg,
    lineHeight: 16,
  },
});
