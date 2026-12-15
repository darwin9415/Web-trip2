/**
 * ============================================================
 * KOMODO SEASON TRIP LABUAN BAJO — Google Apps Script Backend
 * ============================================================
 * Sistem booking + database Google Sheets + dashboard admin.
 *
 * CARA PASANG — dibahas lengkap di docs/PANDUAN-PASANG.md
 * Ringkas:
 *  1. Buat Google Spreadsheet baru dari akun
 *     komodoseasontriplabuanbajo@gmail.com.
 *  2. Extensions → Apps Script → tempel seluruh isi file ini.
 *  3. Jalankan fungsi setup() satu kali (otorisasi diminta → izinkan).
 *  4. setup() membuat 9 sheet, kredensial admin, dan menu "KST Admin".
 *  5. Deploy → New deployment → Web app → akses "Anyone".
 *  6. Salin URL /exec ke assets/js/config.js pada website.
 * ============================================================
 */

var ADMIN_EMAIL = 'komodoseasontriplabuanbajo@gmail.com';
var SHEETS = {
  BOOKINGS: 'Bookings',
  CUSTOMERS: 'Customers',
  PAYMENTS: 'Payments',
  EXPENSES: 'Expenses',
  INQUIRIES: 'Inquiries',
  BOATS: 'Boats & Trips',
  REVIEWS: 'Reviews',
  SETTINGS: 'Settings',
  LOGS: 'Activity Logs',
  COUNTERS: 'Counters' // internal; tidak wajib tampil
};
var BOOKING_STATUS = ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Lunas', 'Selesai', 'Dibatalkan'];
var PAYMENT_STATUS = ['Belum Bayar', 'DP Dibayar', 'Lunas'];
var EXPENSE_CATS = ['Boat', 'Fuel', 'Meals', 'Tickets', 'Commissions', 'Others'];
var TOKEN_HOURS = 8; // masa berlaku token admin
var DP_DEADLINE_HOURS = 24; // batas bayar DP setelah invoice
var DP_REMIND_BEFORE_HOURS = 6; // pengingat 6 jam sebelum batas

/* ============================================================
 * SETUP — jalankan SATU KALI
 * ============================================================ */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var headers = {};
  headers[SHEETS.BOOKINGS] = [
    'Booking ID', 'Tanggal Pesan', 'Tanggal Trip', 'Paket', 'Paket Slug', 'Jumlah Peserta',
    'Harga per Orang', 'Total Harga', 'DP', 'Pembayaran Diterima', 'Sisa Pembayaran',
    'Status Booking', 'Status Pembayaran', 'Nama Tamu', 'Email', 'WhatsApp',
    'Lokasi Penjemputan', 'Catatan', 'Bahasa Tamu', 'Invoice Number', 'Invoice URL',
    'Tanggal Invoice', 'Reminder DP Terkirim', 'Reminder Trip Terkirim', 'UCapan Terkirim', 'Customer ID'
  ];
  headers[SHEETS.CUSTOMERS] = [
    'Customer ID', 'Nama', 'Email', 'WhatsApp', 'Total Transaksi', 'Jumlah Booking',
    'Booking Terakhir', 'Catatan Admin', 'Diskon (%)', 'Dibuat'
  ];
  headers[SHEETS.PAYMENTS] = [
    'ID', 'Booking ID', 'Tanggal', 'Jenis (DP/Pelunasan/Lainnya)', 'Jumlah', 'Metode',
    'Bank Transfer ke', 'Catatan', 'Dicatat Oleh'
  ];
  headers[SHEETS.EXPENSES] = [
    'ID', 'Tanggal', 'Booking ID', 'Kategori', 'Deskripsi', 'Jumlah', 'Boat/Trip', 'Dicatat Oleh'
  ];
  headers[SHEETS.INQUIRIES] = [
    'ID', 'Tanggal', 'Nama', 'Email', 'WhatsApp', 'Subjek', 'Pesan', 'Bahasa', 'Status', 'Dibalas Via'
  ];
  headers[SHEETS.BOATS] = [
    'Trip Date', 'Booking ID', 'Nama Kapal', 'Jenis Kapal', 'Kontak Pemilik', 'Nama Kapten',
    'Kontak Kapten', 'Jumlah Kru', 'Kapasitas', 'Biaya Boat', 'Catatan'
  ];
  headers[SHEETS.REVIEWS] = [
    'ID', 'Booking ID', 'Nama', 'Negara/Bahasa', 'Rating', 'Ulasan', 'Tanggal Ulasan',
    'Trip/Paket', 'Status (Pending/Tampil)', 'Tampil di Homepage'
  ];
  headers[SHEETS.SETTINGS] = ['Key', 'Value', 'Keterangan'];
  headers[SHEETS.LOGS] = ['Waktu', 'Aktor', 'Aksi', 'Detail'];
  headers[SHEETS.COUNTERS] = ['Nama', 'Nilai'];
  headers['Blog'] = ['Post ID', 'Lang', 'Judul', 'Ringkasan', 'Isi', 'Cover URL', 'Tanggal', 'Status (draft/published)', 'Dibuat', 'Penulis'];

  Object.keys(headers).forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.clear();
    sh.getRange(1, 1, 1, headers[name].length).setValues([headers[name]])
      .setFontWeight('bold').setBackground('#0A2540').setFontColor('#FFFFFF');
    sh.setFrozenRows(1);
  });

  // nilai default Settings
  var defaults = [
    ['business_name', 'Komodo Season Trip', 'Nama usaha'],
    ['business_address', 'Jalan Alo Tanis, Labuan Bajo, Nusa Tenggara Timur, Indonesia', 'Alamat'],
    ['business_email', ADMIN_EMAIL, 'Email usaha'],
    ['wa_number', '6285337591753', 'WhatsApp admin (format 62…)'],
    ['dp_percent_regular', '30', 'DP paket reguler (%)'],
    ['dp_deadline_hours', String(DP_DEADLINE_HOURS), 'Batas bayar DP setelah invoice (jam)'],
    ['dp_remind_before_hours', String(DP_REMIND_BEFORE_HOURS), 'Kirim pengingat DP sebelum batas (jam)'],
    ['payment_bank', 'BELUM DIISI — isi nama bank, nomor rekening, dan nama pemilik', 'Rekening bank (tampil di invoice)'],
    ['payment_qris', 'PLACEHOLDER — unggah gambar QRIS asli lalu isi URL Drive di sini', 'QRIS (tampil di invoice)'],
    ['signature_url', '', 'URL gambar tanda tangan digital admin (opsional)'],
    ['currency_rates', JSON.stringify({ IDR: 1, USD: 15800, EUR: 17200, AUD: 10500, SGD: 11800, CNY: 2200, MYR: 3550, GBP: 20100 }), 'Kurs estimasi (1 USD = X IDR, dst.)'],
    ['currency_rates_date', '2026-12-01', 'Tanggal pembaruan kurs'],
    ['site_url', 'https://darwin9415.github.io/Web-trip2/', 'URL website'],
    ['invoice_folder', '', 'ID folder Drive invoice (diisi otomatis)']
  ];
  var setSh = ss.getSheetByName(SHEETS.SETTINGS);
  setSh.getRange(2, 1, defaults.length, 3).setValues(defaults);

  // folder Drive untuk invoice
  var folder;
  try {
    var existing = DriveApp.getFoldersByName('KST Invoices');
    folder = existing.hasNext() ? existing.next() : DriveApp.createFolder('KST Invoices');
    setSh.getRange(getSettingRow('invoice_folder') || defaults.length + 2, 2).setValue(folder.getId());
  } catch (err) { /* folder opsional */ }

  // kredensial admin: password awal dibuat & dikirim via email
  setupAdminCredentials();

  // trigger pengingat otomatis
  installTriggers();

  log('system', 'setup', 'Struktur sheet, kredensial, dan trigger dibuat');
  return 'Setup selesai. Periksa email ' + ADMIN_EMAIL + ' untuk password awal admin.';
}

function getSettingRow(key) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SETTINGS);
  var data = sh.getDataRange().getValues();
  for (var i = 0; i < data.length; i++) {
    if (data[i][0] === key) return i + 1;
  }
  return null;
}

/* ============================================================
 * KEAMANAN & UTIL
 * ============================================================ */
function propStore() { return PropertiesService.getScriptProperties(); }

function getSecret() {
  var s = propStore().getProperty('KST_SECRET');
  if (!s) {
    s = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    propStore().setProperty('KST_SECRET', s);
  }
  return s;
}

function sha256(text) {
  var raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  return raw.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function hashPassword(password, salt) { return sha256(salt + ':' + password); }

function hmac(msg) {
  return Utilities.computeHmacSha256Signature(msg, getSecret())
    .map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

/** Token = waktuKedaluwarsa.hmac — tidak menyimpan password di frontend */
function makeToken() {
  var exp = Date.now() + TOKEN_HOURS * 3600 * 1000;
  return exp + '.' + hmac(String(exp));
}

function checkToken(token) {
  if (!token || token.indexOf('.') < 0) return false;
  var parts = token.split('.');
  var exp = Number(parts[0]);
  if (!exp || Date.now() > exp) return false;
  return hmac(String(exp)) === parts[1];
}

/** sanitasi teks bebas */
function sanitize(value, maxLen) {
  var s = String(value == null ? '' : value).replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  return s.slice(0, maxLen || 500);
}

function validEmail(v) { return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(v)); }

function validWa(v) {
  var d = String(v || '').replace(/[^\d]/g, '');
  if (d.indexOf('0') === 0) d = '62' + d.slice(1);
  if (d.indexOf('62') !== 0) d = '62' + d;
  return /^62\d{8,13}$/.test(d) ? d : null;
}

/** batas laju: maks n aksi per jam per kunci (anti-spam) */
function rateLimit(key, max) {
  var cache = CacheService.getScriptCache();
  var k = 'rl_' + key;
  var n = Number(cache.get(k) || 0);
  if (n >= (max || 5)) return false;
  cache.put(k, String(n + 1), 3600);
  return true;
}

function log(actor, action, detail) {
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.LOGS);
    sh.appendRow([new Date(), actor, action, sanitize(detail, 500)]);
  } catch (err) { /* logging tidak boleh menggagalkan aksi utama */ }
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function setting(key, fallback) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SETTINGS);
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (data[i][0] === key) return data[i][1];
  }
  return fallback;
}

function sheetRows(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  var data = sh.getDataRange().getValues();
  var head = data.shift();
  return data.map(function (row) {
    var o = {};
    head.forEach(function (h, i) { o[h] = row[i]; });
    return o;
  }).filter(function (o) { return Object.keys(o).length && o[head0(head)] !== ''; });
}
function head0(head) { return head[0]; }

function nextCounter(name, width, pad) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(SHEETS.COUNTERS);
    if (!sh) { sh = ss.insertSheet(SHEETS.COUNTERS); sh.appendRow(['Nama', 'Nilai']); }
    var data = sh.getDataRange().getValues();
    var row = 0, val = 0;
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === name) { row = i + 1; val = Number(data[i][1]) || 0; break; }
    }
    val += 1;
    if (row) { sh.getRange(row, 2).setValue(val); }
    else { sh.appendRow([name, val]); }
    return pad ? ('0000' + val).slice(-width) : String(val);
  } finally {
    lock.releaseLock();
  }
}

function fmtIDR(n) {
  return 'Rp ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/* ============================================================
 * API ROUTER
 * ============================================================ */
function doPost(e) {
  var body = {};
  try { body = JSON.parse(e.postData.contents || '{}'); } catch (err) { }
  var action = String(body.action || '');

  // ---- endpoint publik (tanpa token) ----
  if (action === 'createBooking') return apiCreateBooking(body);
  if (action === 'createInquiry') return apiCreateInquiry(body);

  // ---- endpoint autentikasi (tanpa token) ----
  if (action === 'adminLogin') return apiLogin(body);
  if (action === 'requestReset') return apiRequestReset(body);
  if (action === 'doReset') return apiDoReset(body);

  // ---- endpoint admin (butuh token) ----
  if (!checkToken(body.token)) return json({ ok: false, error: 'unauthorized' });
  switch (action) {
    case 'changePassword': return apiChangePassword(body);
    case 'getBookings': return apiGetBookings(body);
    case 'getBooking': return apiGetBooking(body);
    case 'updateBooking': return apiUpdateBooking(body);
    case 'confirmBooking': return apiConfirmBooking(body);
    case 'recordPayment': return apiRecordPayment(body);
    case 'getCustomers': return apiGetCustomers(body);
    case 'updateCustomer': return apiUpdateCustomer(body);
    case 'saveBoat': return apiSaveBoat(body);
    case 'getBoats': return apiGetBoats(body);
    case 'getExpenses': return apiGetExpenses(body);
    case 'saveExpense': return apiSaveExpense(body);
    case 'deleteExpense': return apiDeleteExpense(body);
    case 'getReviews': return apiGetReviews(body);
    case 'saveReview': return apiSaveReview(body);
    case 'getInquiries': return apiGetInquiries(body);
    case 'updateInquiry': return apiUpdateInquiry(body);
    case 'getDashboard': return apiGetDashboard();
    case 'getFinancialReport': return apiGetFinancialReport(body);
    case 'getSettings': return apiGetSettings();
    case 'saveSettings': return apiSaveSettings(body);
    case 'createInvoice': return apiCreateInvoice(body);
    case 'sendEmail': return apiSendEmail(body);
    case 'getBlogPosts': return apiGetBlogPosts(body);
    case 'saveBlogPost': return apiSaveBlogPost(body);
    case 'deleteBlogPost': return apiDeleteBlogPost(body);
    case 'autoTranslatePost': return apiAutoTranslatePost(body);
    case 'exportBackup': return apiExportBackup();
    case 'exportCsv': return apiExportCsv(body);
    default: return json({ ok: false, error: 'unknown-action' });
  }
}

function doGet(e) {
  var p = e.parameter || {};
  if (p.action === 'reviews') return publicReviews(p.lang);
  if (p.action === 'blog') return publicBlog(p.lang);
  if (p.action === 'settings') return publicSettings();
  return json({ ok: true, service: 'Komodo Season Trip API' });
}

/* ============================================================
 * AUTENTIKASI ADMIN
 * ============================================================ */
function setupAdminCredentials() {
  var props = propStore();
  if (props.getProperty('KST_ADMIN_HASH')) return; // sudah ada
  var pw = 'KST-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  var salt = Utilities.getUuid();
  props.setProperties({
    KST_ADMIN_EMAIL: ADMIN_EMAIL,
    KST_ADMIN_SALT: salt,
    KST_ADMIN_HASH: hashPassword(pw, salt)
  });
  MailApp.sendEmail(ADMIN_EMAIL, 'Password Admin Komodo Season Trip',
    'Password awal dashboard admin Anda:\n\n' + pw +
    '\n\nSegera ganti password melalui menu "Ganti Password" di dashboard.\nURL dashboard: (alamat website Anda)/admin/');
}

function apiLogin(body) {
  var email = String(body.email || '').toLowerCase().trim();
  if (!rateLimit('login_' + email, 5)) return json({ ok: false, error: 'Terlalu banyak percobaan. Coba lagi dalam 1 jam.' });
  var props = propStore();
  if (email !== String(props.getProperty('KST_ADMIN_EMAIL')).toLowerCase()) {
    log(email, 'login-gagal', 'email salah');
    return json({ ok: false, error: 'Email atau password salah.' });
  }
  var hash = hashPassword(String(body.password || ''), props.getProperty('KST_ADMIN_SALT'));
  if (hash !== props.getProperty('KST_ADMIN_HASH')) {
    log(email, 'login-gagal', 'password salah');
    return json({ ok: false, error: 'Email atau password salah.' });
  }
  log(email, 'login', 'Berhasil masuk');
  return json({ ok: true, token: makeToken(), email: email });
}

function apiRequestReset(body) {
  var email = String(body.email || '').toLowerCase().trim();
  if (email !== ADMIN_EMAIL) return json({ ok: false, error: 'Email tidak dikenal.' });
  if (!rateLimit('reset_' + email, 3)) return json({ ok: false, error: 'Terlalu sering. Coba lagi nanti.' });
  var code = String(Math.floor(100000 + Math.random() * 900000));
  CacheService.getScriptCache().put('reset_' + email, code + ':' + Date.now(), 1800); // 30 menit
  MailApp.sendEmail(email, 'Kode Reset Password Komodo Season Trip',
    'Kode reset Anda: ' + code + '\n\nBerlaku 30 menit. Jika Anda tidak meminta reset, abaikan email ini.');
  return json({ ok: true, message: 'Kode reset dikirim ke email admin.' });
}

function apiDoReset(body) {
  var email = String(body.email || '').toLowerCase().trim();
  var cache = CacheService.getScriptCache();
  var stored = cache.get('reset_' + email);
  if (!stored) return json({ ok: false, error: 'Kode tidak ditemukan atau kedaluwarsa.' });
  if (stored.split(':')[0] !== String(body.code || '')) return json({ ok: false, error: 'Kode salah.' });
  var newPw = String(body.newPassword || '');
  if (newPw.length < 8) return json({ ok: false, error: 'Password minimal 8 karakter.' });
  var salt = Utilities.getUuid();
  propStore().setProperties({ KST_ADMIN_SALT: salt, KST_ADMIN_HASH: hashPassword(newPw, salt) });
  cache.remove('reset_' + email);
  log(email, 'reset-password', 'Password direset via email');
  return json({ ok: true, message: 'Password berhasil diganti. Silakan login.' });
}

function apiChangePassword(body) {
  var props = propStore();
  var oldHash = hashPassword(String(body.oldPassword || ''), props.getProperty('KST_ADMIN_SALT'));
  if (oldHash !== props.getProperty('KST_ADMIN_HASH')) return json({ ok: false, error: 'Password lama salah.' });
  var newPw = String(body.newPassword || '');
  if (newPw.length < 8) return json({ ok: false, error: 'Password baru minimal 8 karakter.' });
  var salt = Utilities.getUuid();
  props.setProperties({ KST_ADMIN_SALT: salt, KST_ADMIN_HASH: hashPassword(newPw, salt) });
  log('admin', 'change-password', 'Password diganti dari dashboard');
  return json({ ok: true });
}

/* ============================================================
 * BOOKING (PUBLIK)
 * ============================================================ */
var HARGA = {
  'one-day-trip-komodo': 1200000,
  'half-day-kelor-manjarite-kalong': 600000,
  'city-tour-labuan-bajo': 700000,
  'private-charter-speedboat': 0 // penawaran admin
};

function apiCreateBooking(body) {
  // validasi server-side
  var name = sanitize(body.name, 80);
  var email = sanitize(body.email, 120);
  var wa = validWa(body.wa);
  var date = String(body.tripDate || '');
  var pickup = sanitize(body.pickup, 160);
  var notes = sanitize(body.notes, 500);
  var guests = Math.max(1, Math.min(50, parseInt(body.guests, 10) || 1));
  var slug = String(body.packageSlug || '');
  var lang = String(body.lang || 'id');

  if (name.length < 3) return json({ ok: false, error: 'invalid-name' });
  if (!validEmail(email)) return json({ ok: false, error: 'invalid-email' });
  if (!wa) return json({ ok: false, error: 'invalid-wa' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ ok: false, error: 'invalid-date' });
  if (!HARGE_OK(slug)) return json({ ok: false, error: 'invalid-package' });
  if (!rateLimit('book_' + wa + '_' + email, 3)) return json({ ok: false, error: 'too-many' });

  var priceEach = HARGA[slug] || 0;
  var total = priceEach * guests;
  var dpPct = Number(setting('dp_percent_regular', 30));
  var dp = total ? Math.round(total * dpPct / 100) : 0;

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  var bookingId, customerId;
  try {
    // booking ID per hari: KST-YYYYMMDD-001
    var dmy = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyyMMdd');
    var seq = nextCounter('day_' + dmy, 3, true);
    bookingId = 'KST-' + dmy + '-' + seq;

    // customer by email/wa
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var csh = ss.getSheetByName(SHEETS.CUSTOMERS);
    var cdata = csh.getDataRange().getValues();
    var found = -1;
    for (var i = 1; i < cdata.length; i++) {
      if (String(cdata[i][2]).toLowerCase() === email.toLowerCase() || String(cdata[i][3]) === wa) { found = i + 1; break; }
    }
    if (found > 0) {
      customerId = cdata[found - 1][0];
      csh.getRange(found, 5).setValue(Number(cdata[found - 1][4] || 0) + total); // total transaksi
      csh.getRange(found, 6).setValue(Number(cdata[found - 1][5] || 0) + 1);
      csh.getRange(found, 7).setValue(date);
    } else {
      customerId = 'KST-' + nextCounter('customer', 4, true);
      csh.appendRow([customerId, name, email, wa, total, 1, date, '', 0, new Date()]);
    }

    var bsh = ss.getSheetByName(SHEETS.BOOKINGS);
    bsh.appendRow([
      bookingId, new Date(), date, sanitize(body.packageName, 100), slug, guests,
      priceEach, total, dp, 0, total,
      BOOKING_STATUS[0], PAYMENT_STATUS[0], name, email, wa,
      pickup, notes, lang, '', '', '', '', '', '', customerId
    ]);
  } finally {
    lock.releaseLock();
  }

  log('guest', 'create-booking', bookingId + ' · ' + slug + ' · ' + guests + ' pax');
  // notifikasi admin + terima kasih ke tamu (bahasa tamu)
  emailAdminNewBooking({ bookingId: bookingId, name: name, email: email, wa: wa, date: date, guests: guests, slug: slug, total: total, dp: dp, pickup: pickup, notes: notes, lang: lang });
  emailGuestBookingReceived(bookingId, email, lang);

  return json({ ok: true, bookingId: bookingId });
}
function HARGE_OK(slug) { return Object.prototype.hasOwnProperty.call(HARGA, slug); }

function apiCreateInquiry(body) {
  var name = sanitize(body.name, 80);
  var email = sanitize(body.email, 120);
  var message = sanitize(body.message, 1500);
  var subject = sanitize(body.subject, 100);
  var phone = body.phone ? validWa(body.phone) : '';
  if (name.length < 3) return json({ ok: false, error: 'invalid-name' });
  if (!validEmail(email)) return json({ ok: false, error: 'invalid-email' });
  if (message.length < 10) return json({ ok: false, error: 'invalid-message' });
  if (!rateLimit('inq_' + email, 3)) return json({ ok: false, error: 'too-many' });

  var id = 'INQ-' + nextCounter('inquiry', 4, true);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.getSheetByName(SHEETS.INQUIRIES)
    .appendRow([id, new Date(), name, email, phone || '', subject, message, String(body.lang || 'id'), 'Baru', '']);
  log('guest', 'create-inquiry', id + ' · ' + subject);
  MailApp.sendEmail(ADMIN_EMAIL, 'Inquiry baru ' + id + ': ' + subject,
    'Dari: ' + name + ' <' + email + '>\nWA: ' + (phone || '-') + '\n\n' + message);
  return json({ ok: true, inquiryId: id });
}

/* ============================================================
 * DATA PUBLIK (dipakai website via GET)
 * ============================================================ */
function publicReviews(lang) {
  var rows = sheetRows(SHEETS.REVIEWS)
    .filter(function (r) { return String(r['Status (Pending/Tampil)']) === 'Tampil'; })
    .map(function (r) {
      return {
        name: r['Nama'], rating: r['Rating'], text: r['Ulasan'],
        date: Utilities.formatDate(new Date(r['Tanggal Ulasan'] || new Date()), 'Asia/Makassar', 'dd MMM yyyy'),
        trip: r['Trip/Paket']
      };
    });
  if (rows.length) {
    var avg = rows.reduce(function (s, r) { return s + Number(r.rating || 5); }, 0) / rows.length;
    return json({ ok: true, reviews: rows, count: rows.length, rating: avg.toFixed(1) });
  }
  return json({ ok: true, reviews: [], count: 0, rating: 0 });
}

function publicBlog(lang) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Blog');
  var rows = [];
  if (sh) {
    var data = sh.getDataRange().getValues();
    var head = data.shift() || [];
    rows = data.filter(function (r) { return String(r[7]) === 'published' && String(r[1]) === String(lang || 'id'); })
      .map(function (r) {
        return { title: r[2], excerpt: r[3], body: r[4], date: Utilities.formatDate(new Date(r[6] || new Date()), 'Asia/Makassar', 'yyyy-MM-dd'), cover: r[5] };
      });
  }
  return json({ ok: true, posts: rows });
}

/* ============================================================
 * ADMIN: BOOKING
 * ============================================================ */
function apiGetBookings(body) {
  var qName = String(body.searchName || '').toLowerCase();
  var qDate = String(body.searchDate || '');
  var status = String(body.status || '');
  var rows = sheetRows(SHEETS.BOOKINGS).reverse();
  if (qName) rows = rows.filter(function (r) {
    return String(r['Nama Tamu']).toLowerCase().indexOf(qName) > -1 ||
           String(r['Booking ID']).toLowerCase().indexOf(qName) > -1;
  });
  if (qDate) rows = rows.filter(function (r) { return String(r['Tanggal Trip']).indexOf(qDate) === 0; });
  if (status) rows = rows.filter(function (r) { return String(r['Status Booking']) === status; });
  return json({ ok: true, bookings: rows.slice(0, 300) });
}

function findBookingRow(bid) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEETS.BOOKINGS);
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(bid)) return { sheet: sh, row: i + 1, data: data[i], head: data[0] };
  }
  return null;
}

function apiGetBooking(body) {
  var b = findBookingRow(String(body.bookingId || ''));
  if (!b) return json({ ok: false, error: 'not-found' });
  var o = {};
  b.head.forEach(function (h, i) { o[h] = b.data[i]; });
  var payments = sheetRows(SHEETS.PAYMENTS).filter(function (p) { return String(p['Booking ID']) === String(body.bookingId); });
  var boat = sheetRows(SHEETS.BOATS).filter(function (x) { return String(x['Booking ID']) === String(body.bookingId); });
  return json({ ok: true, booking: o, payments: payments, boat: boat[0] || null });
}

function apiUpdateBooking(body) {
  var b = findBookingRow(String(body.bookingId || ''));
  if (!b) return json({ ok: false, error: 'not-found' });
  var allowed = {
    'Status Booking': BOOKING_STATUS, 'Status Pembayaran': PAYMENT_STATUS,
    'Tanggal Trip': null, 'Lokasi Penjemputan': null, 'Catatan': null,
    'Total Harga': null, 'DP': null, 'Jumlah Peserta': null
  };
  var sh = b.sheet;
  Object.keys(allowed).forEach(function (col) {
    if (body.values[col] !== undefined) {
      if (allowed[col] && allowed[col].indexOf(String(body.values[col])) < 0) return;
      var idx = b.head.indexOf(col) + 1;
      sh.getRange(b.row, idx).setValue(body.values[col]);
    }
  });
  log('admin', 'update-booking', body.bookingId + ' ' + JSON.stringify(body.values).slice(0, 200));
  return json({ ok: true });
}

/** Konfirmasi booking: set status + kirim email konfirmasi + invoice PDF */
function apiConfirmBooking(body) {
  var b = findBookingRow(String(body.bookingId || ''));
  if (!b) return json({ ok: false, error: 'not-found' });
  var sh = b.sheet;
  var iStatus = b.head.indexOf('Status Booking') + 1;
  sh.getRange(b.row, iStatus).setValue('Dikonfirmasi');
  var o = {};
  b.head.forEach(function (h, i) { o[h] = b.data[i]; });

  var inv = apiCreateInvoice({ token: body.token, bookingId: body.bookingId });
  var invUrl = '';
  try { invUrl = JSON.parse(inv.getContent()).url || ''; } catch (err) { }
  log('admin', 'confirm-booking', body.bookingId);
  emailGuestBookingConfirmed(o, invUrl);
  return json({ ok: true, invoiceUrl: invUrl });
}

function apiRecordPayment(body) {
  var b = findBookingRow(String(body.bookingId || ''));
  if (!b) return json({ ok: false, error: 'not-found' });
  var o = {};
  b.head.forEach(function (h, i) { o[h] = b.data[i]; });

  var amount = Math.max(0, Math.round(Number(body.amount) || 0));
  var jenis = ['DP', 'Pelunasan', 'Lainnya'].indexOf(String(body.kind)) >= 0 ? String(body.kind) : 'DP';
  var metode = ['Bank Transfer', 'Cash', 'QRIS'].indexOf(String(body.method)) >= 0 ? String(body.method) : 'Bank Transfer';

  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.getSheetByName(SHEETS.PAYMENTS).appendRow([
    'PAY-' + nextCounter('payment', 4, true), String(body.bookingId), new Date(), jenis,
    amount, metode, sanitize(body.bankTo, 60), sanitize(body.note, 200), 'admin'
  ]);

  // hitung ulang keuangan booking
  var paid = 0;
  sheetRows(SHEETS.PAYMENTS).forEach(function (p) {
    if (String(p['Booking ID']) === String(body.bookingId)) paid += Number(p['Jumlah']) || 0;
  });
  var total = Number(o['Total Harga']) || 0;
  var sisa = Math.max(0, total - paid);
  var payStatus = paid >= total && total > 0 ? 'Lunas' : (paid > 0 ? 'DP Dibayar' : 'Belum Bayar');
  var bookStatus = payStatus === 'Lunas' ? 'Lunas' : String(o['Status Booking']);
  if (bookStatus === 'Menunggu Konfirmasi') bookStatus = 'Dikonfirmasi';

  var sh = b.sheet;
  sh.getRange(b.row, b.head.indexOf('Pembayaran Diterima') + 1).setValue(paid);
  sh.getRange(b.row, b.head.indexOf('Sisa Pembayaran') + 1).setValue(sisa);
  sh.getRange(b.row, b.head.indexOf('Status Pembayaran') + 1).setValue(payStatus);
  sh.getRange(b.row, b.head.indexOf('Status Booking') + 1).setValue(bookStatus);

  log('admin', 'record-payment', body.bookingId + ' ' + jenis + ' ' + amount);
  emailGuestPaymentRecorded(o, paid, sisa, jenis, amount);
  return json({ ok: true, paid: paid, sisa: sisa, status: payStatus });
}

/* ============================================================
 * ADMIN: PELANGGAN, KAPAL, BIAYA, ULASAN, INQUIRY
 * ============================================================ */
function apiGetCustomers(body) {
  var q = String(body.search || '').toLowerCase();
  var rows = sheetRows(SHEETS.CUSTOMERS);
  if (q) rows = rows.filter(function (r) {
    return (String(r['Nama']) + ' ' + r['Email'] + ' ' + r['WhatsApp'] + ' ' + r['Customer ID']).toLowerCase().indexOf(q) > -1;
  });
  // lampirkan riwayat booking
  var bookings = sheetRows(SHEETS.BOOKINGS);
  rows = rows.map(function (c) {
    c['Riwayat'] = bookings.filter(function (b) {
      return String(b['Customer ID']) === String(c['Customer ID']) || String(b['WhatsApp']) === String(c['WhatsApp']);
    }).map(function (b) { return b['Booking ID'] + ' · ' + b['Tanggal Trip'] + ' · ' + b['Paket']; }).join('\n');
    return c;
  });
  return json({ ok: true, customers: rows });
}

function apiUpdateCustomer(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEETS.CUSTOMERS);
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(body.customerId)) {
      if (body.note !== undefined) sh.getRange(i + 1, 8).setValue(sanitize(body.note, 300));
      if (body.discount !== undefined) sh.getRange(i + 1, 9).setValue(Math.max(0, Math.min(50, Number(body.discount) || 0)));
      log('admin', 'update-customer', String(body.customerId));
      return json({ ok: true });
    }
  }
  return json({ ok: false, error: 'not-found' });
}

function apiSaveBoat(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEETS.BOATS);
  var d = String(body.tripDate || ''), bid = String(body.bookingId || '');
  var data = sh.getDataRange().getValues();
  var row = [d, bid, sanitize(body.boatName, 80), sanitize(body.boatType, 60), sanitize(body.ownerContact, 120),
             sanitize(body.captain, 80), sanitize(body.captainContact, 120), body.crew || '',
             body.capacity || '', Number(body.boatCost) || 0, sanitize(body.note, 300)];
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === d && String(data[i][1]) === bid) {
      sh.getRange(i + 1, 1, 1, row.length).setValues([row]);
      log('admin', 'save-boat', bid + ' diperbarui');
      return json({ ok: true, updated: true });
    }
  }
  sh.appendRow(row);
  log('admin', 'save-boat', bid + ' baru');
  return json({ ok: true, updated: false });
}

function apiGetBoats(body) {
  var rows = sheetRows(SHEETS.BOATS);
  if (body.tripDate) rows = rows.filter(function (r) { return String(r['Trip Date']).indexOf(body.tripDate) === 0; });
  return json({ ok: true, boats: rows });
}

function apiGetExpenses(body) {
  var rows = sheetRows(SHEETS.EXPENSES);
  if (body.from) rows = rows.filter(function (r) { return new Date(r['Tanggal']) >= new Date(body.from); });
  if (body.to) rows = rows.filter(function (r) { return new Date(r['Tanggal']) <= new Date(body.to); });
  return json({ ok: true, expenses: rows });
}

function apiSaveExpense(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var cat = EXPENSE_CATS.indexOf(String(body.category)) >= 0 ? String(body.category) : 'Others';
  ss.getSheetByName(SHEETS.EXPENSES).appendRow([
    'EXP-' + nextCounter('expense', 4, true), new Date(), String(body.bookingId || ''), cat,
    sanitize(body.description, 200), Math.round(Number(body.amount) || 0), sanitize(body.boat, 80), 'admin'
  ]);
  log('admin', 'save-expense', cat + ' ' + body.amount);
  return json({ ok: true });
}

function apiDeleteExpense(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEETS.EXPENSES);
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(body.id)) {
      sh.deleteRow(i + 1);
      log('admin', 'delete-expense', String(body.id));
      return json({ ok: true });
    }
  }
  return json({ ok: false, error: 'not-found' });
}

function apiGetReviews(body) {
  return json({ ok: true, reviews: sheetRows(SHEETS.REVIEWS) });
}

function apiSaveReview(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEETS.REVIEWS);
  var r = [String(body.id || 'REV-' + nextCounter('review', 4, true)), String(body.bookingId || ''),
           sanitize(body.name, 80), sanitize(body.lang, 10), Math.max(1, Math.min(5, Number(body.rating) || 5)),
           sanitize(body.text, 600), body.date || new Date(), sanitize(body.trip, 100),
           ['Pending', 'Tampil'].indexOf(String(body.status)) >= 0 ? String(body.status) : 'Pending',
           body.onHomepage ? 'Ya' : 'Tidak'];
  if (body.row) { sh.getRange(Number(body.row), 1, 1, r.length).setValues([r]); }
  else { sh.appendRow(r); }
  log('admin', 'save-review', String(body.id || 'baru'));
  return json({ ok: true });
}

function apiGetInquiries() {
  return json({ ok: true, inquiries: sheetRows(SHEETS.INQUIRIES).reverse() });
}

function apiUpdateInquiry(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEETS.INQUIRIES);
  var data = sh.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(body.id)) {
      sh.getRange(i + 1, 9).setValue(sanitize(body.status, 40));
      sh.getRange(i + 1, 10).setValue(sanitize(body.repliedVia, 60));
      return json({ ok: true });
    }
  }
  return json({ ok: false, error: 'not-found' });
}

/* ============================================================
 * ADMIN: DASHBOARD & LAPORAN KEUANGAN
 * ============================================================ */
function apiGetDashboard() {
  var bookings = sheetRows(SHEETS.BOOKINGS);
  var today = Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd');
  var active = bookings.filter(function (b) { return String(b['Status Booking']) !== 'Dibatalkan'; });
  var revenue = active.reduce(function (s, b) { return s + (Number(b['Pembayaran Diterima']) || 0); }, 0);
  var outstanding = active.reduce(function (s, b) { return s + (Number(b['Sisa Pembayaran']) || 0); }, 0);
  var expenses = sheetRows(SHEETS.EXPENSES).reduce(function (s, x) { return s + (Number(x['Jumlah']) || 0); }, 0);
  return json({
    ok: true,
    stats: {
      totalBooking: bookings.length,
      menunggu: bookings.filter(function (b) { return b['Status Booking'] === 'Menunggu Konfirmasi'; }).length,
      dikonfirmasi: bookings.filter(function (b) { return b['Status Booking'] === 'Dikonfirmasi'; }).length,
      lunas: bookings.filter(function (b) { return b['Status Booking'] === 'Lunas'; }).length,
      selesai: bookings.filter(function (b) { return b['Status Booking'] === 'Selesai'; }).length,
      dibatalkan: bookings.filter(function (b) { return b['Status Booking'] === 'Dibatalkan'; }).length,
      tripHariIni: bookings.filter(function (b) { return String(b['Tanggal Trip']).indexOf(today) === 0; }).length,
      pelanggan: sheetRows(SHEETS.CUSTOMERS).length,
      inquiryBaru: sheetRows(SHEETS.INQUIRIES).filter(function (i) { return String(i['Status']) === 'Baru'; }).length,
      revenueDiterima: revenue,
      piutangSisa: outstanding,
      totalBiaya: expenses,
      labaKotor: revenue,
      labaBersih: revenue - expenses
    }
  });
}

/** Laporan keuangan harian/mingguan/bulanan/tahunan/per-trip */
function apiGetFinancialReport(body) {
  var period = String(body.period || 'monthly'); // daily|weekly|monthly|yearly|trip
  var from = body.from ? new Date(body.from) : null;
  var to = body.to ? new Date(body.to) : null;
  var bookings = sheetRows(SHEETS.BOOKINGS).filter(function (b) {
    var d = new Date(b['Tanggal Pesan']);
    return (!from || d >= from) && (!to || d <= to);
  });
  var expenses = sheetRows(SHEETS.EXPENSES).filter(function (x) {
    var d = new Date(x['Tanggal']);
    return (!from || d >= from) && (!to || d <= to);
  });

  var totalHarga = 0, diterima = 0, sisa = 0, dp = 0;
  bookings.forEach(function (b) {
    totalHarga += Number(b['Total Harga']) || 0;
    diterima += Number(b['Pembayaran Diterima']) || 0;
    sisa += Number(b['Sisa Pembayaran']) || 0;
    dp += Number(b['DP']) || 0;
  });
  var byCat = {};
  expenses.forEach(function (x) {
    byCat[x['Kategori']] = (byCat[x['Kategori']] || 0) + (Number(x['Jumlah']) || 0);
  });
  var totalExpense = expenses.reduce(function (s, x) { return s + (Number(x['Jumlah']) || 0); }, 0);

  // detail per trip (booking)
  var perTrip = bookings.map(function (b) {
    var tripExp = expenses.filter(function (x) { return String(x['Booking ID']) === String(b['Booking ID']); })
      .reduce(function (s, x) { return s + (Number(x['Jumlah']) || 0); }, 0);
    return {
      bookingId: b['Booking ID'], tanggal: b['Tanggal Trip'], tamu: b['Nama Tamu'], paket: b['Paket'],
      total: b['Total Harga'], diterima: b['Pembayaran Diterima'], sisa: b['Sisa Pembayaran'],
      biayaTrip: tripExp, labaBersih: (Number(b['Pembayaran Diterima']) || 0) - tripExp
    };
  });

  log('admin', 'financial-report', period + (from ? ' ' + body.from : ''));
  return json({
    ok: true, period: period, from: body.from || '', to: body.to || '',
    ringkasan: { totalHarga: totalHarga, dp: dp, diterima: diterima, sisa: sisa, totalBiaya: totalExpense, labaKotor: diterima, labaBersih: diterima - totalExpense },
    perKategori: byCat, perTrip: perTrip, expenses: expenses, bookings: bookings
  });
}

/* ============================================================
 * ADMIN: SETTINGS & KONTEN
 * ============================================================ */
function apiGetSettings() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SETTINGS);
  var data = sh.getDataRange().getValues();
  var o = {};
  for (var i = 1; i < data.length; i++) if (data[i][0]) o[data[i][0]] = data[i][1];
  return json({ ok: true, settings: o });
}

function apiSaveSettings(body) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.SETTINGS);
  var data = sh.getDataRange().getValues();
  Object.keys(body.settings || {}).forEach(function (k) {
    for (var i = 1; i < data.length; i++) {
      if (data[i][0] === k) { sh.getRange(i + 1, 2).setValue(body.settings[k]); return; }
    }
    sh.appendRow([k, body.settings[k], '']);
  });
  log('admin', 'save-settings', Object.keys(body.settings || {}).join(','));
  return json({ ok: true });
}

function apiGetBlogPosts() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Blog');
  var data = sh.getDataRange().getValues();
  var head = data.shift();
  var rows = data.map(function (r, idx) {
    var o = { _row: idx + 2 };
    head.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  });
  return json({ ok: true, posts: rows });
}

function apiSaveBlogPost(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Blog');
  var r = [String(body.postId || 'POST-' + Date.now()), sanitize(body.lang, 5), sanitize(body.title, 150),
           sanitize(body.excerpt, 300), sanitize(body.body, 8000), sanitize(body.coverUrl, 300),
           body.date || new Date(), ['draft', 'published'].indexOf(String(body.status)) >= 0 ? String(body.status) : 'draft',
           new Date(), 'admin'];
  if (body.row) { sh.getRange(Number(body.row), 1, 1, r.length).setValues([r]); }
  else { sh.appendRow(r); }
  log('admin', 'save-blog', r[2]);
  return json({ ok: true });
}

function apiDeleteBlogPost(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Blog');
  if (body.row) { sh.deleteRow(Number(body.row)); log('admin', 'delete-blog', String(body.row)); return json({ ok: true }); }
  return json({ ok: false, error: 'not-found' });
}

/** Terjemahan otomatis draf artikel — admin dapat menyunting sebelum publish */
function apiAutoTranslatePost(body) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName('Blog');
  var data = sh.getDataRange().getValues();
  var head = data[0];
  var source = null, srcRow = 0;
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(body.postId) && String(data[i][1]) === String(body.fromLang || 'id')) {
      source = data[i]; srcRow = i + 1; break;
    }
  }
  if (!source) return json({ ok: false, error: 'source-not-found' });
  var langs = String(body.toLangs || 'en,zh,ms,ru,es,pt,it,de,fr,ar').split(',');
  var made = [];
  langs.forEach(function (tl) {
    tl = tl.trim();
    if (!tl || tl === String(source[1])) return;
    // hapus draf lama utk post+lang ini
    for (var j = 1; j < data.length; j++) {
      if (String(data[j][0]) === String(body.postId) && String(data[j][1]) === tl) { sh.deleteRow(j + 1); break; }
    }
    var t = LanguageApp.translate(String(source[2]), String(source[1]), tl);
    var ex = LanguageApp.translate(String(source[3] || ''), String(source[1]), tl);
    var bd = LanguageApp.translate(String(source[4] || ''), String(source[1]), tl);
    sh.appendRow([source[0], tl, t, ex, bd, source[5], source[6], 'draft', new Date(), 'auto-translate']);
    made.push(tl);
  });
  log('admin', 'auto-translate', body.postId + ' → ' + made.join(','));
  return json({ ok: true, translated: made });
}

/* ============================================================
 * INVOICE PDF
 * ============================================================ */
function apiCreateInvoice(body) {
  var b = findBookingRow(String(body.bookingId || ''));
  if (!b) return json({ ok: false, error: 'not-found' });
  var o = {};
  b.head.forEach(function (h, i) { o[h] = b.data[i]; });

  var paid = Number(o['Pembayaran Diterima']) || 0;
  var total = Number(o['Total Harga']) || 0;
  var dp = Number(o['DP']) || 0;
  var sisa = Number(o['Sisa Pembayaran']) || 0;

  // nomor invoice berurutan
  var invNo = 'INV-' + nextCounter('invoice', 5, true);
  var invDate = new Date();
  var due = new Date(invDate.getTime() + Number(setting('dp_deadline_hours', DP_DEADLINE_HOURS)) * 3600 * 1000);

  var bank = String(setting('payment_bank', ''));
  var qris = String(setting('payment_qris', ''));
  var sigUrl = String(setting('signature_url', ''));
  var logoUrl = String(setting('site_url', '')) + 'assets/img/logo.svg';

  var html = '' +
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:720px;margin:0 auto;color:#0F2233">' +
    '<table style="width:100%;border-bottom:3px solid #0D9488;padding-bottom:14px"><tr>' +
    '<td><img src="' + logoUrl + '" height="46"></td>' +
    '<td style="text-align:right"><h2 style="margin:0;color:#0A2540">INVOICE</h2>' +
    '<div style="color:#5A6B7B">' + invNo + '</div></td></tr></table>' +
    '<table style="width:100%;margin-top:16px;font-size:13px"><tr>' +
    '<td style="vertical-align:top"><b style="color:#0A2540">Diterbitkan oleh</b><br>' +
    escapeHtml(setting('business_name', 'Komodo Season Trip')) + '<br>' +
    escapeHtml(setting('business_address', '')) + '<br>' +
    escapeHtml(setting('business_email', ADMIN_EMAIL)) + '<br>' +
    'WhatsApp: +' + String(setting('wa_number', '6285337591753')) + '</td>' +
    '<td style="vertical-align:top;text-align:right"><b style="color:#0A2540">Ditagihkan kepada</b><br>' +
    escapeHtml(o['Nama Tamu']) + '<br>' + escapeHtml(o['Email']) + '<br>WA: ' + escapeHtml(o['WhatsApp']) +
    '<br><br><b>Tanggal Invoice:</b> ' + fmtDate(invDate) + '<br><b>Jatuh tempo DP:</b> ' + fmtDate(due) +
    '<br><b>Booking ID:</b> ' + escapeHtml(o['Booking ID']) + '</td></tr></table>' +
    '<table style="width:100%;margin-top:20px;border-collapse:collapse;font-size:13px">' +
    '<tr style="background:#0A2540;color:#fff"><td style="padding:8px">Paket</td><td style="padding:8px;text-align:center">Peserta</td><td style="padding:8px;text-align:right">Harga/orang</td><td style="padding:8px;text-align:right">Jumlah</td></tr>' +
    '<tr><td style="padding:8px;border-bottom:1px solid #E3EAF0">' + escapeHtml(o['Paket']) + ' · ' + escapeHtml(String(o['Tanggal Trip'])) + '</td>' +
    '<td style="padding:8px;border-bottom:1px solid #E3EAF0;text-align:center">' + o['Jumlah Peserta'] + '</td>' +
    '<td style="padding:8px;border-bottom:1px solid #E3EAF0;text-align:right">' + fmtIDR(o['Harga per Orang']) + '</td>' +
    '<td style="padding:8px;border-bottom:1px solid #E3EAF0;text-align:right">' + fmtIDR(total) + '</td></tr>' +
    '<tr><td colspan="3" style="padding:6px 8px;text-align:right">Total harga</td><td style="padding:6px 8px;text-align:right"><b>' + fmtIDR(total) + '</b></td></tr>' +
    (dp ? '<tr><td colspan="3" style="padding:6px 8px;text-align:right">DP (' + setting('dp_percent_regular', 30) + '%)</td><td style="padding:6px 8px;text-align:right">' + fmtIDR(dp) + '</td></tr>' : '') +
    '<tr><td colspan="3" style="padding:6px 8px;text-align:right">Pembayaran diterima</td><td style="padding:6px 8px;text-align:right">' + fmtIDR(paid) + '</td></tr>' +
    '<tr><td colspan="3" style="padding:6px 8px;text-align:right;background:#F0FBF9"><b>Sisa pembayaran</b></td><td style="padding:6px 8px;text-align:right;background:#F0FBF9"><b>' + fmtIDR(sisa) + '</b></td></tr>' +
    '</table>' +
    '<table style="width:100%;margin-top:18px;font-size:12.5px"><tr><td style="vertical-align:top;width:55%">' +
    '<b style="color:#0A2540">Metode Pembayaran</b><br>1. Bank Transfer<br><span style="white-space:pre-line">' + escapeHtml(bank) + '</span><br>2. Cash — tunai di kantor/offline<br>3. QRIS' +
    (qris && qris.indexOf('PLACEHOLDER') < 0 ? '<br><img src="' + escapeHtml(qris) + '" height="150">' : '<br><i>[Area QRIS — unggah gambar QRIS asli di Settings untuk menampilkannya]</i>') +
    '</td><td style="vertical-align:top">' +
    '<b style="color:#0A2540">Ketentuan</b><br>• DP dibayar maksimal ' + setting('dp_deadline_hours', 24) + ' jam setelah invoice.<br>• Pembatalan oleh tamu setelah DP: DP tidak dapat dikembalikan.<br>• Perubahan tanggal dimungkinkan selama jadwal kapal tersedia.<br>• Tiket Taman Nasional Komodo & biaya resmi lain tidak termasuk.' +
    '</td></tr></table>' +
    '<table style="width:100%;margin-top:34px;font-size:12.5px"><tr><td style="text-align:center">' +
    (sigUrl ? '<img src="' + escapeHtml(sigUrl) + '" height="55"><br>' : '<div style="height:55px"></div>') +
    'Tanda tangan digital admin<br>Komodo Season Trip</td></tr></table>' +
    '<p style="margin-top:26px;font-size:11px;color:#5A6B7B;border-top:1px solid #E3EAF0;padding-top:10px">Invoice ini sah tanpa meterai. Simpan sebagai bukti pembayaran. Pertanyaan: WhatsApp +' + String(setting('wa_number', '6285337591753')) + '</p>' +
    '</div>';

  var blob = Utilities.newBlob(html, 'text/html', invNo + '.html').getAs('application/pdf');
  var folder;
  try {
    folder = DriveApp.getFolderById(String(setting('invoice_folder', '')));
  } catch (err) {
    var it = DriveApp.getFoldersByName('KST Invoices');
    folder = it.hasNext() ? it.next() : DriveApp.createFolder('KST Invoices');
  }
  var file = folder.createFile(blob.setName(invNo + '-' + String(body.bookingId) + '.pdf'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  // simpan ke baris booking
  var sh = b.sheet;
  sh.getRange(b.row, b.head.indexOf('Invoice Number') + 1).setValue(invNo);
  sh.getRange(b.row, b.head.indexOf('Invoice URL') + 1).setValue(file.getUrl());
  sh.getRange(b.row, b.head.indexOf('Tanggal Invoice') + 1).setValue(invDate);

  log('admin', 'create-invoice', body.bookingId + ' → ' + invNo);
  return json({ ok: true, invoiceNo: invNo, url: file.getUrl(), downloadUrl: 'https://drive.google.com/uc?export=download&id=' + file.getId() });
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function fmtDate(d) { return Utilities.formatDate(new Date(d), 'Asia/Makassar', 'dd MMM yyyy, HH:mm') + ' WITA'; }

/* ============================================================
 * EMAIL — multi bahasa (bahasa mengikuti tamu)
 * ============================================================ */
var EMAIL_T = {
  id: {
    received_subject: 'Pemesanan Anda kami terima — {id}',
    received_body: 'Halo {name},\n\nTerima kasih! Pemesanan Anda dengan kode {id} sudah kami terima dan sedang diperiksa tim kami.\nPaket: {pkg}\nTanggal trip: {date} · {guests} peserta\n\nPenting: pemesanan belum dikonfirmasi. Tidak ada pembayaran sebelum invoice diterbitkan. Konfirmasikan juga lewat WhatsApp agar prosesnya lebih cepat.\n\nSalam,\nKomodo Season Trip Labuan Bajo',
    confirmed_subject: 'Pemesanan dikonfirmasi — {id}',
    confirmed_body: 'Halo {name},\n\nKabar baik! Pemesanan Anda {id} sudah DIKONFIRMASI.\nInvoice terlampir / tautan: {url}\n\nMohon selesaikan DP sebesar {dp} maksimal {deadline} jam setelah invoice. Pengingat otomatis akan kami kirim bila mendekati batas waktu.\n\nDetail penjemputan akan dikonfirmasi ulang lewat WhatsApp.\n\nSalam,\nKomodo Season Trip Labuan Bajo',
    payment_subject: 'Pembayaran tercatat — {id}',
    payment_body: 'Halo {name},\n\nPembayaran Anda untuk {id} telah tercatat.\nJenis: {kind} — {amount}\nTotal diterima: {paid}\nSisa pembayaran: {sisa}\n\nTerima kasih!\nKomodo Season Trip',
    dp_reminder_subject: 'Pengingat DP — {id}',
    dp_reminder_body: 'Halo {name},\n\nIni pengingat bahwa DP untuk pemesanan {id} ({dp}) jatuh tempo dalam waktu dekat (batas: {deadline}).\nBila sudah membayar, abaikan pesan ini.\n\nKomodo Season Trip',
    trip_reminder_subject: 'Trip Anda besok — {id}',
    trip_reminder_body: 'Halo {name},\n\nMengingatkan perjalanan Anda besok!\nPaket: {pkg}\nPenjemputan: {pickup}\n\nMohon siap 15 menit sebelum jadwal. Jawaban pertanyaan terakhir bisa langsung ke WhatsApp kami.\n\nSampai jumpa!\nKomodo Season Trip',
    thankyou_subject: 'Terima kasih — bagaimana perjalanan Anda?',
    thankyou_body: 'Halo {name},\n\nTerima kasih telah berwisata bersama Komodo Season Trip! Kami senang bisa menemani perjalanan Anda ke {pkg}.\n\nBila berkenan, ulasan singkat Anda sangat berarti bagi kami dan calon tamu lainnya. Balas email ini atau kirim ulasan lewat WhatsApp kami.\n\nSampai jumpa di perjalanan berikutnya!\nKomodo Season Trip'
  },
  en: {
    received_subject: 'We received your booking — {id}',
    received_body: 'Hello {name},\n\nThank you! Your booking {id} has been received and is being checked by our team.\nPackage: {pkg}\nTrip date: {date} · {guests} participants\n\nImportant: the booking is not confirmed yet. No payment is due before an invoice is issued. Please also confirm via WhatsApp to speed things up.\n\nBest regards,\nKomodo Season Trip Labuan Bajo',
    confirmed_subject: 'Booking confirmed — {id}',
    confirmed_body: 'Hello {name},\n\nGood news! Your booking {id} is CONFIRMED.\nInvoice attached / link: {url}\n\nPlease settle the deposit of {dp} within {deadline} hours of the invoice. An automatic reminder will follow near the deadline.\n\nPickup details will be reconfirmed via WhatsApp.\n\nBest regards,\nKomodo Season Trip Labuan Bajo',
    payment_subject: 'Payment recorded — {id}',
    payment_body: 'Hello {name},\n\nWe have recorded your payment for {id}.\nType: {kind} — {amount}\nTotal received: {paid}\nRemaining balance: {sisa}\n\nThank you!\nKomodo Season Trip',
    dp_reminder_subject: 'Deposit reminder — {id}',
    dp_reminder_body: 'Hello {name},\n\nThis is a reminder that the deposit for booking {id} ({dp}) is due soon (deadline: {deadline}).\nIf you have already paid, please ignore this message.\n\nKomodo Season Trip',
    trip_reminder_subject: 'Your trip is tomorrow — {id}',
    trip_reminder_body: 'Hello {name},\n\nA reminder that your trip is tomorrow!\nPackage: {pkg}\nPickup: {pickup}\n\nPlease be ready 15 minutes early. For last questions, reach us on WhatsApp.\n\nSee you soon!\nKomodo Season Trip',
    thankyou_subject: 'Thank you — how was your trip?',
    thankyou_body: 'Hello {name},\n\nThank you for travelling with Komodo Season Trip! We loved being part of your journey to {pkg}.\n\nIf you have a moment, a short review means a lot to us and future guests. Simply reply to this email or send it via our WhatsApp.\n\nSee you on the next adventure!\nKomodo Season Trip'
  }
};
function ET(lang) { return EMAIL_T[lang] || EMAIL_T.en; }

function fillTemplate(t, map) {
  return String(t).replace(/\{(\w+)\}/g, function (m, k) { return map[k] !== undefined ? map[k] : m; });
}

function emailAdminNewBooking(b) {
  MailApp.sendEmail(ADMIN_EMAIL, 'Booking baru ' + b.bookingId + ' — ' + b.name,
    'Booking baru masuk dari website:\n\nID: ' + b.bookingId +
    '\nPaket: ' + b.slug + (b.guests ? ' (' + b.guests + ' pax)' : '') +
    '\nTanggal trip: ' + b.date +
    '\nNama: ' + b.name + ' | WA: ' + b.wa + ' | Email: ' + b.email +
    '\nPenjemputan: ' + (b.pickup || '-') +
    '\nTotal: ' + fmtIDR(b.total) + ' | DP: ' + fmtIDR(b.dp) +
    '\nCatatan: ' + (b.notes || '-') +
    '\n\nPeriksa ketersediaan kapal lalu konfirmasi di dashboard admin.');
}

function emailGuestBookingReceived(id, to, lang) {
  var t = ET(lang);
  MailApp.sendEmail(to, t.received_subject.replace('{id}', id), t.received_body.replace(/{id}/g, id));
}

function emailGuestBookingConfirmed(o, invUrl) {
  var t = ET(String(o['Bahasa Tamu'] || 'id'));
  var map = { id: o['Booking ID'], name: o['Nama Tamu'], dp: fmtIDR(o['DP']), url: invUrl, deadline: setting('dp_deadline_hours', 24) };
  MailApp.sendEmail(o['Email'], fillTemplate(t.confirmed_subject, map), fillTemplate(t.confirmed_body, map));
}

function emailGuestPaymentRecorded(o, paid, sisa, kind, amount) {
  var t = ET(String(o['Bahasa Tamu'] || 'id'));
  var map = { id: o['Booking ID'], name: o['Nama Tamu'], kind: kind, amount: fmtIDR(amount), paid: fmtIDR(paid), sisa: fmtIDR(sisa) };
  MailApp.sendEmail(o['Email'], fillTemplate(t.payment_subject, map), fillTemplate(t.payment_body, map));
}

/** kirim email manual dari dashboard (templat bahasa tamu) */
function apiSendEmail(body) {
  var t = ET(String(body.lang || 'id'));
  var map = body.vars || {};
  var subject = fillTemplate(t[body.templateKey] ? t[body.templateKey].subject : String(body.subject || ''), map);
  var text = fillTemplate(t[body.templateKey] ? t[body.templateKey].body : String(body.text || ''), map);
  MailApp.sendEmail(String(body.to || ''), subject, text);
  log('admin', 'send-email', body.templateKey || 'custom' + ' → ' + body.to);
  return json({ ok: true });
}

/* ============================================================
 * TRIGGER OTOMATIS (pengingat DP, pengingat trip, ucapan)
 * ============================================================ */
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runReminders') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('runReminders').timeBased().everyHours(1).create();
}

function runReminders() {
  var now = new Date();
  var rows = sheetRows(SHEETS.BOOKINGS);
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.BOOKINGS);
  var head = sh.getDataRange().getValues()[0];
  var idx = {};
  head.forEach(function (h, i) { idx[h] = i; });
  var remindBefore = Number(setting('dp_remind_before_hours', DP_REMIND_BEFORE_HOURS));
  var deadlineH = Number(setting('dp_deadline_hours', DP_DEADLINE_HOURS));

  rows.forEach(function (o) {
    var row = Number(o._row || 0);
    // cari nomor baris
    for (var i = 2; i <= sh.getLastRow(); i++) {
      if (String(sh.getRange(i, 1).getValue()) === String(o['Booking ID'])) { row = i; break; }
    }
    if (!row) return;
    var statusB = String(o['Status Booking']);
    var statusP = String(o['Status Pembayaran']);
    var t = ET(String(o['Bahasa Tamu'] || 'id'));

    // 1) pengingat DP: 6 jam sebelum batas, belum bayar, invoice sudah terbit
    if (o['Tanggal Invoice'] && statusP === 'Belum Bayar' && !o['Reminder DP Terkirim']) {
      var invTime = new Date(o['Tanggal Invoice']).getTime();
      var dueTime = invTime + deadlineH * 3600 * 1000;
      if (now.getTime() > dueTime - remindBefore * 3600 * 1000 && now.getTime() < dueTime) {
        var map = { id: o['Booking ID'], name: o['Nama Tamu'], dp: fmtIDR(o['DP']), deadline: fmtDate(dueTime) };
        try {
          MailApp.sendEmail(o['Email'], fillTemplate(t.dp_reminder_subject, map), fillTemplate(t.dp_reminder_body, map));
          sh.getRange(row, idx['Reminder DP Terkirim'] + 1).setValue(new Date());
        } catch (err) { log('system', 'dp-reminder-error', err.message); }
      }
    }

    // 2) pengingat 24 jam sebelum trip (status aktif)
    if (['Dikonfirmasi', 'Lunas'].indexOf(statusB) >= 0 && !o['Reminder Trip Terkirim'] && o['Tanggal Trip']) {
      var tripDate = new Date(o['Tanggal Trip']);
      var tripTime = new Date(tripDate.getFullYear(), tripDate.getMonth(), tripDate.getDate() + 1); // hari-H +1 = besok pagi
      var hoursLeft = (tripTime - now) / 3600000;
      if (hoursLeft <= 24 && hoursLeft > 0) {
        var m2 = { id: o['Booking ID'], name: o['Nama Tamu'], pkg: o['Paket'], pickup: o['Lokasi Penjemputan'] };
        try {
          MailApp.sendEmail(o['Email'], fillTemplate(t.trip_reminder_subject, m2), fillTemplate(t.trip_reminder_body, m2));
          sh.getRange(row, idx['Reminder Trip Terkirim'] + 1).setValue(new Date());
        } catch (err) { log('system', 'trip-reminder-error', err.message); }
      }
    }

    // 3) ucapan terima kasih + permintaan ulasan, sehari setelah trip
    if (statusB !== 'Dibatalkan' && !o['UCapan Terkirim'] && o['Tanggal Trip']) {
      var afterTrip = new Date(o['Tanggal Trip']);
      var donePlus = new Date(afterTrip.getFullYear(), afterTrip.getMonth(), afterTrip.getDate() + 2);
      if (now >= donePlus) {
        var m3 = { id: o['Booking ID'], name: o['Nama Tamu'], pkg: o['Paket'] };
        try {
          MailApp.sendEmail(o['Email'], fillTemplate(t.thankyou_subject, m3), fillTemplate(t.thankyou_body, m3));
          sh.getRange(row, idx['UCapan Terkirim'] + 1).setValue(new Date());
          // draf ulasan otomatis (pending) untuk diisi admin
          var rsh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS.REVIEWS);
          rsh.appendRow(['REV-' + nextCounter('review', 4, true), o['Booking ID'], o['Nama Tamu'],
                        o['Bahasa Tamu'] || 'id', '', '', new Date(), o['Paket'], 'Pending', 'Tidak']);
        } catch (err) { log('system', 'thankyou-error', err.message); }
      }
    }
  });
}

/* ============================================================
 * BACKUP & EKSPOR
 * ============================================================ */
/** Backup mingguan: salinan seluruh spreadsheet ke Drive */
function weeklyBackup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var name = 'BACKUP KST ' + Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd');
  DriveApp.getFileById(ss.getId()).makeCopy(name);
  log('system', 'backup', name);
}
function installWeeklyBackup() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'weeklyBackup') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('weeklyBackup').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(3).create();
  return 'Backup mingguan diaktifkan (Senin 03:00).';
}

/** dari dashboard: unduh salinan cadangan penuh */
function apiExportBackup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var file = DriveApp.getFileById(ss.getId()).makeCopy('BACKUP KST ' + Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd HHmm'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  log('admin', 'backup', file.getName());
  return json({ ok: true, url: file.getUrl() });
}

/** Ekspor sheet ke CSV di Drive (Excel dapat dibuka CSV; cadangan penuh = backup) */
function apiExportCsv(body) {
  var name = String(body.sheet || '');
  if (SHEETS[name] !== name && name !== 'Blog' && Object.keys(SHEETS).indexOf(name) < 0) {
    return json({ ok: false, error: 'unknown-sheet' });
  }
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) return json({ ok: false, error: 'not-found' });
  var rows = sh.getDataRange().getValues();
  var csv = rows.map(function (r) {
    return r.map(function (c) {
      c = c instanceof Date ? Utilities.formatDate(c, 'Asia/Makassar', 'yyyy-MM-dd HH:mm') : String(c == null ? '' : c);
      return '"' + c.replace(/"/g, '""') + '"';
    }).join(',');
  }).join('\n');
  var folder;
  try { folder = DriveApp.getFolderById(String(setting('invoice_folder', ''))); }
  catch (err) {
    var it = DriveApp.getFoldersByName('KST Exports');
    folder = it.hasNext() ? it.next() : DriveApp.createFolder('KST Exports');
  }
  var file = folder.createFile(Utilities.newBlob('\ufeff' + csv, 'text/csv', name + ' ' + Utilities.formatDate(new Date(), 'Asia/Makassar', 'yyyy-MM-dd') + '.csv'));
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  log('admin', 'export-csv', name);
  return json({ ok: true, url: file.getUrl(), downloadUrl: 'https://drive.google.com/uc?export=download&id=' + file.getId() });
}
