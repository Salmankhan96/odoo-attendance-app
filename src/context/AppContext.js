import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as Storage from '../services/storage';
import * as Odoo from '../services/odooClient';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const [credentials, setCredentials] = useState(null); // {url, db, user, pass}
  const [uid, setUid] = useState(null);
  const [fieldConfig, setFieldConfig] = useState(null);
  const [punchLog, setPunchLog] = useState([]);
  const [currentAttendanceId, setCurrentAttendanceId] = useState(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [checkInAt, setCheckInAt] = useState(null);

  // ---- bootstrap from persisted storage ----
  useEffect(() => {
    (async () => {
      const [creds, cfg, log, attId] = await Promise.all([
        Storage.loadCredentials(),
        Storage.loadFieldConfig(),
        Storage.loadPunchLog(),
        Storage.loadCurrentAttendanceId(),
      ]);
      setCredentials(creds);
      setFieldConfig(cfg);
      setPunchLog(log);
      setCurrentAttendanceId(attId);
      setCheckedIn(!!attId);
      if (attId) {
        const openEntry = [...log].reverse().find((e) => e.type === 'in');
        if (openEntry) setCheckInAt(openEntry.timestamp);
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (creds) => {
    const newUid = await Odoo.odooAuthenticate(creds);
    await Storage.saveCredentials(creds);
    setCredentials(creds);
    setUid(newUid);
    return newUid;
  }, []);

  const logout = useCallback(async () => {
    await Storage.clearCredentials();
    setCredentials(null);
    setUid(null);
  }, []);

  const ensureUid = useCallback(async () => {
    if (uid) return uid;
    const newUid = await Odoo.odooAuthenticate(credentials);
    setUid(newUid);
    return newUid;
  }, [uid, credentials]);

  const updateFieldConfig = useCallback(async (cfg) => {
    await Storage.saveFieldConfig(cfg);
    setFieldConfig(cfg);
  }, []);

  const addLogEntry = useCallback(async (entry) => {
    setPunchLog((prev) => {
      const next = [...prev, entry];
      Storage.savePunchLog(next);
      return next;
    });
  }, []);

  const updateLogEntry = useCallback(async (id, patch) => {
    setPunchLog((prev) => {
      const next = prev.map((e) => (e.id === id ? { ...e, ...patch } : e));
      Storage.savePunchLog(next);
      return next;
    });
  }, []);

  // Core punch action: type is 'in' or 'out'
  const punch = useCallback(
    async ({ type, lat, lng, accuracy, photoBase64 }) => {
      const now = new Date();
      const entry = {
        id: `${now.getTime()}`,
        type,
        lat,
        lng,
        accuracy,
        timestamp: now.getTime(),
        timeIso: now.toISOString().slice(0, 19).replace('T', ' '),
        photoBase64,
        syncStatus: credentials ? 'pending' : 'offline',
      };
      await addLogEntry(entry);

      if (credentials) {
        try {
          const activeUid = await ensureUid();
          const employeeId = await Odoo.resolveEmployeeId(credentials, activeUid, fieldConfig.empId);

          if (type === 'in') {
            const recId = await Odoo.createCheckIn(
              credentials,
              activeUid,
              employeeId,
              { ...entry, time: entry.timeIso },
              fieldConfig
            );
            setCurrentAttendanceId(recId);
            await Storage.saveCurrentAttendanceId(recId);
          } else {
            if (!currentAttendanceId) throw new Error('No open attendance record found to close.');
            await Odoo.writeCheckOut(
              credentials,
              activeUid,
              currentAttendanceId,
              { ...entry, time: entry.timeIso },
              fieldConfig
            );
            setCurrentAttendanceId(null);
            await Storage.saveCurrentAttendanceId(null);
          }
          await updateLogEntry(entry.id, { syncStatus: 'synced' });
        } catch (e) {
          await updateLogEntry(entry.id, { syncStatus: 'failed', syncError: e.message });
          setCheckedIn(type === 'in');
          setCheckInAt(type === 'in' ? now.getTime() : null);
          throw e;
        }
      }

      setCheckedIn(type === 'in');
      setCheckInAt(type === 'in' ? now.getTime() : null);
      return entry;
    },
    [credentials, fieldConfig, currentAttendanceId, addLogEntry, updateLogEntry, ensureUid]
  );

  // Retry any punches that failed to sync (call from Settings or on reconnect)
  const retryFailedSyncs = useCallback(async () => {
    if (!credentials) return { retried: 0, failed: 0 };
    const activeUid = await ensureUid();
    const employeeId = await Odoo.resolveEmployeeId(credentials, activeUid, fieldConfig.empId);
    let retried = 0;
    let failed = 0;

    for (const entry of punchLog) {
      if (entry.syncStatus !== 'failed' && entry.syncStatus !== 'offline') continue;
      try {
        if (entry.type === 'in') {
          const recId = await Odoo.createCheckIn(
            credentials,
            activeUid,
            employeeId,
            { ...entry, time: entry.timeIso },
            fieldConfig
          );
          setCurrentAttendanceId(recId);
          await Storage.saveCurrentAttendanceId(recId);
        } else if (currentAttendanceId) {
          await Odoo.writeCheckOut(
            credentials,
            activeUid,
            currentAttendanceId,
            { ...entry, time: entry.timeIso },
            fieldConfig
          );
        }
        await updateLogEntry(entry.id, { syncStatus: 'synced' });
        retried += 1;
      } catch (e) {
        failed += 1;
      }
    }
    return { retried, failed };
  }, [credentials, fieldConfig, punchLog, currentAttendanceId, ensureUid, updateLogEntry]);

  const value = {
    loading,
    credentials,
    login,
    logout,
    fieldConfig,
    updateFieldConfig,
    punchLog,
    punch,
    checkedIn,
    checkInAt,
    retryFailedSyncs,
    isConfigured: !!credentials,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
