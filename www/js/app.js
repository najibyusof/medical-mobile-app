import { configure, get, post } from './api.js';
import * as db from './db.js';
import { loadCache, saveCache, syncAll, clearCache } from './sync.js';
import { t, setLang, getLang } from './i18n.js';

const root = document.getElementById('app');
// Cordova Android serves the app from https://localhost, so check for Cordova first.
const isBrowserPreview = !window.cordova && /^https?:/.test(location.protocol) && /^(127\.0\.0\.1|localhost)$/.test(location.hostname);

const state = {
  token: null,
  user: null,
  deviceId: null,
  apiBase: null,
  lang: 'en',
  cache: null,
  online: navigator.onLine !== false,
  tab: 'overview',
  busy: false,
  notice: null,
  error: null,
  errorCode: null,
  storage: 'local',
  booted: false
};

// ---------- inline SVG icons ----------
const ICONS = {
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  family: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M12 17.5s-3-1.8-3-3.7a1.7 1.7 0 0 1 3-1 1.7 1.7 0 0 1 3 1c0 1.9-3 3.7-3 3.7z"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
  'chevron-left': '<polyline points="15 18 9 12 15 6"/>',
  'chevron-right': '<polyline points="9 6 15 12 9 18"/>',
  'arrow-right': '<line x1="4" y1="12" x2="20" y2="12"/><polyline points="14 6 20 12 14 18"/>',
  refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>',
  cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
  'cloud-off': '<path d="M22.6 16.9A5 5 0 0 0 18 10h-1.26a8 8 0 0 0-11.4-2.9"/><path d="M5.8 5.8A8 8 0 0 0 7 20h11"/><line x1="1" y1="1" x2="23" y2="23"/>',
  activity: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
  alert: '<path d="M10.3 3.9 1.9 18a2 2 0 0 0 1.7 3h16.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  meds: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6.5L4.8 18a2 2 0 0 0 1.7 3h11a2 2 0 0 0 1.7-3L14 9.5V3"/><path d="M7.5 15h9"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  shield: '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/><polyline points="9 12 11.2 14.2 15.2 10"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
  'check-circle': '<circle cx="12" cy="12" r="9"/><polyline points="8.5 12.5 11 15 15.5 9.5"/>',
  inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.5 5h13a2 2 0 0 1 1.8 1.1L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6l1.7-5.9A2 2 0 0 1 5.5 5z"/>',
  'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  server: '<rect x="2" y="3" width="20" height="8" rx="2"/><rect x="2" y="13" width="20" height="8" rx="2"/><line x1="6" y1="7" x2="6.01" y2="7"/><line x1="6" y1="17" x2="6.01" y2="17"/>'
};

function icon(name, cls) {
  return '<svg class="' + (cls || 'ic') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.info) + '</svg>';
}

function esc(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function fmtDate(value) {
  if (!value) return '\u2014';
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(state.lang === 'ms' ? 'ms-MY' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function fmtDateTime(value) {
  if (!value) return '\u2014';
  const d = new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleString(state.lang === 'ms' ? 'ms-MY' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function initials(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  return ((parts[0] || '?')[0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function age(dob) {
  if (!dob) return '';
  const b = new Date(dob);
  if (isNaN(b.getTime())) return '';
  const now = new Date();
  let years = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) years--;
  return state.lang === 'ms' ? years + ' tahun' : years + ' yrs';
}

function defaults() {
  return isBrowserPreview ? 'http://127.0.0.1:8077/api/v1' : 'http://10.0.2.2:8077/api/v1';
}

function ensureDeviceId() {
  let id = localStorage.getItem('mfh_m_device_id');
  if (!id) {
    const bytes = new Uint8Array(10);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    id = 'mob-' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('mfh_m_device_id', id);
  }
  return id;
}

function cacheValid() {
  return !!(state.cache && state.cache.expiresAt && state.cache.expiresAt > Date.now());
}

function patients() {
  if (!state.cache || !state.cache.patients) return [];
  return Object.values(state.cache.patients).sort((a, b) => String(a.profile.full_name || '').localeCompare(String(b.profile.full_name || '')));
}

function section(bundle, key) {
  return (bundle && bundle[key] && Array.isArray(bundle[key].items)) ? bundle[key].items : [];
}

function parseHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  const [name, param] = raw.split('/');
  return { name: name || (state.token ? 'home' : 'login'), param: param || '' };
}

function go(path) { location.hash = '#' + path; }

function configureApi() {
  configure({ baseUrl: state.apiBase, token: () => state.token });
}

// ---------- shared UI fragments ----------
function alerts() {
  let html = '';
  if (state.error) html += '<div class="alert alert-error">' + icon('alert', 'ic') + '<span>' + esc(state.error) + '</span></div>';
  if (state.notice) html += '<div class="alert alert-info">' + icon('check-circle', 'ic') + '<span>' + esc(state.notice) + '</span></div>';
  return html;
}

function topbar(title, back) {
  const left = back
    ? '<button type="button" class="back-btn" data-act="back" aria-label="' + esc(t('nav.back')) + '">' + icon('chevron-left', 'ic') + '</button>'
    : '<span class="brand-mark"><img src="img/logo.svg" alt=""></span>';
  const status = '<span class="status-pill ' + (state.online ? 'is-online' : 'is-offline') + '"><span class="dot"></span>' + esc(t(state.online ? 'home.online' : 'home.offline')) + '</span>';
  return '<header class="topbar">' + left + '<div class="title">' + esc(title) + '</div>' + status + '</header>';
}

function nav(active) {
  const items = [['home', 'home', 'nav.home'], ['family', 'family', 'nav.family'], ['patients', 'users', 'nav.patients'], ['timeline', 'clock', 'nav.timeline'], ['profile', 'user', 'nav.profile']];
  return '<nav class="nav">' + items.map(function (it) {
    return '<button type="button" class="' + (active === it[0] ? 'active' : '') + '" data-act="go" data-path="/' + it[0] + '">' + icon(it[1]) + '<span>' + esc(t(it[2])) + '</span></button>';
  }).join('') + '</nav>';
}

function shell(title, active, content, back, screenClass) {
  root.innerHTML = topbar(title, back) + '<main class="screen' + (screenClass ? ' ' + screenClass : '') + '">' + alerts() + content + '</main>' + nav(active);
}

function syncButton(label, variant) {
  const cls = variant === 'primary' ? 'btn-primary' : 'btn-hero';
  return '<button type="button" class="btn ' + cls + ' btn-block" data-act="sync" ' + (state.busy ? 'disabled' : '') + '>'
    + (state.busy ? '<span class="spinner"></span>' : icon('refresh', 'ic-sm'))
    + esc(state.busy ? t('home.syncing') : (label || t('home.sync'))) + '</button>';
}

function cacheBanner() {
  if (!state.cache) return '';
  if (cacheValid()) {
    return '<div class="alert alert-info">' + icon('check-circle', 'ic') + '<span>' + esc(t('home.cacheValid')) + ' ' + esc(fmtDateTime(state.cache.expiresAt)) + '.</span></div>';
  }
  return '<div class="alert alert-warn">' + icon('alert', 'ic') + '<span>' + esc(t(state.online ? 'home.cacheExpiredOnline' : 'home.cacheExpired')) + '</span></div>';
}

function emptyInner(message, iconName, compact) {
  return '<div class="empty' + (compact ? ' compact' : '') + '"><span class="empty-icon">' + icon(iconName || 'inbox', 'ic') + '</span><div>' + esc(message) + '</div></div>';
}

function emptyCard(message, iconName) {
  return '<div class="card empty">' + '<span class="empty-icon">' + icon(iconName || 'inbox', 'ic') + '</span><div>' + esc(message) + '</div></div>';
}

// ---------- login ----------
function renderLogin() {
  root.innerHTML = '<div class="login-page">'
    + '<main class="login-shell">'
    + '<section class="login-hero">'
    + '<span class="login-logo"><img src="img/logo.svg" alt=""></span>'
    + '<span class="login-brand">' + esc(t('app.name')) + '</span>'
    + '<h1>' + esc(t('login.headline')) + '</h1>'
    + '<p>' + esc(t('login.subtitle')) + '</p>'
    + '</section>'
    + '<div>'
    + alerts()
    + '<div class="login-card">'
    + '<h2>' + esc(t('login.formTitle')) + '</h2>'
    + '<form id="login-form" autocomplete="on">'
    + '<div class="field"><label for="email">' + esc(t('login.email')) + '</label><input id="email" type="email" required autocomplete="username" inputmode="email" placeholder="name@example.com"></div>'
    + '<div class="field"><label for="password">' + esc(t('login.password')) + '</label><input id="password" type="password" required autocomplete="current-password" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"></div>'
    + '<div class="field"><label for="server">' + esc(t('login.server')) + '</label><input id="server" type="url" required value="' + esc(state.apiBase) + '"></div>'
    + '<button class="btn btn-primary btn-block" type="submit" ' + (state.busy ? 'disabled' : '') + '>'
    + (state.busy ? '<span class="spinner"></span>' + esc(t('login.busy')) : icon('arrow-right', 'ic-sm') + esc(t('login.submit')))
    + '</button>'
    + '</form></div>'
    + '<div class="login-note">' + icon('lock', 'ic') + '<span>' + esc(t('login.readonly')) + '</span></div>'
    + '<p class="version">' + esc(t('profile.version')) + '</p>'
    + '</div>'
    + '</main>'
    + '</div>';
}

async function onLoginSubmit() {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const server = document.getElementById('server').value.trim().replace(/\/+$/, '');
  if (!email || !password || !server) return;
  state.apiBase = server;
  localStorage.setItem('mfh_m_api_base', server);
  configureApi();
  state.busy = true;
  state.error = null;
  state.errorCode = null;
  render();
  try {
    const res = await post('auth/login', {
      email,
      password,
      device_name: 'MyFamily Mobile',
      device_id: state.deviceId,
      platform: window.cordova ? 'android' : 'web'
    }, { auth: false });
    const data = res.data;
    state.token = data.token;
    state.user = data.user;
    configureApi();
    await db.setItem('session', { token: data.token, user: data.user });
    state.busy = false;
    state.cache = await loadCache();
    if (state.online) await doSync(false);
    state.busy = false;
    go('/home');
    render();
  } catch (e) {
    state.busy = false;
    state.error = e.status === 0 ? t('login.network') : t('login.failed');
    state.errorCode = 'login';
    render();
  }
}

// ---------- sync ----------
async function doSync(forceBootstrap) {
  if (!state.token) return;
  if (!state.online) {
    state.notice = null;
    state.error = t('msg.syncFailed');
    state.errorCode = 'sync';
    render();
    return;
  }
  state.busy = true;
  state.error = null;
  state.errorCode = null;
  state.notice = null;
  render();
  try {
    state.cache = await syncAll(state.deviceId, forceBootstrap ? null : state.cache);
    state.notice = t('msg.synced');
  } catch (e) {
    if (e.status === 401) { await sessionExpired(); return; }
    state.error = t('msg.syncFailed');
    state.errorCode = 'sync';
  }
  state.busy = false;
  render();
}

async function sessionExpired() {
  state.token = null;
  state.user = null;
  state.busy = false;
  state.error = t('msg.expired');
  state.errorCode = 'session';
  state.keepError = true;
  await db.removeItem('session');
  configureApi();
  go('/login');
  render();
}

async function logout() {
  if (!window.confirm(t('profile.logoutConfirm'))) return;
  try { await post('auth/logout', {}); } catch (e) { /* token may already be revoked */ }
  state.token = null;
  state.user = null;
  state.cache = null;
  state.notice = null;
  state.error = null;
  state.errorCode = null;
  await db.removeItem('session');
  await clearCache();
  configureApi();
  go('/login');
  render();
}

// ---------- home ----------
function upcomingAppointments() {
  const list = [];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const limit = new Date(today.getTime() + 7 * 24 * 3600 * 1000); limit.setHours(23, 59, 59, 999);
  patients().forEach(function (b) {
    section(b, 'appointments').forEach(function (a) {
      const raw = a.appointment_date || a.appointment_at;
      const d = new Date(raw);
      if (isNaN(d.getTime())) return;
      if (d >= today && d <= limit && ['scheduled', 'confirmed', 'rescheduled'].indexOf(a.status) !== -1) {
        list.push({ title: a.title || a.reason || t('nav.home'), date: raw, time: a.start_time || a.appointment_time || '', patient: b.profile.full_name });
      }
    });
  });
  list.sort(function (a, b) { return new Date(a.date) - new Date(b.date); });
  return list;
}

function dayNumber(value) {
  const d = new Date(value);
  return isNaN(d.getTime()) ? '\u2014' : String(d.getDate());
}

function monthShort(value) {
  const d = new Date(value);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString(state.lang === 'ms' ? 'ms-MY' : 'en-GB', { month: 'short' });
}

function kpiCard(label, value, iconName, tone) {
  return '<div class="kpi-card"><span class="icon-tile ' + tone + '">' + icon(iconName, 'ic') + '</span><div class="grow"><div class="kpi-value">' + esc(value) + '</div><div class="kpi-label">' + esc(label) + '</div></div></div>';
}

function renderHome() {
  const list = patients();
  const upcoming = upcomingAppointments();
  const families = (state.cache && state.cache.families) || [];
  const dateLabel = new Date().toLocaleDateString(state.lang === 'ms' ? 'ms-MY' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const lastSync = state.cache && state.cache.lastSyncAt ? fmtDateTime(state.cache.lastSyncAt) : t('home.never');

  let html = '<section class="hero">'
    + '<div class="hero-eyebrow">' + icon('calendar', 'ic-xs') + esc(dateLabel) + '</div>'
    + '<h1>' + esc(t('home.hello')) + ', ' + esc((state.user && state.user.name) || '') + '</h1>'
    + '<p>' + esc(t('home.subtitle')) + '</p>'
    + '<div class="hero-actions">' + syncButton() + '</div>'
    + '<div class="xs" style="margin-top:8px;color:#94a3b8;font-weight:700">' + esc(t('home.lastSync')) + ': ' + esc(lastSync) + '</div>'
    + '</section>';

  html += cacheBanner();
  if (!state.cache) {
    html += emptyCard(t('patients.empty'), 'cloud-off');
  } else if (!cacheValid()) {
    // expired cache: no data shown until a sync succeeds
  } else {
    html += '<div class="kpi-row">'
      + kpiCard(t('home.patients'), list.length, 'users', 'blue')
      + kpiCard(t('home.families'), families.length, 'family', 'green')
      + '</div>';

    html += '<div class="card"><div class="row" style="margin-bottom:2px"><h2 style="margin:0">' + esc(t('home.upcoming')) + '</h2><span class="icon-tile sm amber">' + icon('calendar', 'ic') + '</span></div>';
    if (!upcoming.length) html += emptyInner(t('home.noUpcoming'), 'calendar', true);
    else html += upcoming.slice(0, 5).map(function (a) {
      return '<div class="appt-item"><div class="date-tile"><span class="date-day">' + esc(dayNumber(a.date)) + '</span><span class="date-mon">' + esc(monthShort(a.date)) + '</span></div>'
        + '<div class="grow"><h3>' + esc(a.title) + '</h3><div class="patient-meta">' + esc(a.patient) + ' \u00B7 ' + esc(fmtDate(a.date)) + (a.time ? ' \u00B7 ' + esc(a.time) : '') + '</div></div></div>';
    }).join('');
    html += '</div>';

    if (list.length) {
      html += '<div class="section-head"><div class="section-title">' + esc(t('home.patients')) + '</div>'
        + '<button type="button" class="link-btn" data-act="go" data-path="/patients">' + esc(t('home.viewPatients')) + '</button></div>';
      html += '<div class="patient-grid">' + list.slice(0, 4).map(patientCard).join('') + '</div>';
    }
    html += '<div class="note">' + icon('shield', 'ic') + '<span>' + esc(t('home.readonly')) + '</span></div>';
  }
  shell(t('home.title'), 'home', html);
}

function patientCard(b) {
  const p = b.profile || {};
  const meta = [p.patient_code, p.gender ? enumLabel('gender', p.gender) : '', p.date_of_birth ? age(p.date_of_birth) : ''].filter(Boolean).join(' \u00B7 ');
  return '<div class="card tappable" data-act="go" data-path="/patient/' + esc(b.id) + '">'
    + '<div class="patient-card"><div class="avatar">' + esc(initials(p.full_name)) + '</div>'
    + '<div class="grow"><div class="patient-name">' + esc(p.full_name) + '</div>'
    + '<div class="patient-meta">' + esc(meta) + '</div></div>'
    + (p.my_role ? '<span class="badge badge-blue">' + esc(enumLabel('role', p.my_role)) + '</span>' : '')
    + '<span class="chevron">' + icon('chevron-right', 'ic-sm') + '</span>'
    + '</div></div>';
}

// ---------- family ----------
function renderFamily() {
  let html = '';
  if (!state.cache) {
    html += emptyCard(t('family.empty'), 'family') + syncButton(null, 'primary');
  } else if (!cacheValid()) {
    html += cacheBanner();
  } else {
    const families = state.cache.families || [];
    if (!families.length) html += emptyCard(t('family.empty'), 'family');
    families.forEach(function (f) {
      const count = patients().filter(function (b) { return b.profile && b.profile.family && b.profile.family.id === f.id; }).length;
      html += '<div class="card"><div class="card-head"><span class="icon-tile blue">' + icon('family', 'ic') + '</span>'
        + '<div class="grow"><div class="card-title-row"><h3 style="margin:0">' + esc(f.name) + '</h3>'
        + '<span class="badge badge-blue">' + esc(t('family.role')) + ': ' + esc(enumLabel('role', f.role)) + '</span></div>'
        + '<div class="patient-meta" style="margin-top:5px">' + count + ' ' + esc(t('family.patients')) + '</div>'
        + '</div></div></div>';
    });
  }
  shell(t('family.title'), 'family', html);
}

// ---------- patients ----------
function renderPatients() {
  let html = '';
  if (!state.cache) {
    html += emptyCard(t('patients.empty'), 'users') + syncButton(null, 'primary');
  } else if (!cacheValid()) {
    html += cacheBanner();
  } else {
    html += cacheBanner();
    const list = patients();
    if (!list.length) html += emptyCard(t('patients.empty'), 'users');
    else html += '<div class="patient-grid">' + list.map(patientCard).join('') + '</div>';
  }
  shell(t('patients.title'), 'patients', html);
}

// ---------- patient detail ----------
const TABS = ['overview', 'conditions', 'allergies', 'medications', 'labs', 'vitals', 'documents', 'timeline'];

// Malay display labels for API enum values. Free-text record data stays as entered.
const MS_LABELS = {
  gender: { female: 'Perempuan', male: 'Lelaki', other: 'Lain-lain' },
  role: { owner: 'Pemilik', admin: 'Pentadbir', member: 'Ahli', editor: 'Editor', viewer: 'Pemerhati' },
  status: {
    active: 'Aktif', inactive: 'Tidak aktif', archived: 'Diarkibkan', chronic: 'Kronik', resolved: 'Selesai',
    in_remission: 'Dalam pengampunan', controlled: 'Terkawal', completed: 'Selesai', discontinued: 'Dihentikan',
    stopped: 'Dihentikan', cancelled: 'Dibatalkan', scheduled: 'Dijadualkan', confirmed: 'Disahkan',
    rescheduled: 'Dijadual semula', missed: 'Terlepas', pending: 'Menunggu', verified: 'Disahkan',
    unverified: 'Belum disahkan', corrected: 'Dibetulkan'
  },
  severity: { mild: 'Ringan', moderate: 'Sederhana', severe: 'Teruk', life_threatening: 'Mengancam nyawa' },
  flag: { high: 'Tinggi', low: 'Rendah', normal: 'Normal', abnormal: 'Tidak normal', critical: 'Kritikal' },
  route: { oral: 'Oral', inhaled: 'Penyedutan', topical: 'Topikal', injection: 'Suntikan', intravenous: 'Intravena', subcutaneous: 'Subkutaneus', intramuscular: 'Intramuskular' },
  frequency: {
    'as needed': 'Bila perlu', 'once daily': 'Sekali sehari', 'once daily at night': 'Sekali sehari pada waktu malam',
    'twice daily': 'Dua kali sehari', 'three times daily': 'Tiga kali sehari', 'four times daily': 'Empat kali sehari',
    'every other day': 'Setiap dua hari', 'once weekly': 'Sekali seminggu', weekly: 'Mingguan'
  },
  glucoseContext: { fasting: 'Puasa', random: 'Rawak', postprandial: 'Selepas makan', bedtime: 'Sebelum tidur' },
  timeline: {
    condition: 'Keadaan', allergy: 'Alahan', medical_history: 'Sejarah perubatan', history: 'Sejarah perubatan',
    procedure: 'Prosedur', admission: 'Kemasukan', consultation: 'Konsultasi', medication: 'Ubat',
    medication_change: 'Perubahan ubat', appointment: 'Temujanji', lab_report: 'Laporan makmal',
    vital_signs: 'Tanda vital', document: 'Dokumen', treatment_plan: 'Pelan rawatan',
    treatment_record: 'Rekod rawatan', adverse_reaction: 'Reaksi buruk', follow_up: 'Susulan'
  }
};

const MS_FLAG_LABELS = {
  'systolic blood pressure': 'Tekanan darah sistolik', 'diastolic blood pressure': 'Tekanan darah diastolik',
  'fasting blood glucose': 'Glukosa darah puasa', 'blood glucose': 'Glukosa darah',
  'body mass index': 'Indeks jisim badan', 'blood pressure': 'Tekanan darah', 'heart rate': 'Kadar jantung',
  weight: 'Berat', height: 'Tinggi', temperature: 'Suhu', spo2: 'SpO2'
};

const MS_VITAL_METRICS = {
  systolic: 'Tekanan darah sistolik', diastolic: 'Tekanan darah diastolik', blood_glucose: 'Glukosa darah',
  bmi: 'Indeks jisim badan', heart_rate: 'Kadar jantung', weight: 'Berat', height: 'Tinggi',
  temperature: 'Suhu', spo2: 'SpO2'
};

function enumLabel(kind, value) {
  if (value === null || value === undefined) return '';
  const raw = String(value);
  if (state.lang !== 'ms') return raw;
  const table = MS_LABELS[kind] || {};
  return table[raw.toLowerCase()] || raw;
}

function vitalFlagText(flag) {
  const rawLabel = flag.label || String(flag.metric || '').replace(/_/g, ' ');
  if (state.lang === 'ms') {
    const base = MS_FLAG_LABELS[String(rawLabel).toLowerCase()] || MS_VITAL_METRICS[String(flag.metric || '').toLowerCase()] || rawLabel;
    return base + (flag.status ? ': ' + enumLabel('flag', flag.status) : '');
  }
  return rawLabel + (flag.status ? ': ' + flag.status : '');
}

function kv(label, value, wide) {
  if (value === null || value === undefined || value === '') return '';
  return '<div class="kv-item' + (wide ? ' wide' : '') + '"><div class="k">' + esc(label) + '</div><div class="v">' + esc(value) + '</div></div>';
}

function statusBadge(status, kind) {
  const s = String(status || '').toLowerCase();
  let cls = 'badge-slate';
  if (['active', 'controlled', 'chronic', 'resolved', 'verified', 'current'].indexOf(s) !== -1) cls = 'badge-green';
  if (['critical', 'severe', 'inactive', 'stopped', 'cancelled', 'high', 'low', 'abnormal'].indexOf(s) !== -1) cls = 'badge-red';
  if (['moderate', 'unverified', 'pending', 'scheduled'].indexOf(s) !== -1) cls = 'badge-amber';
  return '<span class="badge ' + cls + '">' + esc(enumLabel(kind || 'status', status) || '\u2014') + '</span>';
}

function emptyBox() { return emptyCard(t('patient.empty'), 'inbox'); }

function patientBanner(b) {
  const p = b.profile || {};
  const meta = [p.patient_code, p.gender ? enumLabel('gender', p.gender) : '', p.date_of_birth ? age(p.date_of_birth) : ''].filter(Boolean).join(' \u00B7 ');
  return '<div class="patient-banner"><span class="avatar avatar-lg">' + esc(initials(p.full_name)) + '</span>'
    + '<div class="grow"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">'
    + '<div class="patient-name">' + esc(p.full_name) + '</div>'
    + (p.my_role ? '<span class="badge badge-blue">' + esc(enumLabel('role', p.my_role)) + '</span>' : '')
    + '</div><div class="patient-meta">' + esc(meta) + '</div></div></div>';
}

function overviewTab(b) {
  const p = b.profile || {};
  const family = p.family ? p.family.name : '';
  const tiles = [
    ['conditions', 'activity', 'blue', section(b, 'conditions').length],
    ['allergies', 'alert', 'red', section(b, 'allergies').length],
    ['medications', 'meds', 'green', section(b, 'medications').length],
    ['labs', 'flask', 'purple', section(b, 'lab_reports').length],
    ['vitals', 'heart', 'amber', section(b, 'vital_signs').length],
    ['documents', 'file', 'slate', section(b, 'documents').length]
  ];
  let html = '<div class="section-title">' + esc(t('patient.records')) + '</div><div class="stats-grid">'
    + tiles.map(function (it) {
      return '<button type="button" class="stat-tile" data-act="tab" data-tab="' + it[0] + '">'
        + '<span class="icon-tile ' + it[2] + '">' + icon(it[1], 'ic') + '</span>'
        + '<div class="stat-num">' + it[3] + '</div><div class="stat-label">' + esc(t('tab.' + it[0])) + '</div></button>';
    }).join('') + '</div>';

  html += '<div class="card"><div class="card-head" style="margin-bottom:10px"><span class="icon-tile sm blue">' + icon('user', 'ic') + '</span><h3 style="margin:7px 0 0">' + esc(t('patient.details')) + '</h3></div><div class="kv">'
    + kv(t('patient.code'), p.patient_code)
    + kv(t('patient.dob'), p.date_of_birth ? fmtDate(p.date_of_birth) + (age(p.date_of_birth) ? ' (' + age(p.date_of_birth) + ')' : '') : '')
    + kv(t('patient.gender'), p.gender ? enumLabel('gender', p.gender) : '')
    + kv(t('patient.blood'), p.blood_group)
    + kv(t('patient.identity'), p.identity_number_masked)
    + kv(t('patient.phone'), p.phone || p.mobile_phone)
    + kv(t('patient.family'), family)
    + kv(t('patient.address'), p.address, true)
    + kv(t('patient.notes'), p.medical_notes, true)
    + '</div></div>';
  return html;
}

function conditionsTab(b) {
  const items = section(b, 'conditions').slice().sort(function (a, c) { return new Date(c.diagnosed_date || 0) - new Date(a.diagnosed_date || 0); });
  if (!items.length) return emptyBox();
  return items.map(function (c) {
    const verified = c.verification_status === 'verified';
    const meta = [t('patient.diagnosed') + ': ' + fmtDate(c.diagnosed_date), c.severity ? t('patient.severity') + ': ' + enumLabel('severity', c.severity) : ''].filter(Boolean).join(' \u00B7 ');
    return '<article class="card"><div class="card-head"><span class="icon-tile blue">' + icon('activity', 'ic') + '</span>'
      + '<div class="grow"><div class="card-title-row"><h3>' + esc(c.condition_name) + '</h3>' + statusBadge(c.status) + '</div>'
      + '<div class="meta">' + esc(meta) + '</div>'
      + (c.description ? '<div class="text-block pre">' + esc(c.description) + '</div>' : '')
      + (c.verification_status ? '<div class="pill-row"><span class="badge ' + (verified ? 'badge-green' : 'badge-amber') + '">' + esc(t('patient.verification')) + ': ' + esc(verified ? t('patient.verified') : t('patient.unverified')) + '</span></div>' : '')
      + '</div></div></article>';
  }).join('');
}

function allergiesTab(b) {
  const items = section(b, 'allergies');
  if (!items.length) return emptyBox();
  return items.map(function (a) {
    return '<article class="card"><div class="card-head"><span class="icon-tile red">' + icon('alert', 'ic') + '</span>'
      + '<div class="grow"><div class="card-title-row"><h3>' + esc(a.allergen) + '</h3>' + (a.severity ? statusBadge(a.severity, 'severity') : '') + '</div>'
      + (a.reaction ? '<div class="meta">' + esc(t('patient.reaction')) + ': ' + esc(a.reaction) + '</div>' : '')
      + (a.notes ? '<div class="text-block pre">' + esc(a.notes) + '</div>' : '')
      + '</div></div></article>';
  }).join('');
}

function medicationsTab(b) {
  const items = section(b, 'medications');
  if (!items.length) return emptyBox();
  return items.map(function (m) {
    const dosage = [m.current_dosage, m.unit].filter(Boolean).join(' ');
    const lines = [];
    if (m.route) lines.push(t('patient.route') + ': ' + enumLabel('route', m.route));
    lines.push(t('patient.start') + ': ' + fmtDate(m.start_date));
    if (m.end_date) lines.push(t('patient.end') + ': ' + fmtDate(m.end_date));
    if (m.prescriber_name) lines.push(t('patient.prescriber') + ': ' + m.prescriber_name);
    return '<article class="card"><div class="card-head"><span class="icon-tile green">' + icon('meds', 'ic') + '</span>'
      + '<div class="grow"><div class="card-title-row"><h3>' + esc(m.medication_name) + '</h3>' + statusBadge(m.status) + '</div>'
      + ((dosage || m.frequency) ? '<div class="pill-row">' + (dosage ? '<span class="chip">' + esc(dosage) + '</span>' : '') + (m.frequency ? '<span class="chip">' + esc(enumLabel('frequency', m.frequency)) + '</span>' : '') + '</div>' : '')
      + '<div class="meta" style="margin-top:7px">' + lines.map(esc).join('<br>') + '</div>'
      + (m.notes ? '<div class="text-block pre">' + esc(m.notes) + '</div>' : '')
      + '</div></div></article>';
  }).join('');
}

function labFlagClass(flag) {
  const f = String(flag || '').toLowerCase();
  if (!f || f === 'normal') return 'badge-green';
  if (f === 'high' || f === 'low' || f === 'critical') return 'badge-red';
  return 'badge-amber';
}

function labsTab(b) {
  const items = section(b, 'lab_reports').slice().sort(function (a, c) { return new Date(c.report_date || 0) - new Date(a.report_date || 0); });
  if (!items.length) return emptyBox();
  return items.map(function (r) {
    const results = Array.isArray(r.results) ? r.results : [];
    const rows = results.map(function (res) {
      const range = (res.reference_low || res.reference_high || res.reference_range_text)
        ? ((res.reference_range_text || ((res.reference_low || '') + ' - ' + (res.reference_high || ''))).trim())
        : '';
      const flag = res.flag || res.abnormal_flag || '';
      const abnormal = ['high', 'low', 'critical', 'abnormal'].indexOf(String(flag).toLowerCase()) !== -1;
      return '<div class="result-row' + (abnormal ? ' abnormal' : '') + '"><div class="result-main">'
        + '<div class="result-name">' + esc(res.parameter_name) + '</div>'
        + (range ? '<div class="xs muted">' + esc(t('patient.range')) + ': ' + esc(range) + '</div>' : '')
        + '</div><div class="result-side"><div class="result-value">' + esc(res.result_value) + ' ' + esc(res.unit || '') + '</div>'
        + (flag ? '<span class="badge ' + labFlagClass(flag) + '">' + esc(enumLabel('flag', flag)) + '</span>' : '')
        + '</div></div>';
    }).join('');
    return '<article class="card"><div class="card-head"><span class="icon-tile purple">' + icon('flask', 'ic') + '</span>'
      + '<div class="grow"><div class="card-title-row"><h3>' + esc(r.laboratory_name || t('patient.lab')) + '</h3>' + statusBadge(r.verification_status) + '</div>'
      + '<div class="meta">' + esc(fmtDate(r.report_date)) + '</div></div></div>'
      + (rows ? '<div class="mt8">' + rows + '</div>' : emptyInner(t('patient.empty'), 'inbox', true))
      + '</article>';
  }).join('');
}

function vitalsTab(b) {
  const items = section(b, 'vital_signs').slice().sort(function (a, c) { return new Date(c.measured_at || 0) - new Date(a.measured_at || 0); });
  if (!items.length) return emptyBox();
  return items.map(function (v) {
    const metrics = [];
    if (v.systolic || v.diastolic) metrics.push([t('patient.bp'), (v.systolic || '?') + '/' + (v.diastolic || '?') + ' mmHg']);
    if (v.heart_rate) metrics.push([t('patient.hr'), v.heart_rate + ' bpm']);
    if (v.blood_glucose) metrics.push([t('patient.glucose'), v.blood_glucose + ' mmol/L' + (v.blood_glucose_context ? ' (' + enumLabel('glucoseContext', v.blood_glucose_context) + ')' : '')]);
    if (v.weight_kg) metrics.push([t('patient.weight'), v.weight_kg + ' kg']);
    if (v.height_cm) metrics.push([t('patient.height'), v.height_cm + ' cm']);
    if (v.temperature_c) metrics.push([t('patient.temp'), v.temperature_c + ' \u00B0C']);
    if (v.spo2) metrics.push([t('patient.spo2'), v.spo2 + ' %']);
    if (v.bmi) metrics.push([t('patient.bmi'), String(v.bmi)]);
    const flags = Array.isArray(v.abnormal_flags) ? v.abnormal_flags : [];
    const flagHtml = flags.map(function (f) {
      return '<span class="badge badge-amber">' + esc(vitalFlagText(f)) + '</span>';
    }).join('');
    return '<article class="card"><div class="card-head"><span class="icon-tile red">' + icon('heart', 'ic') + '</span>'
      + '<div class="grow"><h3 style="margin-top:2px">' + esc(fmtDateTime(v.measured_at)) + '</h3>'
      + (flags.length ? '<div class="meta">' + flags.length + ' ' + esc(t('patient.flags')) + '</div>' : '')
      + '</div></div>'
      + (metrics.length ? '<div class="metrics-grid">' + metrics.map(function (m) {
        return '<div class="metric"><div class="k">' + esc(m[0]) + '</div><div class="v">' + esc(m[1]) + '</div></div>';
      }).join('') + '</div>' : '')
      + (flagHtml ? '<div class="flag-row">' + flagHtml + '</div>' : '')
      + (v.notes ? '<div class="text-block pre">' + esc(v.notes) + '</div>' : '')
      + '</article>';
  }).join('');
}

function documentsTab(b) {
  const items = section(b, 'documents').slice().sort(function (a, c) { return new Date(c.document_date || 0) - new Date(a.document_date || 0); });
  let html = '<div class="note">' + icon('info', 'ic') + '<span>' + esc(t('patient.docsOffline')) + '</span></div>';
  if (!items.length) return html + emptyBox();
  html += items.map(function (d) {
    const cat = d.category ? ((state.lang === 'ms' && d.category.name_ms) || d.category.name || '') : '';
    return '<article class="card"><div class="card-head"><span class="icon-tile amber">' + icon('file', 'ic') + '</span>'
      + '<div class="grow"><h3>' + esc(d.title) + '</h3>'
      + '<div class="meta">' + esc(fmtDate(d.document_date)) + (cat ? ' \u00B7 ' + esc(cat) : '') + '</div>'
      + (d.description ? '<div class="text-block">' + esc(d.description) + '</div>' : '')
      + '</div></div></article>';
  }).join('');
  return html;
}

function timelineItems(b, patientName) {
  return section(b, 'timeline').map(function (ev) {
    return { date: ev.event_date || ev.created_at, title: ev.title || ev.event_type || '', summary: ev.summary || '', type: ev.event_type || '', patient: patientName || '' };
  });
}

function eventClass(type) {
  const s = String(type || '').toLowerCase();
  if (s.indexOf('lab') !== -1) return 'lab';
  if (s.indexOf('med') !== -1) return 'med';
  if (s.indexOf('appoint') !== -1) return 'appointment';
  if (s.indexOf('condition') !== -1 || s.indexOf('diagnos') !== -1) return 'condition';
  if (s.indexOf('doc') !== -1) return 'document';
  return '';
}

function prettyType(type) {
  const raw = String(type || '');
  if (state.lang === 'ms') {
    const translated = MS_LABELS.timeline[raw.toLowerCase()];
    if (translated) return translated;
  }
  return raw.replace(/_/g, ' ');
}

function timelineList(items) {
  if (!items.length) return emptyCard(t('timeline.empty'), 'clock');
  return '<div class="card">' + items.slice(0, 300).map(function (ev) {
    return '<div class="timeline-item"><span class="timeline-dot ' + eventClass(ev.type) + '"></span>'
      + '<div class="timeline-main"><div class="timeline-top"><span class="xs muted" style="font-weight:700">'
      + esc(fmtDate(ev.date)) + (ev.patient ? ' \u00B7 ' + esc(ev.patient) : '') + '</span>'
      + '<span class="badge badge-slate">' + esc(prettyType(ev.type)) + '</span></div>'
      + '<h3>' + esc(ev.title) + '</h3>'
      + (ev.summary ? '<div class="text-block pre">' + esc(ev.summary) + '</div>' : '')
      + '</div></div>';
  }).join('') + '</div>';
}

function timelineTab(b) {
  const items = timelineItems(b, b.profile.full_name).sort(function (a, c) { return new Date(c.date || 0) - new Date(a.date || 0); });
  return timelineList(items);
}

function renderPatient(id) {
  const b = state.cache && state.cache.patients ? state.cache.patients[id] : null;
  if (!b) {
    shell(t('patient.title'), 'patients', emptyCard(t('patient.notFound'), 'users'), true);
    return;
  }
  if (!cacheValid()) {
    shell(t('patient.title'), 'patients', cacheBanner(), true);
    return;
  }
  if (TABS.indexOf(state.tab) === -1) state.tab = 'overview';
  const tabsHtml = '<div class="tabs">' + TABS.map(function (tab) {
    return '<button type="button" class="' + (state.tab === tab ? 'active' : '') + '" data-act="tab" data-tab="' + tab + '">' + esc(t('tab.' + tab)) + '</button>';
  }).join('') + '</div>';
  let body = '';
  if (state.tab === 'overview') body = overviewTab(b);
  else if (state.tab === 'conditions') body = conditionsTab(b);
  else if (state.tab === 'allergies') body = allergiesTab(b);
  else if (state.tab === 'medications') body = medicationsTab(b);
  else if (state.tab === 'labs') body = labsTab(b);
  else if (state.tab === 'vitals') body = vitalsTab(b);
  else if (state.tab === 'documents') body = documentsTab(b);
  else if (state.tab === 'timeline') body = timelineTab(b);
  if (['conditions', 'allergies', 'medications', 'labs', 'vitals'].indexOf(state.tab) !== -1) {
    body = '<div class="record-grid">' + body + '</div>';
  }
  shell(t('patient.title'), 'patients', patientBanner(b) + tabsHtml + cacheBanner() + body, true);
}

// ---------- timeline ----------
function renderTimeline() {
  let html = '';
  if (!state.cache) {
    html += emptyCard(t('timeline.empty'), 'clock') + syncButton(null, 'primary');
  } else if (!cacheValid()) {
    html += cacheBanner();
  } else {
    let all = [];
    patients().forEach(function (b) { all = all.concat(timelineItems(b, b.profile.full_name)); });
    all.sort(function (a, c) { return new Date(c.date || 0) - new Date(a.date || 0); });
    html += cacheBanner() + '<div class="section-head"><div class="section-title">' + esc(t('timeline.all')) + ' (' + all.length + ')</div></div>' + timelineList(all);
  }
  shell(t('timeline.title'), 'timeline', html);
}

// ---------- profile ----------
function renderProfile() {
  const u = state.user || {};
  let html = '<div class="card"><div class="account-row"><span class="avatar avatar-lg">' + esc(initials(u.name)) + '</span>'
    + '<div class="grow"><div class="patient-name" style="font-size:17px">' + esc(u.name || '') + '</div>'
    + '<div class="patient-meta">' + esc(u.email || '') + '</div></div></div></div>';

  html += '<div class="card"><h2>' + esc(t('profile.language')) + '</h2><div class="segmented">'
    + '<button type="button" class="seg-btn ' + (state.lang === 'en' ? 'active' : '') + '" data-act="lang" data-lang="en">English</button>'
    + '<button type="button" class="seg-btn ' + (state.lang === 'ms' ? 'active' : '') + '" data-act="lang" data-lang="ms">Bahasa Melayu</button>'
    + '</div></div>';

  html += '<div class="card"><h2>' + esc(t('profile.server')) + '</h2>'
    + '<div class="field" style="margin-bottom:10px"><input id="profile-server" type="url" value="' + esc(state.apiBase) + '"></div>'
    + '<button type="button" class="btn btn-secondary btn-block" data-act="save-server">' + icon('server', 'ic-sm') + esc(t('profile.save')) + '</button></div>';

  html += '<div class="card"><div class="row" style="margin-bottom:10px"><h2 style="margin:0">' + esc(t('profile.sync')) + '</h2>'
    + '<span class="status-pill ' + (state.online ? 'is-online' : 'is-offline') + '"><span class="dot"></span>' + esc(t(state.online ? 'home.online' : 'home.offline')) + '</span></div>';
  if (state.cache && !cacheValid()) html += cacheBanner();
  html += '<div class="kv">'
    + kv(t('profile.device'), state.deviceId, true)
    + kv(t('profile.storage'), t(state.storage === 'sqlcipher' ? 'profile.storageEnc' : 'profile.storagePlain'), true)
    + kv(t('home.lastSync'), state.cache && state.cache.lastSyncAt ? fmtDateTime(state.cache.lastSyncAt) : t('home.never'), true)
    + kv(t('home.cacheValid'), state.cache && state.cache.expiresAt ? fmtDateTime(state.cache.expiresAt) : '\u2014', true)
    + '</div><div class="mt12">' + syncButton(null, 'primary') + '</div></div>';

  html += '<button type="button" class="btn btn-logout" data-act="logout">' + icon('log-out', 'ic-sm') + esc(t('profile.logout')) + '</button>';
  html += '<p class="version">' + esc(t('profile.version')) + '</p>';
  shell(t('profile.title'), 'profile', html, false, 'screen-profile');
}

// ---------- render + events ----------
function render() {
  if (!state.booted) return;
  const route = parseHash();
  if (!state.token) {
    if (route.name !== 'login') { go('/login'); return; }
    renderLogin();
    return;
  }
  if (route.name === 'login') { go('/home'); return; }
  if (route.name === 'home') renderHome();
  else if (route.name === 'family') renderFamily();
  else if (route.name === 'patients') renderPatients();
  else if (route.name === 'patient') renderPatient(route.param);
  else if (route.name === 'timeline') renderTimeline();
  else if (route.name === 'profile') renderProfile();
  else { go('/home'); }
}

root.addEventListener('click', async function (e) {
  const target = e.target.closest('[data-act]');
  if (!target) return;
  const act = target.dataset.act;
  if (act === 'go') { go(target.dataset.path); }
  else if (act === 'back') { if (history.length > 1) history.back(); else go('/patients'); }
  else if (act === 'tab') { state.tab = target.dataset.tab; render(); window.scrollTo(0, 0); }
  else if (act === 'sync') { await doSync(false); }
  else if (act === 'logout') { await logout(); }
  else if (act === 'lang') {
    state.lang = target.dataset.lang === 'ms' ? 'ms' : 'en';
    localStorage.setItem('mfh_m_lang', state.lang);
    setLang(state.lang);
    render();
  }
  else if (act === 'save-server') {
    const input = document.getElementById('profile-server');
    const val = (input.value || '').trim().replace(/\/+$/, '');
    if (val) {
      state.apiBase = val;
      localStorage.setItem('mfh_m_api_base', val);
      configureApi();
      state.notice = t('msg.serverSaved');
      render();
    }
  }
});

root.addEventListener('submit', async function (e) {
  if (e.target && e.target.id === 'login-form') {
    e.preventDefault();
    await onLoginSubmit();
  }
});

// Toggle the compact login layout while a field has focus (keyboard open), so the
// Log in button stays on screen above the keyboard.
root.addEventListener('focusin', function (e) {
  if (!e.target || !e.target.closest || !e.target.closest('#login-form input')) return;
  const page = root.querySelector('.login-page');
  if (page) page.classList.add('kb-open');
});
root.addEventListener('focusout', function (e) {
  if (!e.target || !e.target.closest || !e.target.closest('#login-form input')) return;
  setTimeout(function () {
    const form = document.getElementById('login-form');
    if (form && form.contains(document.activeElement)) return;
    const page = root.querySelector('.login-page');
    if (page) page.classList.remove('kb-open');
  }, 150);
});

window.addEventListener('hashchange', function () {
  state.notice = null;
  if (state.keepError) state.keepError = false;
  else { state.error = null; state.errorCode = null; }
  state.tab = 'overview';
  window.scrollTo(0, 0);
  render();
});

function bindNetworkEvents() {
  const update = function (online) {
    state.online = online;
    if (online && state.errorCode === 'sync') { state.error = null; state.errorCode = null; }
    if (!state.busy) render();
  };
  window.addEventListener('online', function () { update(true); });
  window.addEventListener('offline', function () { update(false); });
  document.addEventListener('online', function () { update(true); });
  document.addEventListener('offline', function () { update(false); });
}

function applyStatusBarTheme() {
  if (!window.cordova || !window.StatusBar) return;
  try {
    window.StatusBar.backgroundColorByHexString('#ffffff');
    window.StatusBar.styleDefault();
  } catch (e) { /* StatusBar plugin not available */ }
}

async function boot() {
  state.storage = await db.initDb();
  state.lang = localStorage.getItem('mfh_m_lang') === 'ms' ? 'ms' : 'en';
  setLang(state.lang);
  state.apiBase = localStorage.getItem('mfh_m_api_base') || defaults();
  state.deviceId = ensureDeviceId();
  state.online = navigator.onLine !== false;
  const session = await db.getItem('session');
  if (session && session.token) {
    state.token = session.token;
    state.user = session.user;
  }
  configureApi();
  state.cache = await loadCache();
  state.booted = true;
  bindNetworkEvents();
  render();
  // On Android 12+ the color set by the plugin during startup does not stick while the
  // splash screen closes. Set the white bar and dark icons again once the UI is ready.
  applyStatusBarTheme();
  setTimeout(applyStatusBarTheme, 600);
  if (state.token && state.online && (!state.cache || !cacheValid())) {
    await doSync(false);
  }
}

document.addEventListener('deviceready', boot, false);
if (!window.cordova) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
