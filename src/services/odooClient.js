// Thin JSON-RPC client for Odoo's external API.
// Works against any Odoo 14+ instance without extra modules —
// only the optional custom fields on hr.attendance need to exist
// if you want photo/GPS synced (see README).

async function jsonRpc(baseUrl, service, method, args) {
  const res = await fetch(`${baseUrl}/jsonrpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'call',
      params: { service, method, args },
      id: Math.floor(Math.random() * 1e6),
    }),
  });

  if (!res.ok) {
    throw new Error(`Network error (${res.status}) contacting Odoo.`);
  }

  const data = await res.json();
  if (data.error) {
    const msg =
      (data.error.data && data.error.data.message) ||
      data.error.message ||
      'Odoo RPC error';
    throw new Error(msg);
  }
  return data.result;
}

export async function odooAuthenticate({ url, db, user, pass }) {
  if (!url || !db || !user || !pass) {
    throw new Error('URL, database, username and password are all required.');
  }
  const cleanUrl = url.replace(/\/$/, '');
  const uid = await jsonRpc(cleanUrl, 'common', 'authenticate', [db, user, pass, {}]);
  if (!uid) throw new Error('Invalid credentials.');
  return uid;
}

async function execute(creds, uid, model, method, args, kwargs) {
  const cleanUrl = creds.url.replace(/\/$/, '');
  return jsonRpc(cleanUrl, 'object', 'execute_kw', [
    creds.db,
    uid,
    creds.pass,
    model,
    method,
    args,
    kwargs || {},
  ]);
}

export async function resolveEmployeeId(creds, uid, manualEmpId) {
  if (manualEmpId) return parseInt(manualEmpId, 10);
  const ids = await execute(creds, uid, 'hr.employee', 'search', [[['user_id', '=', uid]]], {
    limit: 1,
  });
  if (!ids || !ids.length) {
    throw new Error('No hr.employee linked to this login. Set Employee ID manually in Settings.');
  }
  return ids[0];
}

// entry: { lat, lng, photoBase64, time: 'YYYY-MM-DD HH:MM:SS' }
export async function createCheckIn(creds, uid, employeeId, entry, fieldConfig) {
  const vals = {
    employee_id: employeeId,
    check_in: entry.time,
  };
  if (fieldConfig.fieldPhotoIn && entry.photoBase64) vals[fieldConfig.fieldPhotoIn] = entry.photoBase64;
  if (fieldConfig.fieldLatIn && entry.lat != null) vals[fieldConfig.fieldLatIn] = entry.lat;
  if (fieldConfig.fieldLngIn && entry.lng != null) vals[fieldConfig.fieldLngIn] = entry.lng;
  return execute(creds, uid, 'hr.attendance', 'create', [vals]);
}

export async function writeCheckOut(creds, uid, attendanceId, entry, fieldConfig) {
  const vals = { check_out: entry.time };
  if (fieldConfig.fieldPhotoOut && entry.photoBase64) vals[fieldConfig.fieldPhotoOut] = entry.photoBase64;
  if (fieldConfig.fieldLatOut && entry.lat != null) vals[fieldConfig.fieldLatOut] = entry.lat;
  if (fieldConfig.fieldLngOut && entry.lng != null) vals[fieldConfig.fieldLngOut] = entry.lng;
  return execute(creds, uid, 'hr.attendance', 'write', [[attendanceId], vals]);
}
