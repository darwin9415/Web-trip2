/* ============================================================
 * VIEWS — semua menu dashboard
 * ============================================================ */
var VIEWS = {
  dashboard: function () {
    api('getDashboard').then(function (d) {
      var s = d.stats;
      $('#content').innerHTML =
        '<div class="grid4">' +
        '<div class="stat warn"><b>' + s.menunggu + '</b><span>Menunggu Konfirmasi</span></div>' +
        '<div class="stat"><b>' + s.dikonfirmasi + '</b><span>Dikonfirmasi</span></div>' +
        '<div class="stat"><b>' + s.lunas + '</b><span>Lunas</span></div>' +
        '<div class="stat"><b>' + s.tripHariIni + '</b><span>Trip Hari Ini</span></div>' +
        '<div class="stat hl"><b>' + fmtIDR(s.revenueDiterima) + '</b><span>Uang Diterima</span></div>' +
        '<div class="stat"><b>' + fmtIDR(s.piutangSisa) + '</b><span>Sisa Belum Dibayar</span></div>' +
        '<div class="stat"><b>' + fmtIDR(s.totalBiaya) + '</b><span>Biaya Operasional</span></div>' +
        '<div class="stat hl"><b>' + fmtIDR(s.labaBersih) + '</b><span>Laba Bersih</span></div>' +
        '</div>' +
        '<div class="card" style="margin-top:16px"><b>Ringkasan lainnya</b>' +
        '<div class="help" style="margin-top:8px">Total booking: ' + s.totalBooking + ' · Selesai: ' + s.selesai +
        ' · Dibatalkan: ' + s.dibatalkan + ' · Pelanggan: ' + s.pelanggan + ' · Inquiry baru: ' + s.inquiryBaru + '</div>' +
        '<div class="help" style="margin-top:10px;color:#B42318">Catatan: uang tamu (diterima) dicatat terpisah dari biaya operasional. Laba bersih = diterima − biaya.</div></div>';
    }).catch(function (e) { $('#content').innerHTML = '<div class="msg err">' + esc(e.message) + '</div>'; });
  },

  /* ---------------- BOOKING ---------------- */
  bookings: function () {
    var html =
      '<div class="card"><div class="filt">' +
      '<div class="field"><label>Nama tamu / ID</label><input id="f-name" placeholder="cth: Budi / KST-20261212-001"></div>' +
      '<div class="field"><label>Tanggal trip</label><input id="f-date" type="date"></div>' +
      '<div class="field"><label>Status</label><select id="f-status"><option value="">Semua</option>' +
      ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Lunas', 'Selesai', 'Dibatalkan'].map(function (s) { return '<option>' + s + '</option>'; }).join('') +
      '</select></div>' +
      '<button class="btn btn-teal btn-sm" id="f-go">Cari</button></div></div>' +
      '<div class="card"><div class="tbl-wrap"><table><thead><tr>' +
      '<th>Booking ID</th><th>Trip</th><th>Tamu</th><th>Paket</th><th>Pax</th><th>Total</th><th>Status</th><th></th>' +
      '</tr></thead><tbody id="bk-body"><tr><td colspan="8" class="loading">Memuat…</td></tr></tbody></table></div></div>';
    $('#content').innerHTML = html;
    var load = function () {
      $('#bk-body').innerHTML = '<tr><td colspan="8" class="loading">Memuat…</td></tr>';
      api('getBookings', { searchName: $('#f-name').value.trim(), searchDate: $('#f-date').value, status: $('#f-status').value })
        .then(function (d) {
          if (!d.bookings.length) { $('#bk-body').innerHTML = '<tr><td colspan="8" class="empty">Tidak ada booking.</td></tr>'; return; }
          $('#bk-body').innerHTML = d.bookings.map(function (b) {
            return '<tr><td><b>' + esc(b['Booking ID']) + '</b><br><small style="color:var(--muted)">' + fmtDate(b['Tanggal Pesan']) + '</small></td>' +
              '<td>' + fmtDate(b['Tanggal Trip']) + '</td>' +
              '<td>' + esc(b['Nama Tamu']) + '<br><small>' + esc(b['WhatsApp']) + '</small></td>' +
              '<td>' + esc(String(b['Paket']).split(' · ')[0]) + '</td><td>' + b['Jumlah Peserta'] + '</td>' +
              '<td class="money">' + fmtIDR(b['Total Harga']) + '<br><small>' + badge(b['Status Pembayaran']) + '</small></td>' +
              '<td>' + badge(b['Status Booking']) + '</td>' +
              '<td><div class="row-actions"><button class="btn btn-teal btn-sm" data-bid="' + esc(b['Booking ID']) + '">Detail</button></div></td></tr>';
          }).join('');
          $$('#bk-body button[data-bid]').forEach(function (btn) {
            btn.addEventListener('click', function () { bookingDetail(btn.getAttribute('data-bid')); });
          });
        }).catch(function (e) { $('#bk-body').innerHTML = '<tr><td colspan="8" class="empty">' + esc(e.message) + '</td></tr>'; });
    };
    $('#f-go').addEventListener('click', load);
    load();
  },

  /* ---------------- PELANGGAN ---------------- */
  customers: function () {
    $('#content').innerHTML =
      '<div class="card"><div class="filt"><div class="field"><label>Cari pelanggan</label>' +
      '<input id="c-q" placeholder="nama / email / WA / ID"></div><button class="btn btn-teal btn-sm" id="c-go">Cari</button></div></div>' +
      '<div class="card"><div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Nama</th><th>Kontak</th><th>Total Transaksi</th><th>Booking</th><th>Diskon</th><th></th></tr></thead>' +
      '<tbody id="c-body"><tr><td colspan="7" class="loading">Memuat…</td></tr></tbody></table></div></div>';
    var load = function () {
      api('getCustomers', { search: $('#c-q').value.trim() }).then(function (d) {
        if (!d.customers.length) { $('#c-body').innerHTML = '<tr><td colspan="7" class="empty">Belum ada pelanggan.</td></tr>'; return; }
        $('#c-body').innerHTML = d.customers.map(function (c) {
          return '<tr><td><b>' + esc(c['Customer ID']) + '</b></td><td>' + esc(c['Nama']) + '</td>' +
            '<td>' + esc(c['Email']) + '<br><small>' + esc(c['WhatsApp']) + '</small></td>' +
            '<td class="money">' + fmtIDR(c['Total Transaksi']) + '</td><td>' + c['Jumlah Booking'] + '</td>' +
            '<td>' + (c['Diskon (%)'] || 0) + '%</td>' +
            '<td><button class="btn btn-outline btn-sm" data-cid="' + esc(c['Customer ID']) + '" data-note="' + escAttr(c['Catatan Admin'] || '') + '" data-disc="' + (c['Diskon (%)'] || 0) + '" data-hist="' + escAttr(c['Riwayat'] || '') + '">Kelola</button></td></tr>';
        }).join('');
        $$('#c-body button').forEach(function (b) {
          b.addEventListener('click', function () {
            var w = openModal('Pelanggan ' + b.getAttribute('data-cid'),
              '<dl class="kv"><dt>Catatan admin</dt><dd>' + esc(b.getAttribute('data-note') || '—') + '</dd>' +
              '<dt>Riwayat</dt><dd><div style="white-space:pre-line;font-size:.85rem">' + esc(b.getAttribute('data-hist') || '—') + '</div></dd></dl>' +
              '<div class="field" style="margin-top:14px"><label>Catatan admin baru</label><textarea id="c-note">' + esc(b.getAttribute('data-note') || '') + '</textarea></div>' +
              '<div class="field"><label>Diskon pelanggan lama (%) — dipakai manual saat hitung penawaran</label><input id="c-disc" type="number" min="0" max="50" value="' + (b.getAttribute('data-disc') || 0) + '"></div>' +
              '<button class="btn btn-teal" id="c-save">Simpan</button>');
            w.querySelector('#c-save').addEventListener('click', function () {
              api('updateCustomer', { customerId: b.getAttribute('data-cid'), note: w.querySelector('#c-note').value, discount: w.querySelector('#c-disc').value })
                .then(function (r) { if (r.ok) { w.remove(); load(); } else alert(r.error); });
            });
          });
        });
      }).catch(function (e) { $('#c-body').innerHTML = '<tr><td colspan="7" class="empty">' + esc(e.message) + '</td></tr>'; });
    };
    $('#c-go').addEventListener('click', load);
    load();
  },

  /* ---------------- KAPAL & TRIP ---------------- */
  boats: function () {
    $('#content').innerHTML =
      '<div class="card"><b>Catatan kapal per perjalanan</b><p class="help">Detail kapal dicatat per trip (tanggal + booking), bukan daftar kapal permanen. ' +
      'Pastikan ketersediaan sudah diperiksa sebelum mengonfirmasi booking.</p>' +
      '<div class="filt" style="margin-top:12px"><div class="field"><label>Tanggal trip</label><input id="bt-date" type="date"></div>' +
      '<div class="field"><label>Booking ID</label><input id="bt-bid" placeholder="KST-..."></div>' +
      '<button class="btn btn-teal btn-sm" id="bt-go">Tampilkan</button></div></div>' +
      '<div class="card"><div class="tbl-wrap"><table><thead><tr><th>Tanggal</th><th>Booking</th><th>Kapal</th><th>Kapten</th><th>Kontak Pemilik</th><th>Biaya</th><th></th></tr></thead>' +
      '<tbody id="bt-body"><tr><td colspan="7" class="loading">Memuat…</td></tr></tbody></table></div></div>' +
      '<div style="margin-top:12px"><button class="btn btn-teal" id="bt-new">+ Tambah Kapal untuk Trip</button></div>';
    var load = function () {
      api('getBoats', { tripDate: $('#bt-date').value }).then(function (d) {
        if (!d.boats.length) { $('#bt-body').innerHTML = '<tr><td colspan="7" class="empty">Belum ada catatan kapal.</td></tr>'; return; }
        $('#bt-body').innerHTML = d.boats.map(function (x, i) {
          return '<tr><td>' + fmtDate(x['Trip Date']) + '</td><td>' + esc(x['Booking ID']) + '</td>' +
            '<td>' + esc(x['Nama Kapal']) + ' (' + esc(x['Jenis Kapal'] || '-') + ')</td>' +
            '<td>' + esc(x['Nama Kapten'] || '-') + '</td><td>' + esc(x['Kontak Pemilik'] || '-') + '</td>' +
            '<td class="money">' + fmtIDR(x['Biaya Boat']) + '</td>' +
            '<td><button class="btn btn-outline btn-sm" data-i="' + i + '">Edit</button></td></tr>';
        }).join('');
        $$('#bt-body button').forEach(function (b) {
          b.addEventListener('click', function () { boatForm(d.boats[Number(b.getAttribute('data-i'))]); });
        });
      }).catch(function (e) { $('#bt-body').innerHTML = '<tr><td colspan="7" class="empty">' + esc(e.message) + '</td></tr>'; });
    };
    $('#bt-go').addEventListener('click', load);
    $('#bt-new').addEventListener('click', function () { boatForm(null); });
    load();
  },

  /* ---------------- KEUANGAN ---------------- */
  finance: function () {
    $('#content').innerHTML =
      '<div class="card"><b>Laporan keuangan</b>' +
      '<div class="filt" style="margin-top:12px">' +
      '<div class="field"><label>Periode</label><select id="fin-per"><option value="daily">Harian</option><option value="weekly" selected>Mingguan</option><option value="monthly">Bulanan</option><option value="yearly">Tahunan</option><option value="trip">Per Trip</option></select></div>' +
      '<div class="field"><label>Dari tanggal</label><input id="fin-from" type="date"></div>' +
      '<div class="field"><label>Sampai tanggal</label><input id="fin-to" type="date"></div>' +
      '<button class="btn btn-teal btn-sm" id="fin-go">Tampilkan</button></div>' +
      '<div class="row-actions" style="margin-top:8px">' +
      '<button class="btn btn-outline btn-sm" id="fin-csv">Ekspor CSV (Excel)</button>' +
      '<button class="btn btn-outline btn-sm" id="fin-backup">Backup Semua Data</button></div></div>' +
      '<div id="fin-out"><div class="loading">Memuat…</div></div>';
    var load = function () {
      $('#fin-out').innerHTML = '<div class="loading">Memuat…</div>';
      api('getFinancialReport', { period: $('#fin-per').value, from: $('#fin-from').value, to: $('#fin-to').value }).then(function (d) {
        var r = d.ringkasan;
        var cats = Object.keys(d.perKategori).map(function (k) {
          return '<tr><td>' + esc(k) + '</td><td class="money">' + fmtIDR(d.perKategori[k]) + '</td></tr>';
        }).join('');
        var trips = d.perTrip.map(function (t) {
          return '<tr><td>' + esc(t.bookingId) + '</td><td>' + fmtDate(t.tanggal) + '</td><td>' + esc(t.tamu) + '</td>' +
            '<td class="money">' + fmtIDR(t.total) + '</td><td class="money">' + fmtIDR(t.diterima) + '</td>' +
            '<td class="money">' + fmtIDR(t.biayaTrip) + '</td><td class="money">' + fmtIDR(t.labaBersih) + '</td></tr>';
        }).join('');
        $('#fin-out').innerHTML =
          '<div class="grid4">' +
          '<div class="stat"><b>' + fmtIDR(r.totalHarga) + '</b><span>Total harga trip</span></div>' +
          '<div class="stat"><b>' + fmtIDR(r.dp) + '</b><span>DP tercatat</span></div>' +
          '<div class="stat hl"><b>' + fmtIDR(r.diterima) + '</b><span>Uang diterima</span></div>' +
          '<div class="stat"><b>' + fmtIDR(r.sisa) + '</b><span>Sisa tagihan</span></div>' +
          '<div class="stat"><b>' + fmtIDR(r.totalBiaya) + '</b><span>Biaya operasional</span></div>' +
          '<div class="stat"><b>' + fmtIDR(r.labaKotor) + '</b><span>Laba kotor</span></div>' +
          '<div class="stat hl"><b>' + fmtIDR(r.labaBersih) + '</b><span>Laba bersih</span></div>' +
          '</div>' +
          '<h2 class="sec">Biaya per kategori</h2><div class="card"><div class="tbl-wrap"><table><thead><tr><th>Kategori</th><th>Jumlah</th></tr></thead><tbody>' +
          (cats || '<tr><td colspan="2" class="empty">Belum ada biaya.</td></tr>') + '</tbody></table></div></div>' +
          '<h2 class="sec">Laba per trip</h2><div class="card"><div class="tbl-wrap"><table><thead><tr><th>Booking</th><th>Trip</th><th>Tamu</th><th>Total</th><th>Diterima</th><th>Biaya</th><th>Laba bersih</th></tr></thead><tbody>' +
          (trips || '<tr><td colspan="7" class="empty">Belum ada data.</td></tr>') + '</tbody></table></div></div>';
      }).catch(function (e) { $('#fin-out').innerHTML = '<div class="msg err">' + esc(e.message) + '</div>'; });
    };
    $('#fin-go').addEventListener('click', load);
    $('#fin-csv').addEventListener('click', function () {
      api('exportCsv', { sheet: 'Bookings' }).then(function (d) { if (d.ok) window.open(d.downloadUrl, '_blank'); });
    });
    $('#fin-backup').addEventListener('click', function () {
      api('exportBackup').then(function (d) { if (d.ok) window.open(d.url, '_blank'); });
    });
    load();
  },

  /* ---------------- BIAYA ---------------- */
  expenses: function () {
    $('#content').innerHTML =
      '<div class="card"><b>Biaya operasional</b><div class="help">Kategori: Boat, Fuel, Meals, Tickets, Commissions, Others.</div></div>' +
      '<div class="card"><div class="grid2">' +
      '<div class="field"><label>Booking ID (opsional)</label><input id="ex-bid" placeholder="KST-..."></div>' +
      '<div class="field"><label>Kategori</label><select id="ex-cat">' + ['Boat', 'Fuel', 'Meals', 'Tickets', 'Commissions', 'Others'].map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Deskripsi</label><input id="ex-desc" placeholder="Solar trip 12 Des, sewa kapal, dll."></div>' +
      '<div class="field"><label>Jumlah (Rp)</label><input id="ex-amt" type="number" min="0"></div>' +
      '</div><button class="btn btn-teal" id="ex-add">+ Catat Biaya</button></div>' +
      '<div class="card"><div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Tanggal</th><th>Booking</th><th>Kategori</th><th>Deskripsi</th><th>Jumlah</th><th></th></tr></thead>' +
      '<tbody id="ex-body"><tr><td colspan="7" class="loading">Memuat…</td></tr></tbody></table></div></div>';
    var load = function () {
      api('getExpenses', {}).then(function (d) {
        if (!d.expenses.length) { $('#ex-body').innerHTML = '<tr><td colspan="7" class="empty">Belum ada biaya.</td></tr>'; return; }
        $('#ex-body').innerHTML = d.expenses.map(function (x) {
          return '<tr><td>' + esc(x['ID']) + '</td><td>' + fmtDate(x['Tanggal']) + '</td><td>' + esc(x['Booking ID'] || '-') + '</td>' +
            '<td>' + esc(x['Kategori']) + '</td><td>' + esc(x['Deskripsi']) + '</td>' +
            '<td class="money">' + fmtIDR(x['Jumlah']) + '</td>' +
            '<td><button class="btn btn-danger btn-sm" data-id="' + esc(x['ID']) + '">Hapus</button></td></tr>';
        }).join('');
        $$('#ex-body button').forEach(function (b) {
          b.addEventListener('click', function () {
            if (!confirm('Hapus biaya ' + b.getAttribute('data-id') + '?')) return;
            api('deleteExpense', { id: b.getAttribute('data-id') }).then(load);
          });
        });
      }).catch(function (e) { $('#ex-body').innerHTML = '<tr><td colspan="7" class="empty">' + esc(e.message) + '</td></tr>'; });
    };
    $('#ex-add').addEventListener('click', function () {
      var amt = Number($('#ex-amt').value);
      if (!amt || amt <= 0) { alert('Isi jumlah biaya.'); return; }
      api('saveExpense', { bookingId: $('#ex-bid').value.trim(), category: $('#ex-cat').value, description: $('#ex-desc').value, amount: amt })
        .then(function () { $('#ex-bid').value = ''; $('#ex-desc').value = ''; $('#ex-amt').value = ''; load(); });
    });
    load();
  },

  /* ---------------- ULASAN ---------------- */
  reviews: function () {
    $('#content').innerHTML =
      '<div class="card"><b>Ulasan pelanggan</b><p class="help">Ulasan hanya muncul di website setelah Anda set Status = Tampil. ' +
      'Ulasan harus asli — berasal dari tamu yang benar-benar berwisata. Jangan membuat ulasan palsu.</p></div>' +
      '<div class="card"><button class="btn btn-teal" id="rv-new">+ Tambah Ulasan (dari tamu asli)</button></div>' +
      '<div class="card"><div class="tbl-wrap"><table><thead><tr><th>Nama</th><th>Rating</th><th>Ulasan</th><th>Trip</th><th>Tanggal</th><th>Status</th><th></th></tr></thead>' +
      '<tbody id="rv-body"><tr><td colspan="7" class="loading">Memuat…</td></tr></tbody></table></div></div>';
    var load = function () {
      api('getReviews').then(function (d) {
        if (!d.reviews.length) { $('#rv-body').innerHTML = '<tr><td colspan="7" class="empty">Belum ada ulasan.</td></tr>'; return; }
        $('#rv-body').innerHTML = d.reviews.map(function (r, i) {
          var stars = '★★★★★'.slice(0, Number(r['Rating']) || 5);
          return '<tr><td>' + esc(r['Nama']) + '</td><td style="color:var(--orange)">' + stars + '</td>' +
            '<td style="max-width:280px">' + esc(r['Ulasan']) + '</td><td>' + esc(r['Trip/Paket']) + '</td><td>' + fmtDate(r['Tanggal Ulasan']) + '</td>' +
            '<td>' + badge(r['Status (Pending/Tampil)'] === 'Tampil' ? 'Dikonfirmasi' : 'Menunggu Konfirmasi') + '</td>' +
            '<td><button class="btn btn-outline btn-sm" data-i="' + i + '">Edit</button></td></tr>';
        }).join('');
        $$('#rv-body button').forEach(function (b) {
          b.addEventListener('click', function () { reviewForm(d.reviews[Number(b.getAttribute('data-i'))]); });
        });
      }).catch(function (e) { $('#rv-body').innerHTML = '<tr><td colspan="7" class="empty">' + esc(e.message) + '</td></tr>'; });
    };
    $('#rv-new').addEventListener('click', function () { reviewForm(null); });
    load();
  },

  /* ---------------- INQUIRY ---------------- */
  inquiries: function () {
    $('#content').innerHTML = '<div class="card"><div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Tanggal</th><th>Dari</th><th>Subjek</th><th>Pesan</th><th>Status</th><th></th></tr></thead>' +
      '<tbody id="iq-body"><tr><td colspan="7" class="loading">Memuat…</td></tr></tbody></table></div></div>';
    api('getInquiries').then(function (d) {
      if (!d.inquiries.length) { $('#iq-body').innerHTML = '<tr><td colspan="7" class="empty">Belum ada inquiry.</td></tr>'; return; }
      $('#iq-body').innerHTML = d.inquiries.map(function (x) {
        return '<tr><td>' + esc(x['ID']) + '</td><td>' + fmtDate(x['Tanggal']) + '</td>' +
          '<td>' + esc(x['Nama']) + '<br><small>' + esc(x['Email']) + ' ' + esc(x['WhatsApp'] || '') + '</small></td>' +
          '<td>' + esc(x['Subjek']) + '</td><td style="max-width:260px">' + esc(x['Pesan']) + '</td>' +
          '<td>' + badge(x['Status'] === 'Baru' ? 'Menunggu Konfirmasi' : 'Selesai') + '</td>' +
          '<td><div class="row-actions"><a class="btn btn-teal btn-sm" target="_blank" href="https://wa.me/' + esc(String(x['WhatsApp'] || '').replace(/\D/g, '')) + '">WA</a>' +
          '<a class="btn btn-outline btn-sm" href="mailto:' + esc(x['Email']) + '">Email</a></div></td></tr>';
      }).join('');
    }).catch(function (e) { $('#iq-body').innerHTML = '<tr><td colspan="7" class="empty">' + esc(e.message) + '</td></tr>'; });
  },

  /* ---------------- BLOG ---------------- */
  blog: function () {
    $('#content').innerHTML =
      '<div class="card"><b>Artikel blog</b><p class="help">Artikel berstatus "published" dimuat di halaman Blog website. ' +
      'Gunakan Auto-Translate untuk membuat draf terjemahan, lalu sunting dan terbitkan.</p></div>' +
      '<div class="card"><button class="btn btn-teal" id="bl-new">+ Tulis Artikel</button></div>' +
      '<div class="card"><div class="tbl-wrap"><table><thead><tr><th>Post ID</th><th>Bahasa</th><th>Judul</th><th>Tanggal</th><th>Status</th><th></th></tr></thead>' +
      '<tbody id="bl-body"><tr><td colspan="6" class="loading">Memuat…</td></tr></tbody></table></div></div>';
    var load = function () {
      api('getBlogPosts').then(function (d) {
        if (!d.posts.length) { $('#bl-body').innerHTML = '<tr><td colspan="6" class="empty">Belum ada artikel.</td></tr>'; return; }
        $('#bl-body').innerHTML = d.posts.map(function (p, i) {
          return '<tr><td>' + esc(p['Post ID']) + '</td><td>' + esc(p['Lang']) + '</td><td>' + esc(p['Judul']) + '</td>' +
            '<td>' + fmtDate(p['Tanggal']) + '</td><td>' + badge(p['Status (draft/published)'] === 'published' ? 'Selesai' : 'Menunggu Konfirmasi') + '</td>' +
            '<td><button class="btn btn-outline btn-sm" data-i="' + i + '">Edit</button></td></tr>';
        }).join('');
        $$('#bl-body button').forEach(function (b) {
          b.addEventListener('click', function () { blogForm(d.posts[Number(b.getAttribute('data-i'))], load); });
        });
      }).catch(function (e) { $('#bl-body').innerHTML = '<tr><td colspan="6" class="empty">' + esc(e.message) + '</td></tr>'; });
    };
    $('#bl-new').addEventListener('click', function () { blogForm(null, load); });
    load();
  },

  /* ---------------- SETTINGS ---------------- */
  settings: function () {
    $('#content').innerHTML = '<div class="loading">Memuat…</div>';
    api('getSettings').then(function (d) {
      var editable = ['payment_bank', 'payment_qris', 'signature_url', 'wa_number', 'business_address', 'dp_percent_regular', 'dp_deadline_hours', 'dp_remind_before_hours', 'currency_rates', 'currency_rates_date'];
      var fields = editable.map(function (k) {
        return '<div class="field"><label>' + k + '</label>' + (k === 'payment_bank' || k === 'business_address'
          ? '<textarea id="st-' + k + '">' + esc(d.settings[k] || '') + '</textarea>'
          : '<input id="st-' + k + '" value="' + esc(d.settings[k] || '') + '">') + '</div>';
      }).join('');
      $('#content').innerHTML =
        '<div class="card"><b>Pengaturan</b><p class="help">Nilai di sini dipakai untuk invoice, email, dan website. ' +
        'Khusus payment_bank: tulis nama bank, nomor rekening, dan nama pemilik — hanya muncul di invoice, bukan halaman publik.</p>' +
        '<div class="grid2" style="margin-top:12px">' + fields + '</div>' +
        '<button class="btn btn-teal" id="st-save">Simpan Pengaturan</button></div>' +
        '<div class="card"><b>Backup &amp; ekspor</b><div class="row-actions" style="margin-top:10px">' +
        '<button class="btn btn-outline btn-sm" id="st-backup">Backup Semua Data</button>' +
        '<button class="btn btn-outline btn-sm" id="st-csv-b">Ekspor Bookings CSV</button>' +
        '<button class="btn btn-outline btn-sm" id="st-csv-p">Ekspor Payments CSV</button>' +
        '<button class="btn btn-outline btn-sm" id="st-csv-e">Ekspor Expenses CSV</button>' +
        '<button class="btn btn-outline btn-sm" id="st-log">Lihat Log Aktivitas</button></div>' +
        '<p class="help">Aktifkan backup mingguan otomatis: buka Apps Script → jalankan fungsi installWeeklyBackup() satu kali.</p></div>';
      $('#st-save').addEventListener('click', function () {
        var values = {};
        editable.forEach(function (k) { values[k] = $('#st-' + k).value; });
        api('saveSettings', { settings: values }).then(function (r) { alert(r.ok ? 'Tersimpan.' : r.error); });
      });
      $('#st-backup').addEventListener('click', function () { api('exportBackup').then(function (r) { if (r.ok) window.open(r.url, '_blank'); }); });
      $('#st-csv-b').addEventListener('click', function () { api('exportCsv', { sheet: 'Bookings' }).then(function (r) { if (r.ok) window.open(r.downloadUrl, '_blank'); }); });
      $('#st-csv-p').addEventListener('click', function () { api('exportCsv', { sheet: 'Payments' }).then(function (r) { if (r.ok) window.open(r.downloadUrl, '_blank'); }); });
      $('#st-csv-e').addEventListener('click', function () { api('exportCsv', { sheet: 'Expenses' }).then(function (r) { if (r.ok) window.open(r.downloadUrl, '_blank'); }); });
      $('#st-log').addEventListener('click', function () {
        api('exportCsv', { sheet: 'Activity Logs' }).then(function (r) { if (r.ok) window.open(r.url, '_blank'); });
      });
    }).catch(function (e) { $('#content').innerHTML = '<div class="msg err">' + esc(e.message) + '</div>'; });
  },

  /* ---------------- GANTI PASSWORD ---------------- */
  password: function () {
    $('#content').innerHTML =
      '<div class="card" style="max-width:460px"><b>Ganti password admin</b>' +
      '<div class="field" style="margin-top:12px"><label>Password lama</label><input id="pw-old" type="password"></div>' +
      '<div class="field"><label>Password baru (min. 8 karakter)</label><input id="pw-new" type="password"></div>' +
      '<button class="btn btn-teal" id="pw-go">Simpan</button><div id="pw-msg" style="margin-top:10px"></div></div>';
    $('#pw-go').addEventListener('click', function () {
      api('changePassword', { oldPassword: $('#pw-old').value, newPassword: $('#pw-new').value }).then(function (r) {
        $('#pw-msg').innerHTML = r.ok ? '<div class="msg ok">Password diganti.</div>' : '<div class="msg err">' + esc(r.error) + '</div>';
      });
    });
  }
};

/* ============================================================
 * FORM DETAIL (modal)
 * ============================================================ */
function bookingDetail(bid) {
  var w = openModal('Booking ' + bid, '<div class="loading">Memuat…</div>');
  api('getBooking', { bookingId: bid }).then(function (d) {
    var b = d.booking;
    var money = function (k) { return fmtIDR(b[k]); };
    var bodyHtml =
      '<dl class="kv">' +
      '<dt>Tamu</dt><dd>' + esc(b['Nama Tamu']) + ' · ' + esc(b['WhatsApp']) + '<br>' + esc(b['Email']) + '</dd>' +
      '<dt>Paket</dt><dd>' + esc(b['Paket']) + '</dd>' +
      '<dt>Tanggal trip</dt><dd>' + fmtDate(b['Tanggal Trip']) + ' · ' + b['Jumlah Peserta'] + ' peserta · ' + esc(b['Bahasa Tamu']) + '</dd>' +
      '<dt>Penjemputan</dt><dd>' + esc(b['Lokasi Penjemputan']) + '</dd>' +
      '<dt>Catatan tamu</dt><dd>' + esc(b['Catatan'] || '—') + '</dd>' +
      '<dt>Total / DP / Diterima / Sisa</dt><dd>' + money('Total Harga') + ' / ' + money('DP') + ' / ' + money('Pembayaran Diterima') + ' / ' + money('Sisa Pembayaran') + '</dd>' +
      '<dt>Invoice</dt><dd id="bd-inv">' + (b['Invoice URL'] ? '<a href="' + esc(b['Invoice URL']) + '" target="_blank">' + esc(b['Invoice Number']) + '</a>' : '—') + '</dd>' +
      '<dt>Status</dt><dd id="bd-status">' + badge(b['Status Booking']) + ' ' + badge(b['Status Pembayaran']) + '</dd>' +
      '</dl>' +
      '<h2 class="sec">Pembayaran tercatat</h2>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Tanggal</th><th>Jenis</th><th>Jumlah</th><th>Metode</th></tr></thead><tbody>' +
      (d.payments.map(function (p) {
        return '<tr><td>' + fmtDate(p['Tanggal']) + '</td><td>' + esc(p['Jenis (DP/Pelunasan/Lainnya)']) + '</td><td class="money">' + fmtIDR(p['Jumlah']) + '</td><td>' + esc(p['Metode']) + '</td></tr>';
      }).join('') || '<tr><td colspan="4" class="empty">Belum ada.</td></tr>') + '</tbody></table></div>' +
      '<h2 class="sec">Aksi</h2><div class="row-actions">' +
      '<button class="btn btn-teal btn-sm" id="ac-pay">Catat Pembayaran</button>' +
      '<button class="btn btn-outline btn-sm" id="ac-confirm">Konfirmasi + Kirim Invoice</button>' +
      '<button class="btn btn-outline btn-sm" id="ac-inv">Buat Ulang Invoice</button>' +
      '<button class="btn btn-outline btn-sm" id="ac-edit">Ubah Status / Data</button>' +
      '<button class="btn btn-outline btn-sm" id="ac-boat">Catat Kapal</button>' +
      '<a class="btn btn-outline btn-sm" target="_blank" href="https://wa.me/' + esc(String(b['WhatsApp']).replace(/\D/g, '')) + '">Chat WA</a>' +
      '</div><div id="ac-out" style="margin-top:12px"></div>';
    w.querySelector('.modal-box').innerHTML = '<div class="modal-head"><h2>Booking ' + esc(bid) + '</h2><button class="x" aria-label="Tutup">✕</button></div>' + bodyHtml;
    w.querySelector('.x').addEventListener('click', function () { w.remove(); });

    w.querySelector('#ac-pay').addEventListener('click', function () {
      var fw = openModal('Catat pembayaran ' + bid,
        '<div class="grid2">' +
        '<div class="field"><label>Jenis</label><select id="py-kind"><option>DP</option><option>Pelunasan</option><option>Lainnya</option></select></div>' +
        '<div class="field"><label>Metode</label><select id="py-met"><option>Bank Transfer</option><option>Cash</option><option>QRIS</option></select></div>' +
        '<div class="field"><label>Jumlah (Rp)</label><input id="py-amt" type="number" min="0" value="' + (b['Sisa Pembayaran'] || 0) + '"></div>' +
        '<div class="field"><label>Catatan</label><input id="py-note"></div></div>' +
        '<button class="btn btn-teal" id="py-go">Simpan Pembayaran</button>');
      fw.querySelector('#py-go').addEventListener('click', function () {
        api('recordPayment', { bookingId: bid, kind: fw.querySelector('#py-kind').value, method: fw.querySelector('#py-met').value, amount: Number(fw.querySelector('#py-amt').value), note: fw.querySelector('#py-note').value })
          .then(function (r) {
            if (r.ok) { fw.remove(); w.remove(); bookingDetail(bid); }
            else alert(r.error);
          });
      });
    });

    w.querySelector('#ac-confirm').addEventListener('click', function () {
      if (!confirm('Konfirmasi booking ' + bid + '? Invoice PDF akan dibuat dan email konfirmasi dikirim ke tamu.')) return;
      var out = w.querySelector('#ac-out');
      out.innerHTML = '<div class="msg">Memproses invoice &amp; email…</div>';
      api('confirmBooking', { bookingId: bid }).then(function (r) {
        out.innerHTML = r.ok
          ? '<div class="msg ok">Dikonfirmasi. Invoice: <a href="' + esc(r.invoiceUrl) + '" target="_blank">buka</a>. Email konfirmasi terkirim.</div>'
          : '<div class="msg err">' + esc(r.error) + '</div>';
        setTimeout(function () { w.remove(); bookingDetail(bid); }, 2500);
      });
    });

    w.querySelector('#ac-inv').addEventListener('click', function () {
      var out = w.querySelector('#ac-out');
      out.innerHTML = '<div class="msg">Membuat invoice…</div>';
      api('createInvoice', { bookingId: bid }).then(function (r) {
        out.innerHTML = r.ok
          ? '<div class="msg ok">Invoice dibuat: <a href="' + esc(r.url) + '" target="_blank">' + esc(r.invoiceNo) + '</a></div>'
          : '<div class="msg err">' + esc(r.error) + '</div>';
      });
    });

    w.querySelector('#ac-edit').addEventListener('click', function () {
      var fw = openModal('Ubah booking ' + bid,
        '<div class="grid2">' +
        '<div class="field"><label>Status booking</label><select id="ed-st">' + ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Lunas', 'Selesai', 'Dibatalkan'].map(function (s) { return '<option' + (s === b['Status Booking'] ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>Status pembayaran</label><select id="ed-pay">' + ['Belum Bayar', 'DP Dibayar', 'Lunas'].map(function (s) { return '<option' + (s === b['Status Pembayaran'] ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label>Tanggal trip</label><input id="ed-date" type="date" value="' + String(b['Tanggal Trip']).slice(0, 10) + '"></div>' +
        '<div class="field"><label>Jumlah peserta</label><input id="ed-guests" type="number" min="1" value="' + b['Jumlah Peserta'] + '"></div>' +
        '<div class="field"><label>Total harga</label><input id="ed-total" type="number" min="0" value="' + b['Total Harga'] + '"></div>' +
        '<div class="field"><label>DP</label><input id="ed-dp" type="number" min="0" value="' + b['DP'] + '"></div>' +
        '<div class="field full"><label>Lokasi penjemputan</label><input id="ed-pick" value="' + escAttr(b['Lokasi Penjemputan']) + '"></div>' +
        '<div class="field full"><label>Catatan</label><textarea id="ed-note">' + esc(b['Catatan'] || '') + '</textarea></div></div>' +
        '<button class="btn btn-teal" id="ed-go">Simpan</button>');
      fw.querySelector('#ed-go').addEventListener('click', function () {
        api('updateBooking', { bookingId: bid, values: {
          'Status Booking': fw.querySelector('#ed-st').value,
          'Status Pembayaran': fw.querySelector('#ed-pay').value,
          'Tanggal Trip': fw.querySelector('#ed-date').value,
          'Jumlah Peserta': Number(fw.querySelector('#ed-guests').value),
          'Total Harga': Number(fw.querySelector('#ed-total').value),
          'DP': Number(fw.querySelector('#ed-dp').value),
          'Lokasi Penjemputan': fw.querySelector('#ed-pick').value,
          'Catatan': fw.querySelector('#ed-note').value
        } }).then(function (r) {
          if (r.ok) { fw.remove(); w.remove(); bookingDetail(bid); } else alert(r.error);
        });
      });
    });

    w.querySelector('#ac-boat').addEventListener('click', function () { boatForm(d.boat || { 'Trip Date': b['Tanggal Trip'], 'Booking ID': bid }); });
  }).catch(function (e) {
    w.querySelector('.modal-box').innerHTML = '<div class="msg err">' + esc(e.message) + '</div>';
  });
}

function boatForm(existing) {
  var x = existing || {};
  var w = openModal('Catat kapal untuk trip',
    '<div class="grid2">' +
    '<div class="field"><label>Tanggal trip</label><input id="bo-date" type="date" value="' + String(x['Trip Date'] || '').slice(0, 10) + '"></div>' +
    '<div class="field"><label>Booking ID</label><input id="bo-bid" value="' + escAttr(x['Booking ID'] || '') + '"></div>' +
    '<div class="field"><label>Nama kapal</label><input id="bo-name" value="' + escAttr(x['Nama Kapal'] || '') + '"></div>' +
    '<div class="field"><label>Jenis kapal</label><input id="bo-type" value="' + escAttr(x['Jenis Kapal'] || '') + '"></div>' +
    '<div class="field"><label>Kontak pemilik</label><input id="bo-own" value="' + escAttr(x['Kontak Pemilik'] || '') + '"></div>' +
    '<div class="field"><label>Nama kapten</label><input id="bo-cap" value="' + escAttr(x['Nama Kapten'] || '') + '"></div>' +
    '<div class="field"><label>Kontak kapten</label><input id="bo-capc" value="' + escAttr(x['Kontak Kapten'] || '') + '"></div>' +
    '<div class="field"><label>Kapasitas</label><input id="bo-cap2" type="number" value="' + (x['Kapasitas'] || '') + '"></div>' +
    '<div class="field"><label>Biaya boat (Rp)</label><input id="bo-cost" type="number" min="0" value="' + (x['Biaya Boat'] || 0) + '"></div>' +
    '<div class="field full"><label>Catatan</label><textarea id="bo-note">' + esc(x['Catatan'] || '') + '</textarea></div></div>' +
    '<button class="btn btn-teal" id="bo-go">Simpan</button>');
  w.querySelector('#bo-go').addEventListener('click', function () {
    api('saveBoat', {
      tripDate: w.querySelector('#bo-date').value, bookingId: w.querySelector('#bo-bid').value.trim(),
      boatName: w.querySelector('#bo-name').value, boatType: w.querySelector('#bo-type').value,
      ownerContact: w.querySelector('#bo-own').value, captain: w.querySelector('#bo-cap').value,
      captainContact: w.querySelector('#bo-capc').value, capacity: w.querySelector('#bo-cap2').value,
      boatCost: Number(w.querySelector('#bo-cost').value), note: w.querySelector('#bo-note').value
    }).then(function (r) { if (r.ok) { w.remove(); if (VIEW === 'boats') go('boats'); } else alert(r.error); });
  });
}

function reviewForm(r) {
  var w = openModal(r ? 'Edit ulasan' : 'Tambah ulasan asli',
    '<div class="grid2">' +
    '<div class="field"><label>Nama tamu</label><input id="rv-name" value="' + escAttr(r ? r['Nama'] : '') + '"></div>' +
    '<div class="field"><label>Booking ID (opsional)</label><input id="rv-bid" value="' + escAttr(r ? r['Booking ID'] : '') + '"></div>' +
    '<div class="field"><label>Rating (1–5)</label><input id="rv-rate" type="number" min="1" max="5" value="' + (r ? r['Rating'] : 5) + '"></div>' +
    '<div class="field"><label>Tanggal ulasan</label><input id="rv-date" type="date" value="' + (r ? String(r['Tanggal Ulasan']).slice(0, 10) : new Date().toISOString().slice(0, 10)) + '"></div>' +
    '<div class="field"><label>Trip/Paket</label><input id="rv-trip" value="' + escAttr(r ? r['Trip/Paket'] : '') + '"></div>' +
    '<div class="field"><label>Status</label><select id="rv-status"><option' + (r && r['Status (Pending/Tampil)'] === 'Tampil' ? ' selected' : '') + '>Tampil</option><option' + (!r || r['Status (Pending/Tampil)'] !== 'Tampil' ? ' selected' : '') + '>Pending</option></select></div>' +
    '<div class="field full"><label>Isi ulasan (persis kata tamu)</label><textarea id="rv-text">' + esc(r ? r['Ulasan'] : '') + '</textarea></div></div>' +
    '<button class="btn btn-teal" id="rv-go">Simpan</button>');
  w.querySelector('#rv-go').addEventListener('click', function () {
    api('saveReview', {
      id: r ? r['ID'] : '', bookingId: w.querySelector('#rv-bid').value,
      name: w.querySelector('#rv-name').value, rating: Number(w.querySelector('#rv-rate').value),
      text: w.querySelector('#rv-text').value, date: w.querySelector('#rv-date').value,
      trip: w.querySelector('#rv-trip').value, status: w.querySelector('#rv-status').value, onHomepage: w.querySelector('#rv-status').value === 'Tampil'
    }).then(function (res) { if (res.ok) { w.remove(); go('reviews'); } else alert(res.error); });
  });
}

function blogForm(p, reload) {
  var w = openModal(p ? 'Edit artikel' : 'Tulis artikel baru',
    '<div class="grid2">' +
    '<div class="field"><label>Bahasa</label><select id="bl-lang">' + ['id', 'en', 'zh', 'ms', 'ru', 'es', 'pt', 'it', 'de', 'fr', 'ar'].map(function (l) { return '<option' + (p && p['Lang'] === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></div>' +
    '<div class="field"><label>Status</label><select id="bl-status"><option value="draft"' + (!p || p['Status (draft/published)'] === 'draft' ? ' selected' : '') + '>draft</option><option value="published"' + (p && p['Status (draft/published)'] === 'published' ? ' selected' : '') + '>published</option></select></div>' +
    '<div class="field full"><label>Judul</label><input id="bl-title" value="' + escAttr(p ? p['Judul'] : '') + '"></div>' +
    '<div class="field full"><label>Ringkasan</label><input id="bl-ex" value="' + escAttr(p ? p['Ringkasan'] : '') + '"></div>' +
    '<div class="field full"><label>Isi artikel (pisahkan paragraf dengan baris kosong)</label><textarea id="bl-body" style="min-height:200px">' + esc(p ? p['Isi'] : '') + '</textarea></div>' +
    '<div class="field full"><label>Cover URL (opsional)</label><input id="bl-cover" value="' + escAttr(p ? p['Cover URL'] : '') + '"></div></div>' +
    '<div class="row-actions"><button class="btn btn-teal" id="bl-go">Simpan</button>' +
    '<button class="btn btn-outline" id="bl-tr">Auto-Translate ke 10 bahasa (draf)</button></div>');
  w.querySelector('#bl-go').addEventListener('click', function () {
    api('saveBlogPost', {
      postId: p ? p['Post ID'] : '', row: p ? p._row : '',
      lang: w.querySelector('#bl-lang').value, title: w.querySelector('#bl-title').value,
      excerpt: w.querySelector('#bl-ex').value, body: w.querySelector('#bl-body').value,
      coverUrl: w.querySelector('#bl-cover').value, status: w.querySelector('#bl-status').value
    }).then(function (r) { if (r.ok) { w.remove(); reload(); } else alert(r.error); });
  });
  w.querySelector('#bl-tr').addEventListener('click', function () {
    var pid = p ? p['Post ID'] : '';
    if (!pid) { alert('Simpan artikel dulu, lalu tekan Auto-Translate.'); return; }
    api('autoTranslatePost', { postId: pid, fromLang: 'id' }).then(function (r) {
      alert(r.ok ? 'Draf terjemahan dibuat untuk: ' + r.translated.join(', ') + '. Sunting lalu terbitkan.' : r.error);
    });
  });
}

/* ---------- mulai ---------- */
if (isLogged()) { startApp(); }
