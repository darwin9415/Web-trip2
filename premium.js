(() => {
  const deck = document.querySelector('.route-slides');
  if (!deck) return;

  const slides = Array.from(deck.querySelectorAll('.route-slide'));
  if (slides.length < 2) return;

  const compact = window.matchMedia('(max-width: 760px)');
  const tablist = document.createElement('div');
  const labels = {
    id: 'Pilih rute perjalanan', en: 'Choose an itinerary', de: 'Reiseroute wählen',
    es: 'Elige un itinerario', it: 'Scegli l’itinerario', ms: 'Pilih laluan perjalanan',
    pt: 'Escolha o itinerário', ru: 'Выберите маршрут', zh: '选择行程路线',
    fr: 'Choisissez un itinéraire', ar: 'اختر مسار الرحلة'
  };
  tablist.className = 'route-tabs';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', labels[document.documentElement.lang] || 'Choose an itinerary');

  let activeIndex = 0;
  const tabs = slides.map((slide, index) => {
    const heading = slide.querySelector('.sec-head h2');
    const eyebrow = slide.querySelector('.sec-head .eyebrow');
    const panelId = `route-panel-${index + 1}`;
    const tabId = `route-tab-${index + 1}`;
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.id = tabId;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panelId);
    if (eyebrow && heading && eyebrow.textContent.trim() === heading.textContent.trim()) eyebrow.hidden = true;
    tab.textContent = (eyebrow && eyebrow.textContent.trim()) || (heading && heading.textContent.trim()) || `Route ${index + 1}`;
    slide.id = panelId;
    slide.setAttribute('role', 'tabpanel');
    slide.setAttribute('aria-labelledby', tabId);
    slide.tabIndex = 0;
    tab.addEventListener('click', () => activate(index, true));
    tab.addEventListener('keydown', event => {
      let next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      activate(next, true);
      tabs[next].focus();
    });
    tablist.appendChild(tab);
    return tab;
  });

  function activate(index, focusPanel) {
    activeIndex = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === activeIndex));
      tab.tabIndex = i === activeIndex ? 0 : -1;
    });
    if (compact.matches) {
      slides.forEach((slide, i) => {
        slide.hidden = i !== activeIndex;
        slide.setAttribute('aria-hidden', String(i !== activeIndex));
      });
      if (focusPanel) slides[activeIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      slides.forEach(slide => {
        slide.hidden = false;
        slide.removeAttribute('aria-hidden');
      });
    }
  }

  deck.parentNode.insertBefore(tablist, deck);
  const updateMode = () => {
    tablist.hidden = !compact.matches;
    activate(activeIndex, false);
  };
  updateMode();
  if (compact.addEventListener) compact.addEventListener('change', updateMode);
  else if (compact.addListener) compact.addListener(updateMode);
})();

/* kst-scrolled: header menjadi kaca gelap setelah halaman digulir */
(() => {
  const on = () => document.body.classList.toggle('scrolled', window.scrollY > 40);
  on();
  window.addEventListener('scroll', on, { passive: true });
})();

/* kst-order: tombol pesan yang selalu tampil + formulir pesanan -> WhatsApp */
(() => {
  const $ = id => document.getElementById(id);
  const od = $('od'), ofm = $('ofm');
  if (!od || !ofm || typeof startOrder !== 'function') return;
  const origStart = startOrder;
  const lbl = id => ((document.querySelector('label[for="' + id + '"]') || {}).textContent || '').trim();

  function pick(i) {
    current = loc(BOATS[i]);
    current.n0 = BOATS[i].n;
    curIdx = i;
  }

  function packageSelect() {
    let sel = $('o-pkg');
    if (sel) return sel;
    const box = document.createElement('div');
    const label = document.createElement('label');
    label.htmlFor = 'o-pkg';
    label.textContent = lbl('h-pkg') || 'Paket';
    sel = document.createElement('select');
    sel.id = 'o-pkg';
    box.append(label, sel);
    $('o-boat').after(box);
    $('o-boat').hidden = true;
    sel.addEventListener('change', () => pick(+sel.value || 0));
    return sel;
  }

  /* Tanpa ORDER_URL, formulir tetap tampil lalu mengirim lewat WhatsApp. */
  startOrder = function (i, o) {
    if (ORDER_URL) return origStart(i, o);
    o = o || {};
    i = +i || 0;
    pick(i);
    ofm.reset();
    const sel = packageSelect();
    sel.textContent = '';
    BOATS.forEach((b, k) => {
      const op = document.createElement('option');
      op.value = k;
      op.textContent = loc(b).n;
      sel.append(op);
    });
    sel.value = String(i);
    $('o-date').min = todayStr();
    $('o-date').value = o.date || '';
    if (o.guests) $('o-guests').value = parseInt(o.guests, 10) || 2;
    $('o-err').classList.add('hide');
    $('o-done').classList.add('hide');
    ofm.classList.remove('hide');
    const wa = $('p-wa');
    $('o-send').textContent = (wa && wa.textContent.trim()) || T.o_send;
    od.showModal();
    $('o-name').focus();
  };

  od.addEventListener('submit', e => {
    if (ORDER_URL || e.target !== ofm) return;
    e.preventDefault();
    e.stopPropagation();
    if ($('o-hp').value) return;
    const err = $('o-err'), phone = normPhone($('o-phone').value);
    if (!phone) { err.textContent = T.err_phone; err.classList.remove('hide'); return; }
    const note = $('o-note').value.trim();
    const text = msg(
      T.wa_interest.replace('%n', current.n),
      lbl('o-name') + ': ' + $('o-name').value.trim() + '.',
      lbl('o-phone') + ': ' + phone + '.',
      lbl('o-email') + ': ' + $('o-email').value.trim() + '.',
      lbl('o-hotel') + ': ' + $('o-hotel').value.trim() + '.',
      T.wa_date.replace('%s', fmt($('o-date').value)),
      T.wa_guests.replace('%s', $('o-guests').value),
      note ? lbl('o-note').split(/[（(]/)[0].trim() + ': ' + note + '.' : '',
      T.wa_ask
    );
    window.open(waLink(text), '_blank', 'noopener');
    od.close();
  }, true);

  /* Tombol pesan yang selalu tampil */
  const p = $('p-order');
  const text = ((p && p.textContent) || '').trim() || 'Pesan';
  const bubbleTexts = {
    id: 'Kami di sini,\nhubungi kami!', en: 'We are here,\ncontact us!',
    zh: '我们在这里，\n联系我们！', ms: 'Kami di sini,\nhubungi kami!',
    ru: 'Мы здесь,\nсвяжитесь с нами!', es: '¡Estamos aquí,\ncontáctanos!',
    pt: 'Estamos aqui,\ncontacte-nos!', it: 'Siamo qui,\ncontattaci!',
    de: 'Wir sind hier,\nkontaktieren Sie uns!', fr: 'Nous sommes là,\ncontactez-nous !',
    ar: 'نحن هنا،\nتواصل معنا!'
  };
  const bubbleText = bubbleTexts[LANG] || bubbleTexts.en;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'kst-sticky';
  btn.innerHTML = '<span class="kst-bubble" aria-hidden="true">' + bubbleText.replace(/\n/g, '<br>') + '</span>' +
    '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="2.6"/></svg>';
  btn.setAttribute('aria-label', text);
  btn.title = text;
  btn.addEventListener('click', () => startOrder(0, {}));
  document.body.append(btn);
  setTimeout(() => {
    btn.classList.add('on');
    setTimeout(() => btn.classList.add('show-bubble'), 600);
  }, 800);
  setTimeout(() => btn.classList.remove('show-bubble'), 10000);
  setInterval(() => {
    if (!document.body.classList.contains('lock') && !document.querySelector('.mnav.on')) {
      btn.classList.add('show-bubble');
      setTimeout(() => btn.classList.remove('show-bubble'), 6500);
    }
  }, 25000);
})();

/* kst-reveal: elemen muncul halus saat digulir (hilang otomatis bila gerak dikurangi) */
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sel = '.sec-head,.ab-text,.ab-card,.card,.step,.booking-next,.route-slides,.faq details,.cta .wrap';
  const items = Array.from(document.querySelectorAll(sel));
  const clean = el => { el.classList.remove('kst-reveal', 'kst-in'); el.style.removeProperty('--d'); };
  const io = new IntersectionObserver(list => {
    list.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add('kst-in');
      io.unobserve(el);
      setTimeout(() => clean(el), 1400);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  items.forEach(el => {
    const sibs = el.parentElement ? Array.from(el.parentElement.children).filter(c => c.matches(sel)) : [];
    el.style.setProperty('--d', (Math.max(0, sibs.indexOf(el)) % 4) * 90 + 'ms');
    el.classList.add('kst-reveal');
    io.observe(el);
  });
  setTimeout(() => items.forEach(clean), 6000);
})();

/* v8 — press ripple + card press + image skeleton shimmer */
(() => {
  const pressSel = '.btn, .card-actions .quick-view, .card-actions .full-detail, .cari .btn, #p-wa, #o-wa, #p-order';
  function setRipple(el, e) {
    const r = el.getBoundingClientRect();
    const x = (('clientX' in e) ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : r.left + r.width / 2)) - r.left;
    const y = (('clientY' in e) ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : r.top + r.height / 2)) - r.top;
    el.style.setProperty('--rx', (x / r.width * 100) + '%');
    el.style.setProperty('--ry', (y / r.height * 100) + '%');
  }
  function onDown(e) {
    const el = e.target.closest(pressSel);
    if (!el) return;
    setRipple(el, e);
    el.classList.add('is-press');
  }
  function onUp() {
    document.querySelectorAll(pressSel + '.is-press').forEach(el => el.classList.remove('is-press'));
    document.querySelectorAll('.card.is-press').forEach(el => el.classList.remove('is-press'));
  }
  document.addEventListener('pointerdown', onDown, { passive: true });
  document.addEventListener('pointerup', onUp, { passive: true });
  document.addEventListener('pointercancel', onUp, { passive: true });
  document.addEventListener('pointerleave', e => {
    if (e.target && e.target.classList) e.target.classList.remove('is-press');
  }, true);

  /* Card press feedback */
  document.addEventListener('pointerdown', e => {
    const c = e.target.closest('.card');
    if (!c || e.target.closest('a,button')) return;
    c.classList.add('is-press');
  }, { passive: true });

  /* Image skeleton while loading */
  function wireThumbs(root) {
    (root || document).querySelectorAll('.thumb img, .p-hero.gal img').forEach(img => {
      const wrap = img.closest('.thumb') || img.closest('figure') || img.parentElement;
      if (!wrap || wrap.dataset.skelWired) return;
      wrap.dataset.skelWired = '1';
      if (img.complete && img.naturalWidth) return;
      wrap.classList.add('img-loading');
      const done = () => wrap.classList.remove('img-loading');
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
    });
  }
  wireThumbs();
  const cards = document.getElementById('cards');
  if (cards && 'MutationObserver' in window) {
    new MutationObserver(() => wireThumbs(cards)).observe(cards, { childList: true, subtree: true });
  }
  /* Panel gallery images */
  const panel = document.getElementById('panel');
  if (panel && 'MutationObserver' in window) {
    new MutationObserver(() => wireThumbs(panel)).observe(panel, { childList: true, subtree: true });
  }
})();


/* Restrained parallax and pointer depth; no external libraries. */
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = document.querySelector('.hero');
  const finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (hero) {
    let ticking = false;
    const update = () => {
      const rect = hero.getBoundingClientRect();
      const progress = Math.max(-1, Math.min(1, -rect.top / Math.max(1, rect.height)));
      hero.style.setProperty('--kst-parallax', `${Math.round(progress * 22)}px`);
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
    }, {passive:true});
    update();
  }
  if (finePointer) document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const r = card.getBoundingClientRect(), x = (event.clientX-r.left)/r.width, y = (event.clientY-r.top)/r.height;
      card.style.transform = `perspective(900px) rotateX(${(0.5-y)*3.2}deg) rotateY(${(x-0.5)*3.2}deg) translateY(-3px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    card.addEventListener('blur', () => { card.style.transform = ''; }, true);
  });
})();
