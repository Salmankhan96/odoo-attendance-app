import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

// Sensitive credentials go in SecureStore (Keychain / Keystore backed).
// Everything else (non-sensitive config, punch history, offline queue)
// goes in AsyncStorage.

const KEYS = {
  CREDENTIALS: 'sitepunch.credentials', // { url, db, user, pass }
  FIELD_CONFIG: 'sitepunch.fieldConfig', // custom field names + employeeId
  PUNCH_LOG: 'sitepunch.punchLog', // array of punch entries
  CURRENT_ATTENDANCE_ID: 'sitepunch.currentAttendanceId',
};

export async function saveCredentials(creds) {
  await SecureStore.setItemAsync(KEYS.CREDENTIALS, JSON.stringify(creds));
}

export async function loadCredentials() {
  const raw = await SecureStore.getItemAsync(KEYS.CREDENTIALS);
  return raw ? JSON.parse(raw) : null;
}

export async function clearCredentials() {
  await SecureStore.deleteItemAsync(KEYS.CREDENTIALS);
}

export async function saveFieldConfig(cfg) {
  await AsyncStorage.setItem(KEYS.FIELD_CONFIG, JSON.stringify(cfg));
}

export async function loadFieldConfig() {
  const raw = await AsyncStorage.getItem(KEYS.FIELD_CONFIG);
  return raw
    ? JSON.parse(raw)
    : {
        empId: '',
        fieldPhotoIn: '',
        fieldLatIn: '',
        fieldLngIn: '',
        fieldPhotoOut: '',
        fieldLatOut: '',
        fieldLngOut: '',
      };
}

export async function loadPunchLog() {
  const raw = await AsyncStorage.getItem(KEYS.PUNCH_LOG);
  return raw ? JSON.parse(raw) : [];
}

export async function savePunchLog(log) {
  await AsyncStorage.setItem(KEYS.PUNCH_LOG, JSON.stringify(log));
}

export async function loadCurrentAttendanceId() {
  const raw = await AsyncStorage.getItem(KEYS.CURRENT_ATTENDANCE_ID);
  return raw ? JSON.parse(raw) : null;
}

export async function saveCurrentAttendanceId(id) {
  if (id === null || id === undefined) {
    await AsyncStorage.removeItem(KEYS.CURRENT_ATTENDANCE_ID);
  } else {
    await AsyncStorage.setItem(KEYS.CURRENT_ATTENDANCE_ID, JSON.stringify(id));
  }
}
