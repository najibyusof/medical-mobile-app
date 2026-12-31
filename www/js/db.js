// Local cache adapter.
// On an Android device the data is stored in an encrypted SQLite database (SQLCipher via cordova-sqlcipher-adapter).
// In a desktop browser preview the same key/value API falls back to localStorage so the UI can be tested.
const PREFIX = 'mfh_mobile_kv_';
let sqlite = null;
let mode = 'local';

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    sqlite.transaction((tx) => {
      tx.executeSql(sql, params, (t, res) => resolve(res), (t, err) => { reject(err); return false; });
    }, (err) => reject(err));
  });
}

async function deriveKey() {
  const uuid = (window.device && window.device.uuid) || localStorage.getItem('mfh_m_uuid') || '';
  if (!uuid) return null;
  const data = new TextEncoder().encode('mfh-sqlcipher-v1:' + uuid);
  if (window.crypto && window.crypto.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return null;
}

export async function initDb() {
  if (window.sqlitePlugin && window.sqlitePlugin.openDatabase) {
    try {
      const key = await deriveKey();
      const opts = { name: 'myfamily_health.db', location: 'default' };
      if (key) opts.key = key;
      sqlite = window.sqlitePlugin.openDatabase(opts);
      await run('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
      mode = 'sqlcipher';
    } catch (e) {
      sqlite = null;
      mode = 'local';
    }
  }
  return mode;
}

export function storageMode() { return mode; }

export async function getItem(key) {
  if (sqlite) {
    const res = await run('SELECT v FROM kv WHERE k = ?', [key]);
    if (res.rows.length === 0) return null;
    try { return JSON.parse(res.rows.item(0).v); } catch (e) { return null; }
  }
  const raw = localStorage.getItem(PREFIX + key);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

export async function setItem(key, value) {
  const raw = JSON.stringify(value);
  if (sqlite) {
    await run('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', [key, raw]);
    return;
  }
  localStorage.setItem(PREFIX + key, raw);
}

export async function removeItem(key) {
  if (sqlite) {
    await run('DELETE FROM kv WHERE k = ?', [key]);
    return;
  }
  localStorage.removeItem(PREFIX + key);
}
