// Inline translations (EN / BM). Inline so the app also works from file:// in the Cordova WebView.
const dict = {
  en: {
    'app.name': 'MyFamily Health',
    'nav.home': 'Home', 'nav.family': 'Family', 'nav.patients': 'Patients', 'nav.timeline': 'Timeline', 'nav.profile': 'Profile', 'nav.back': 'Back',
    'login.subtitle': 'Secure offline access to your family\u2019s medical records.',
    'login.headline': 'Your family\u2019s records, always with you.',
    'login.formTitle': 'Log in to continue',
    'login.email': 'Email address', 'login.password': 'Password', 'login.server': 'Server URL',
    'login.submit': 'Log in', 'login.busy': 'Logging in\u2026',
    'login.readonly': 'The mobile app is read-only. Add or edit records in the web app.',
    'login.failed': 'Login failed. Check your email, password and server URL.',
    'login.network': 'Cannot reach the server. Check your connection and server URL.',
    'home.title': 'Home', 'home.hello': 'Hello', 'home.subtitle': 'Here is your family\u2019s health snapshot.', 'home.online': 'Online', 'home.offline': 'Offline',
    'home.lastSync': 'Last sync', 'home.never': 'Never synced',
    'home.cacheValid': 'Offline data is valid until', 'home.cacheExpired': 'Offline cache expired. Connect to the internet and sync to view records.', 'home.cacheExpiredOnline': 'Offline cache expired. Sync to view records.',
    'home.sync': 'Sync now', 'home.syncing': 'Syncing\u2026',
    'home.patients': 'Patients', 'home.families': 'Families', 'home.upcoming': 'Upcoming appointments (7 days)', 'home.noUpcoming': 'No upcoming appointments in the next 7 days.',
    'home.readonly': 'Offline data is read-only. Changes made elsewhere appear after a sync.',
    'home.viewPatients': 'View patients',
    'family.title': 'Family', 'family.empty': 'No family found in the offline cache.', 'family.role': 'Your role', 'family.patients': 'Patients',
    'patients.title': 'Patients', 'patients.empty': 'No patients available offline.', 'patients.you': 'Access',
    'patient.title': 'Patient', 'patient.notFound': 'Patient not found in the offline cache.',
    'patient.records': 'Records', 'patient.details': 'Patient details',
    'tab.overview': 'Overview', 'tab.conditions': 'Conditions', 'tab.allergies': 'Allergies', 'tab.medications': 'Medications',
    'tab.labs': 'Labs', 'tab.vitals': 'Vitals', 'tab.documents': 'Documents', 'tab.timeline': 'Timeline',
    'patient.code': 'Patient code', 'patient.dob': 'Date of birth', 'patient.gender': 'Gender', 'patient.blood': 'Blood group',
    'patient.identity': 'Identity number', 'patient.phone': 'Phone', 'patient.address': 'Address', 'patient.family': 'Family', 'patient.notes': 'Medical notes',
    'patient.diagnosed': 'Diagnosed', 'patient.status': 'Status', 'patient.severity': 'Severity', 'patient.reaction': 'Reaction', 'patient.allergen': 'Allergen',
    'patient.dosage': 'Dosage', 'patient.frequency': 'Frequency', 'patient.route': 'Route', 'patient.start': 'Start date', 'patient.end': 'End date', 'patient.prescriber': 'Prescriber',
    'patient.lab': 'Laboratory', 'patient.reportDate': 'Report date', 'patient.result': 'Result', 'patient.range': 'Reference range', 'patient.flag': 'Flag', 'patient.unit': 'Unit',
    'patient.measured': 'Measured', 'patient.bp': 'Blood pressure', 'patient.hr': 'Heart rate', 'patient.glucose': 'Blood glucose', 'patient.weight': 'Weight', 'patient.height': 'Height', 'patient.temp': 'Temperature', 'patient.spo2': 'SpO2', 'patient.bmi': 'BMI', 'patient.flags': 'Flags',
    'patient.document': 'Document', 'patient.date': 'Date', 'patient.docsOffline': 'Document files are not stored on the device. View files in the web app or when online.',
    'patient.empty': 'No records in this section.', 'patient.verification': 'Verification', 'patient.verified': 'verified', 'patient.unverified': 'unverified',
    'timeline.title': 'Timeline', 'timeline.empty': 'No timeline events in the offline cache.', 'timeline.all': 'All patients',
    'profile.title': 'Profile', 'profile.account': 'Account', 'profile.name': 'Name', 'profile.email': 'Email', 'profile.language': 'Language',
    'profile.server': 'Server URL', 'profile.save': 'Save', 'profile.device': 'Device ID', 'profile.storage': 'Local cache', 'profile.storageEnc': 'Encrypted SQLite (SQLCipher)', 'profile.storagePlain': 'Browser storage (development preview only)',
    'profile.sync': 'Sync', 'profile.logout': 'Log out', 'profile.logoutConfirm': 'Log out and remove offline data from this device?', 'profile.version': 'MyFamily Health Mobile v1.0.0',
    'msg.synced': 'Sync complete.', 'msg.syncFailed': 'Sync failed. Check your connection.', 'msg.expired': 'Session expired. Please log in again.',
    'msg.saved': 'Saved.', 'msg.serverSaved': 'Server URL saved.'
  },
  ms: {
    'app.name': 'MyFamily Health',
    'nav.home': 'Utama', 'nav.family': 'Keluarga', 'nav.patients': 'Pesakit', 'nav.timeline': 'Garis Masa', 'nav.profile': 'Profil', 'nav.back': 'Kembali',
    'login.subtitle': 'Akses luar talian yang selamat kepada rekod perubatan keluarga anda.',
    'login.headline': 'Rekod keluarga anda, sentiasa bersama anda.',
    'login.formTitle': 'Log masuk untuk meneruskan',
    'login.email': 'Alamat e-mel', 'login.password': 'Kata laluan', 'login.server': 'URL Pelayan',
    'login.submit': 'Log masuk', 'login.busy': 'Sedang log masuk\u2026',
    'login.readonly': 'Aplikasi mudah alih ini hanya baca. Tambah atau edit rekod dalam aplikasi web.',
    'login.failed': 'Log masuk gagal. Semak e-mel, kata laluan dan URL pelayan.',
    'login.network': 'Tidak dapat menghubungi pelayan. Semak sambungan dan URL pelayan.',
    'home.title': 'Utama', 'home.hello': 'Helo', 'home.subtitle': 'Ini ialah ringkasan kesihatan keluarga anda.', 'home.online': 'Dalam talian', 'home.offline': 'Luar talian',
    'home.lastSync': 'Penyegerakan terakhir', 'home.never': 'Belum disegerak',
    'home.cacheValid': 'Data luar talian sah sehingga', 'home.cacheExpired': 'Cache luar talian tamat tempoh. Sambung ke internet dan segerak untuk melihat rekod.', 'home.cacheExpiredOnline': 'Cache luar talian tamat tempoh. Segerak untuk melihat rekod.',
    'home.sync': 'Segerak sekarang', 'home.syncing': 'Menyegerak\u2026',
    'home.patients': 'Pesakit', 'home.families': 'Keluarga', 'home.upcoming': 'Janji temu akan datang (7 hari)', 'home.noUpcoming': 'Tiada janji temu dalam 7 hari akan datang.',
    'home.readonly': 'Data luar talian hanya baca. Perubahan di tempat lain dipaparkan selepas penyegerakan.',
    'home.viewPatients': 'Lihat pesakit',
    'family.title': 'Keluarga', 'family.empty': 'Tiada keluarga dalam cache luar talian.', 'family.role': 'Peranan anda', 'family.patients': 'Pesakit',
    'patients.title': 'Pesakit', 'patients.empty': 'Tiada pesakit tersedia luar talian.', 'patients.you': 'Akses',
    'patient.title': 'Pesakit', 'patient.notFound': 'Pesakit tidak dijumpai dalam cache luar talian.',
    'patient.records': 'Rekod', 'patient.details': 'Butiran pesakit',
    'tab.overview': 'Ringkasan', 'tab.conditions': 'Keadaan', 'tab.allergies': 'Alahan', 'tab.medications': 'Ubat', 'tab.labs': 'Makmal', 'tab.vitals': 'Vital', 'tab.documents': 'Dokumen', 'tab.timeline': 'Garis Masa',
    'patient.code': 'Kod pesakit', 'patient.dob': 'Tarikh lahir', 'patient.gender': 'Jantina', 'patient.blood': 'Kumpulan darah',
    'patient.identity': 'Nombor pengenalan', 'patient.phone': 'Telefon', 'patient.address': 'Alamat', 'patient.family': 'Keluarga', 'patient.notes': 'Nota perubatan',
    'patient.diagnosed': 'Didiagnosis', 'patient.status': 'Status', 'patient.severity': 'Keterukan', 'patient.reaction': 'Reaksi', 'patient.allergen': 'Alergen',
    'patient.dosage': 'Dos', 'patient.frequency': 'Kekerapan', 'patient.route': 'Laluan', 'patient.start': 'Tarikh mula', 'patient.end': 'Tarikh tamat', 'patient.prescriber': 'Pemberi resepi',
    'patient.lab': 'Makmal', 'patient.reportDate': 'Tarikh laporan', 'patient.result': 'Keputusan', 'patient.range': 'Julat rujukan', 'patient.flag': 'Tanda', 'patient.unit': 'Unit',
    'patient.measured': 'Diukur', 'patient.bp': 'Tekanan darah', 'patient.hr': 'Kadar jantung', 'patient.glucose': 'Glukosa darah', 'patient.weight': 'Berat', 'patient.height': 'Tinggi', 'patient.temp': 'Suhu', 'patient.spo2': 'SpO2', 'patient.bmi': 'BMI', 'patient.flags': 'Tanda',
    'patient.document': 'Dokumen', 'patient.date': 'Tarikh', 'patient.docsOffline': 'Fail dokumen tidak disimpan pada peranti. Lihat fail dalam aplikasi web atau semasa dalam talian.',
    'patient.empty': 'Tiada rekod dalam bahagian ini.', 'patient.verification': 'Pengesahan', 'patient.verified': 'disahkan', 'patient.unverified': 'belum disahkan',
    'timeline.title': 'Garis Masa', 'timeline.empty': 'Tiada peristiwa garis masa dalam cache luar talian.', 'timeline.all': 'Semua pesakit',
    'profile.title': 'Profil', 'profile.account': 'Akaun', 'profile.name': 'Nama', 'profile.email': 'E-mel', 'profile.language': 'Bahasa',
    'profile.server': 'URL Pelayan', 'profile.save': 'Simpan', 'profile.device': 'ID Peranti', 'profile.storage': 'Cache tempatan', 'profile.storageEnc': 'SQLite tersulit (SQLCipher)', 'profile.storagePlain': 'Storan pelayar (pratonton pembangunan sahaja)',
    'profile.sync': 'Segerak', 'profile.logout': 'Log keluar', 'profile.logoutConfirm': 'Log keluar dan buang data luar talian daripada peranti ini?', 'profile.version': 'MyFamily Health Mobile v1.0.0',
    'msg.synced': 'Penyegerakan selesai.', 'msg.syncFailed': 'Penyegerakan gagal. Semak sambungan anda.', 'msg.expired': 'Sesi tamat. Sila log masuk semula.',
    'msg.saved': 'Disimpan.', 'msg.serverSaved': 'URL pelayan disimpan.'
  }
};

let lang = 'en';

export function setLang(l) {
  lang = dict[l] ? l : 'en';
  if (typeof document !== 'undefined') document.documentElement.lang = lang === 'ms' ? 'ms' : 'en';
}
export function getLang() { return lang; }
export function t(key) { return (dict[lang] && dict[lang][key]) || dict.en[key] || key; }
