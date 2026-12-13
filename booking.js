/* ============================================================
   KOMODO SEASON TRIP — booking.js
   Formulir pemesanan & inquiry: validasi, anti-spam, kirim ke
   Google Apps Script, lalu arahkan tamu ke WhatsApp.
   - Kode booking (KST-YYYYMMDD-XXX) dibuat di SERVER (Apps Script)
     supaya tidak pernah ganda.
   - Bila endpoint belum dipasang / gagal, pengguna diberi tahu
     dengan jujur dan tetap bisa lanjut via WhatsApp.
   ============================================================ */
(function () {
  "use strict";
  var KST = window.KST || {};
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var L = window.KST_BOOKING_TEXT || {};

  /* ---------- Data paket (disuntik generator: KST_PACKAGES) ---------- */
  var PACKAGES = window.KST_PACKAGES || {};
  var params = new URLSearchParams(location.search);
  var form = $("#booking-form");
  var inqForm = $("#inquiry-form");

  /* ---------- Util ---------- */
  function normPhone(v) {
    var digits = String(v || "").replace(/[^\d+]/g, "");
    if (digits.startsWith("+")) digits = digits.slice(1);
    if (digits.startsWith("0")) digits = "62" + digits.slice(1);
    if (!digits.startsWith("62")) digits = "62" + digits;
    return /^62\d{8,13}$/.test(digits) ? digits : null;
  }
  function fmtIDR(n) { return "Rp " + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function waLink(text) {
    return "https://wa.me/" + (KST.wa || "6285337591753") + "?text=" + encodeURIComponent(text);
  }

  /* ---------- Ringkasan & harga live ---------- */
  var selPkg = null;
  function pkgBySlug(s) { return PACKAGES[s] || null; }
  function updateSummary() {
    if (!form) return;
    var pkgSel = $("#bk-package"), gSel = $("#bk-guests"), date = $("#bk-date");
    var totalEl = $("#bk-total"), dpEl = $("#bk-dp"), unitEl = $("#bk-unit"), noteEl = $("#bk-charter-note");
    var imgEl = $("#bk-img"), nameEl = $("#bk-name-label");
    selPkg = pkgBySlug(pkgSel.value);
    if (!selPkg) return;
    var guests = Math.max(1, parseInt(gSel.value, 10) || 1);
    if (nameEl) nameEl.textContent = selPkg.name;
    if (imgEl && selPkg.img) { imgEl.src = selPkg.img; imgEl.alt = selPkg.name; }
    if (selPkg.price) {
      var total = selPkg.price * guests;
      var dp = Math.round(total * 0.3);
      totalEl.textContent = fmtIDR(total);
      totalEl.setAttribute("data-price", total);
      dpEl.textContent = fmtIDR(dp);
      dpEl.setAttribute("data-price", dp);
      if (noteEl) noteEl.classList.add("hide");
    } else {
      totalEl.textContent = L.charter_short || "On request";
      dpEl.textContent = "—";
      totalEl.removeAttribute("data-price");
      dpEl.removeAttribute("data-price");
      if (noteEl) noteEl.classList.remove("hide");
    }
    if (window.siteApplyCurrency) window.siteApplyCurrency();
  }

  /* ---------- Pra-isi dari URL (tombol "Pesan" di kartu paket) ---------- */
  function prefill() {
    if (!form) return;
    var pkgSel = $("#bk-package"), gSel = $("#bk-guests"), date = $("#bk-date");
    var p = params.get("p"), d = params.get("date"), g = params.get("guests");
    if (p && PACKAGES[p]) pkgSel.value = p;
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) date.value = d;
    if (g) gSel.value = Math.min(50, Math.max(1, parseInt(g, 10) || 1));
    var opts = "";
    Object.keys(PACKAGES).forEach(function (k) {
      opts += '<option value="' + k + '"' + (k === pkgSel.value ? " selected" : "") + ">" + PACKAGES[k].name + "</option>";
    });
    if (opts) pkgSel.innerHTML = opts;
    pkgSel.dispatchEvent(new Event("change"));
  }

  /* ---------- Kirim ke Apps Script ---------- */
  function apiCall(payload) {
    var url = window.KST_API_URL || "";
    if (!url) return Promise.reject(new Error("no-endpoint"));
    return fetch(url, {
      method: "POST",
      // text/plain = simple request, tanpa preflight — pola standar Apps Script
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    }).then(function (r) {
      if (!r.ok) throw new Error("http-" + r.status);
      return r.json();
    });
  }

  /* ---------- Validasi ---------- */
  function err(msg) {
    var box = $("#bk-err");
    if (box) { box.textContent = msg || ""; box.classList.toggle("hide", !msg); }
    return !msg;
  }
  function tomorrow() {
    var d = new Date(); d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }

  /* ---------- Formulir BOOKING ---------- */
  if (form) {
    var dateEl = $("#bk-date");
    if (dateEl) dateEl.min = tomorrow();
    ["change", "input"].forEach(function (ev) {
      $("#bk-package") && $("#bk-package").addEventListener(ev, updateSummary);
      $("#bk-guests") && $("#bk-guests").addEventListener(ev, updateSummary);
    });
    prefill();
    updateSummary();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var hp = $("#bk-hp").value; // honeypot
      if (hp) return;

      // anti-spam sederhana: jarak minimal 20 detik antar kirim
      var last = 0; try { last = parseInt(localStorage.getItem("kst_last_submit") || "0", 10); } catch (x) { }
      var now = Date.now();
      if (now - last < 20000) { err(L.err_fast || "Mohon tunggu sebentar sebelum mengirim lagi."); return; }

      var name = $("#bk-name").value.trim();
      var email = $("#bk-email").value.trim();
      var wa = normPhone($("#bk-wa").value);
      var date = $("#bk-date").value;
      var pickup = $("#bk-pickup").value.trim();
      var guests = Math.max(1, Math.min(50, parseInt($("#bk-guests").value, 10) || 1));
      var notes = $("#bk-notes").value.trim();
      var terms = $("#bk-terms").checked;
      var privacy = $("#bk-privacy").checked;
      var pkg = $("#bk-package").value;

      if (!pkg || !PACKAGES[pkg]) return err(L.err_pkg || "Pilih paket wisata.");
      if (name.length < 3) return err(L.err_name || "Mohon isi nama lengkap.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return err(L.err_email || "Format email belum benar.");
      if (!wa) return err(L.err_wa || "Nomor WhatsApp belum benar.");
      if (!date || date < tomorrow()) return err(L.err_date || "Pilih tanggal trip (minimal besok).");
      if (pickup.length < 3) return err(L.err_pickup || "Mohon isi lokasi penjemputan.");
      if (!terms) return err(L.err_terms || "Mohon setujui Syarat & Ketentuan.");
      if (!privacy) return err(L.err_privacy || "Mohon setujui Kebijakan Privasi.");

      var submitBtn = $("#bk-submit");
      var sending = $("#bk-sending");
      submitBtn.disabled = true;
      submitBtn.classList.add("hide");
      sending.classList.remove("hide");
      err("");

      var pkgName = PACKAGES[pkg].name;
      var priceEach = PACKAGES[pkg].price || 0;
      var payload = {
        action: "createBooking",
        lang: KST.lang || "id",
        packageSlug: pkg,
        packageName: pkgName,
        priceEach: priceEach,
        guests: guests,
        tripDate: date,
        name: name,
        email: email,
        wa: wa,
        pickup: pickup,
        notes: notes
      };

      apiCall(payload).then(function (res) {
        try { localStorage.setItem("kst_last_submit", String(Date.now())); } catch (x) { }
        if (!res || !res.ok) throw new Error(res && res.error || "server-error");
        // SUKSES NYATA — tampilkan kode booking dari server
        var box = $("#bk-success");
        var codeEl = $("#bk-code");
        var waBtn = $("#bk-wa-confirm");
        var sum = $("#bk-summary-clone");
        codeEl.textContent = res.bookingId;
        var lines = [
          L.wa_msg_intro || "Halo, saya baru mengirim pemesanan melalui website.",
          L.labels.package + ": " + pkgName,
          L.labels.date + ": " + date,
          L.labels.guests + ": " + guests,
          L.labels.name + ": " + name,
          "Booking ID: " + res.bookingId
        ];
        if (priceEach) lines.push(L.total + ": " + fmtIDR(priceEach * guests));
        if (pickup) lines.push(L.labels.pickup + ": " + pickup);
        waBtn.href = waLink(lines.join("\n"));
        sum.innerHTML = buildSummary(pkgName, date, guests, priceEach, name, wa);
        box.classList.remove("hide");
        form.classList.add("hide");
        var steps = $("#bk-steps");
        if (steps) steps.setAttribute("data-step", "done");
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      }).catch(function (e) {
        // GAGAL / BELUM TERPASANG — jujur kepada tamu, tidak mengklaim sukses
        submitBtn.disabled = false;
        submitBtn.classList.remove("hide");
        sending.classList.add("hide");
        var box = $("#bk-fallback");
        var fbMsg = e.message === "no-endpoint"
          ? (L.fallback_note_endpoint || "Sistem simpan online belum aktif.")
          : (L.err_send || "Maaf, pesanan gagal tersimpan.");
        $("#bk-fb-msg").textContent = fbMsg;
        var waFb = $("#bk-wa-fallback");
        var lines = [
          L.wa_msg_intro || "Halo, saya ingin memesan:",
          L.labels.package + ": " + pkgName,
          L.labels.date + ": " + date,
          L.labels.guests + ": " + guests,
          L.labels.name + ": " + name,
          L.labels.email + ": " + email,
          "WhatsApp: " + wa,
          L.labels.pickup + ": " + pickup
        ];
        if (priceEach) lines.push(L.total + ": " + fmtIDR(priceEach * guests));
        if (notes) lines.push((L.labels.notes || "Catatan") + ": " + notes);
        waFb.href = waLink(lines.join("\n"));
        box.classList.remove("hide");
        err(fbMsg);
      });
    });
  }

  function buildSummary(pkgName, date, guests, price, name, wa) {
    var rows = [
      [L.labels.package, pkgName],
      [L.labels.date, date],
      [L.labels.guests, guests],
      [L.labels.name, name],
      ["WhatsApp", wa]
    ];
    if (price) {
      rows.push([L.total, fmtIDR(price * guests)]);
      rows.push([L.dp, fmtIDR(Math.round(price * guests * 0.3))]);
    }
    return rows.map(function (r) { return "<div><span>" + r[0] + "</span><b>" + r[1] + "</b></div>"; }).join("");
  }

  /* ---------- Formulir INQUIRY (halaman kontak) ---------- */
  if (inqForm) {
    inqForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if ($("#iq-hp").value) return;
      var iErr = $("#iq-err"), ok = true;
      var name = $("#iq-name").value.trim();
      var email = $("#iq-email").value.trim();
      var subject = $("#iq-subject").value;
      var message = $("#iq-message").value.trim();
      var consent = $("#iq-consent").checked;
      var phone = $("#iq-phone").value.trim();
      function ierr(m) { iErr.textContent = m || ""; iErr.classList.toggle("hide", !m); return !m; }
      if (name.length < 3) return ierr(L.err_name || "Mohon isi nama lengkap.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return ierr(L.err_email || "Format email belum benar.");
      if (message.length < 10) return ierr(L.err_msg_short || "Mohon tulis pesan Anda (min. 10 karakter).");
      if (!consent) return ierr(L.err_consent || "Mohon setujui kebijakan privasi.");
      iErr.classList.add("hide");
      var btn = $("#iq-submit"), sending = $("#iq-sending");
      btn.disabled = true; btn.classList.add("hide"); sending.classList.remove("hide");
      apiCall({ action: "createInquiry", lang: KST.lang || "id", name: name, email: email, phone: phone, subject: subject, message: message })
        .then(function (res) {
          if (!res || !res.ok) throw new Error("server-error");
          inqForm.classList.add("hide");
          $("#iq-ok").classList.remove("hide");
        })
        .catch(function () {
          btn.disabled = false; btn.classList.remove("hide"); sending.classList.add("hide");
          var fb = $("#iq-fallback");
          var waFb = $("#iq-wa-fallback");
          var lines = [
            L.wa_msg_intro_inq || "Halo, saya mengirim pertanyaan melalui website:",
            "Nama: " + name,
            "Email: " + email,
            "Subjek: " + subject,
            message
          ];
          waFb.href = waLink(lines.join("\n"));
          fb.classList.remove("hide");
        });
    });
  }

  /* ---------- Form cepat di beranda ---------- */
  var qform = $("#quick-form");
  if (qform) {
    var qdate = $("#qf-date");
    if (qdate) qdate.min = tomorrow();
    qform.addEventListener("submit", function (e) {
      e.preventDefault();
      var p = $("#qf-package").value, d = $("#qf-date").value, g = $("#qf-guests").value;
      var base = qform.getAttribute("data-booking") || "booking/";
      var q = [];
      if (p) q.push("p=" + encodeURIComponent(p));
      if (d) q.push("date=" + encodeURIComponent(d));
      if (g) q.push("guests=" + encodeURIComponent(g));
      window.location.href = base + (q.length ? "?" + q.join("&") : "");
    });
  }
})();
