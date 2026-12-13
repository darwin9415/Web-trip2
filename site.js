/* ============================================================
   KOMODO SEASON TRIP — site.js
   Navigasi, bahasa, mata uang (estimasi), pencarian, lightbox,
   ulasan dinamis, animasi reveal, tombol WhatsApp mengapung.
   Tanpa dependensi; setiap halaman menyuntik window.KST.
   ============================================================ */
(function () {
  "use strict";
  var KST = window.KST || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Util ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
    });
  }
  function store(k, v) {
    try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { }
  }

  /* ---------- Navbar: state scroll ---------- */
  var nav = $(".nav");
  if (nav) {
    /* Halaman tanpa hero gelap (mis. halaman paket) langsung pakai nav putih solid */
    var solidAlways = !document.querySelector(".hero, .page-hero");
    var onScroll = function () {
      nav.classList.toggle("scrolled", solidAlways || window.scrollY > 24);
      var top = $(".fab-top");
      if (top) top.classList.toggle("show", window.scrollY > 640);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Drawer mobile ---------- */
  var mnav = $("#mnav");
  if (mnav) {
    var openM = function (o) {
      mnav.classList.toggle("open", o);
      document.documentElement.style.overflow = o ? "hidden" : "";
      var t = $("#nav-toggle"); if (t) t.setAttribute("aria-expanded", String(o));
    };
    var tgl = $("#nav-toggle");
    if (tgl) tgl.addEventListener("click", function () { openM(!mnav.classList.contains("open")); });
    var bk = $(".mnav-back", mnav);
    if (bk) bk.addEventListener("click", function () { openM(false); });
    var cl = $("#mnav-close");
    if (cl) cl.addEventListener("click", function () { openM(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") openM(false); });
  }

  /* ---------- Dropdown (bahasa & mata uang) ---------- */
  $$(".drop").forEach(function (d) {
    var btn = $("button, summary", d) || $("> button", d);
    var menu = $(".drop-menu", d);
    if (!btn || !menu) return;
    var openD = function (o) {
      menu.classList.toggle("hide", !o);
      btn.setAttribute("aria-expanded", String(o));
      if (o) {
        var r = btn.getBoundingClientRect();
        menu.style.top = r.bottom + window.scrollY + 10 + "px";
        menu.style.left = "";
        menu.style.right = "";
        var right = document.documentElement.dir === "rtl" ? r.left : window.innerWidth - r.right;
        menu.style[dirCss()] = Math.max(8, right) + "px";
      }
    };
    function dirCss() { return document.documentElement.dir === "rtl" ? "left" : "right"; }
    btn.addEventListener("click", function (e) { e.stopPropagation(); openD(menu.classList.contains("hide") || menu.style.display === ""); });
    document.addEventListener("click", function (e) { if (!d.contains(e.target)) openD(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") openD(false); });
  });

  /* ---------- Mata uang (estimasi) ---------- */
  var RATES = KST.rates || { IDR: 1 };
  var CUR_KEY = "kst_currency";
  var CUR_LIST = ["IDR", "USD", "EUR", "AUD", "SGD", "CNY", "MYR", "GBP"];
  var SYM = { IDR: "Rp", USD: "$", EUR: "€", AUD: "A$", SGD: "S$", CNY: "¥", MYR: "RM", GBP: "£" };

  function fmtIDR(n) {
    return "Rp " + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  function convert(n, cur) {
    var r = RATES[cur];
    if (!r || cur === "IDR") return fmtIDR(n);
    var v = n / r;
    var dig = v >= 100 ? 0 : v >= 10 ? 0 : v >= 1 ? 1 : 0;
    return "≈ " + SYM[cur] + " " + v.toFixed(dig).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function applyCurrency() {
    var cur = store(CUR_KEY) || "IDR";
    $$("[data-price]").forEach(function (el) {
      var n = parseInt(el.getAttribute("data-price"), 10);
      if (!n) return;
      el.textContent = convert(n, cur);
      var wrap = el.closest(".price, .summary-total, .card-price-row, .summary-rows, .summary-body");
      var est = wrap ? wrap.querySelector(".cur-est") : null;
      if (est) {
        est.textContent = cur === "IDR" ? "" : "≈ " + ((KST.t && KST.t.est) || "estimate") + " · IDR";
        est.classList.toggle("hide", cur === "IDR");
      }
    });
    $$("[data-cur-label]").forEach(function (el) { el.textContent = cur; });
    $$("[data-rates-date]").forEach(function (el) { el.textContent = KST.ratesDate || ""; });
    var curDropBtn = $("#cur-btn span");
    if (curDropBtn) curDropBtn.textContent = cur;
    $$("button[data-setcur]").forEach(function (b) {
      var on = b.getAttribute("data-setcur") === cur;
      b.setAttribute("aria-current", String(on));
    });
  }
  $$("button[data-setcur]").forEach(function (b) {
    b.addEventListener("click", function () { store(CUR_KEY, b.getAttribute("data-setcur")); applyCurrency(); });
  });
  applyCurrency();

  /* ---------- Pencarian global + autocomplete ---------- */
  var sm = $("#search-modal");
  if (sm) {
    var inp = $("#search-input");
    var res = $("#search-results");
    var idx = KST.search || [];
    var sel = -1;
    function norm(s) { return String(s).toLowerCase().trim(); }
    function render(q) {
      var nq = norm(q);
      var hits = !nq ? idx.slice(0, 7) : idx.filter(function (it) {
        return it.t.toLowerCase().indexOf(nq) > -1 || (it.k || "").toLowerCase().indexOf(nq) > -1;
      }).slice(0, 8);
      sel = -1;
      res.innerHTML = hits.length
        ? hits.map(function (it, i) {
          return '<a class="sr-item" href="' + esc(it.u) + '"><span class="sr-ic">' + (it.i || "&#128269;") + "</span><span><b>" +
            esc(it.t) + "</b><small>" + esc(it.c || "") + "</small></span></a>";
        }).join("")
        : '<p class="sr-empty">' + esc(KST.t && KST.t.no_result || "No results") + "</p>";
      return hits;
    }
    function openS() {
      sm.classList.add("open");
      document.documentElement.style.overflow = "hidden";
      if (inp) { inp.value = ""; render(""); setTimeout(function () { inp.focus(); }, 40); }
    }
    function closeS() {
      sm.classList.remove("open");
      document.documentElement.style.overflow = "";
    }
    $$("[data-search-open]").forEach(function (b) { b.addEventListener("click", openS); });
    var back = $(".search-back", sm);
    if (back) back.addEventListener("click", closeS);
    document.addEventListener("keydown", function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openS(); }
      if (e.key === "Escape") closeS();
      if (!sm.classList.contains("open")) return;
      var items = $$(".sr-item", res);
      if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, items.length - 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); }
      else if (e.key === "Enter" && sel > -1 && items[sel]) { window.location.href = items[sel].getAttribute("href"); return; }
      else return;
      items.forEach(function (el, i) { el.classList.toggle("sel", i === sel); });
      if (items[sel]) items[sel].scrollIntoView({ block: "nearest" });
    });
    if (inp) inp.addEventListener("input", function () { render(inp.value); });
  }

  /* ---------- Lightbox galeri ---------- */
  var lb = $("#lb");
  if (lb) {
    var lbImg = $("#lb-img"), lbCap = $("#lb-cap"), lbCnt = $("#lb-cnt");
    var group = [], gi = 0;
    function show(i) {
      gi = (i + group.length) % group.length;
      var it = group[gi];
      lbImg.src = it.src; lbImg.alt = it.alt || "";
      lbCap.textContent = it.alt || "";
      lbCnt.textContent = (gi + 1) + " / " + group.length;
    }
    $$("[data-lb-group]").forEach(function (g) {
      var items = $$("[data-lb]", g);
      items.forEach(function (el, i) {
        el.addEventListener("click", function () {
          group = items.map(function (n) { return { src: n.getAttribute("data-lb"), alt: n.getAttribute("data-lb-alt") || "" }; });
          show(i);
          lb.classList.add("open");
          document.documentElement.style.overflow = "hidden";
        });
      });
    });
    var close = function () { lb.classList.remove("open"); document.documentElement.style.overflow = ""; };
    $$("[data-lb-close]", lb).forEach(function (b) { b.addEventListener("click", close); });
    var prev = $("[data-lb-prev]", lb), next = $("[data-lb-next]", lb);
    if (prev) prev.addEventListener("click", function () { show(gi - 1); });
    if (next) next.addEventListener("click", function () { show(gi + 1); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(gi - 1);
      if (e.key === "ArrowRight") show(gi + 1);
    });
  }

  /* ---------- Filter galeri ---------- */
  $$("[data-gal-filter]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var cat = chip.getAttribute("data-gal-filter");
      $$("[data-gal-filter]").forEach(function (c) { c.classList.toggle("on", c === chip); });
      $$("[data-lb-group] .gal-item").forEach(function (it) {
        it.classList.toggle("hide", cat !== "*" && it.getAttribute("data-cat") !== cat);
      });
    });
  });

  /* ---------- Ulasan (endpoint publik; tanpa ulasan palsu) ---------- */
  var revBox = $("#reviews-box");
  if (revBox && KST.api) {
    fetch(KST.api + "?action=reviews&lang=" + encodeURIComponent(KST.lang || "id"), { method: "GET" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var list = (d && d.reviews) || [];
        if (!list.length) return; // biarkan pesan default "belum ada ulasan"
        var star = "&#9733;";
        revBox.innerHTML = list.map(function (r) {
          var stars = new Array(Math.max(1, Math.min(5, parseInt(r.rating, 10) || 5))).join(star) + star;
          var initials = String(r.name || "?").trim().split(/\s+/).map(function (w) { return w[0]; }).join("").slice(0, 2).toUpperCase();
          var date = r.date || "";
          return '<article class="review-card rv"><div class="stars" aria-label="' + esc(r.rating) + '/5">' + stars +
            '</div><p>&ldquo;' + esc(r.text) + '&rdquo;</p><div class="review-by"><span class="avatar">' + esc(initials) +
            "</span><span><b>" + esc(r.name) + "</b><small>" + esc(r.trip || "") + (date ? " · " + esc(date) : "") + "</small></span></div></article>";
        }).join("");
        observeRv();
        // JSON-LD agregat hanya bila ulasan nyata ada
        var agg = { "@context": "https://schema.org", "@type": "TravelAgency", name: "Komodo Season Trip",
          aggregateRating: { "@type": "AggregateRating", ratingValue: d.rating, reviewCount: d.count, bestRating: 5 } };
        var script = document.createElement("script");
        script.type = "application/ld+json";
        script.textContent = JSON.stringify(agg);
        document.head.appendChild(script);
      })
      .catch(function () { /* endpoint belum siap: biarkan keadaan kosong yang jujur */ });
  }

  /* ---------- Reveal on scroll ---------- */
  function observeRv() {
    var items = $$(".rv:not(.in)");
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("in");
        io.unobserve(en.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -4% 0px" });
    items.forEach(function (el, i) {
      el.style.setProperty("--d", ((i % 4) * 90) + "ms");
      io.observe(el);
    });
  }
  observeRv();

  /* ---------- Back to top ---------- */
  var fabTop = $(".fab-top");
  if (fabTop) fabTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* ---------- Tautan bahasa: bawa path halaman saat ini ---------- */
  // Halaman statis per bahasa sudah ditautkan langsung oleh generator;
  // di sini hanya mengingat pilihan agar konsisten antar sesi.
  store("kst_lang", KST.lang || "id");

  // dipakai booking.js setelah ringkasan harga diperbarui
  window.siteApplyCurrency = applyCurrency;
})();
