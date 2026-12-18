(() => {
  const deck = document.querySelector('.route-slides');
  if (!deck) return;

  const slides = Array.from(deck.querySelectorAll('.route-slide'));
  if (slides.length < 2) return;

  const compact = window.matchMedia('(min-width: 0px)');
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
      T.wa_date.replace('%s', fmt($('o-date').value)),
      T.wa_guests.replace('%s', $('o-guests').value),
      note ? lbl('o-note').split(/[（(]/)[0].trim() + ': ' + note + '.' : '',
      T.wa_ask
    );
    window.open(waLink(text), '_blank', 'noopener');
    od.close();
  }, true);

  /* Tombol pesan yang selalu tampil + bubble teks */
  const p = $('p-order');
  const text = ((p && p.textContent) || '').trim() || 'Pesan';

  /* Teks bubble per bahasa */
  const bubbleTexts = {
    id: 'Kami di sini,\nhubungi kami!',
    en: 'We are here,\ncontact us!',
    zh: '我们在这里，\n联系我们！',
    ms: 'Kami di sini,\nhubungi kami!',
    ru: 'Мы здесь,\nсвяжитесь с нами!',
    es: '¡Estamos aquí,\ncontáctanos!',
    pt: 'Estamos aqui,\ncontacte-nos!',
    it: 'Siamo qui,\ncontattaci!',
    de: 'Wir sind hier,\nkontaktieren Sie uns!',
    fr: 'Nous sommes là,\ncontactez-nous !',
    ar: 'نحن هنا،\nتواصل معنا!'
  };
  const bubbleText = bubbleTexts[LANG] || bubbleTexts.en;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'kst-sticky';
  btn.innerHTML = `
    <span class="kst-bubble" aria-hidden="true">${bubbleText.replace(/\n/g, '<br>')}</span>
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>
      <path d="M8.5 12h.01M12 12h.01M15.5 12h.01" stroke-width="2.6"/>
    </svg>
  `;
  btn.setAttribute('aria-label', text);
  btn.title = text;
  btn.addEventListener('click', () => startOrder(0, {}));
  document.body.append(btn);

  // Munculkan tombol dulu, lalu bubble muncul dari arah tombol (premium timing)
  setTimeout(() => {
    btn.classList.add('on');
    // Bubble muncul ~0.6s setelah tombol terlihat
    setTimeout(() => btn.classList.add('show-bubble'), 600);
  }, 800);

  // Sembunyikan bubble setelah 8 detik
  setTimeout(() => {
    btn.classList.remove('show-bubble');
  }, 10000);

  // Muncul lagi secara berkala (setiap ~25 detik) agar tetap menarik perhatian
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


/* Signature experience layer: bento storytelling + restrained parallax. */
(() => {
  const lang = (document.documentElement.lang || 'en').slice(0, 2);
  const copy = {
    id: {kicker:'Signature experiences', title:'Komodo, dirancang untuk diingat.', intro:'Detail kecil yang membuat perjalanan terasa tenang, personal, dan jauh dari paket wisata massal.', items:[['01 · Island icon','Padar sunrise','Pemandangan dramatis, tempo yang tidak terburu-buru.','padar.jpg'],['02 · Marine life','Manta waters','Laut jernih dan ruang untuk menikmati alam.','manta-waters.webp'],['03 · Local rhythm','Golden hour','Senja, pulau kecil, dan cerita dari pemandu lokal.','golden-hour.webp'],['04 · Warisan dunia UNESCO','Komodo National Park','Rumah bagi komodo liar, dengan pulau dan laut yang dilindungi.','komodo.jpg']]},
    en: {kicker:'Signature experiences', title:'Komodo, designed to be remembered.', intro:'The small details that make a journey feel calm, personal, and far from ordinary.', items:[['01 · Island icon','Padar sunrise','Dramatic views, at an unhurried pace.','padar.jpg'],['02 · Marine life','Manta waters','Clear seas and room to take it all in.','manta-waters.webp'],['03 · Local rhythm','Golden hour','Sunset, small islands, and local stories.','golden-hour.webp'],['04 · UNESCO World Heritage','Komodo National Park','Home of wild Komodo dragons, with protected islands and seas.','komodo.jpg']]},
    zh: {kicker:'Signature experiences', title:'值得记住的科莫多旅程。', intro:'让旅行更从容、更私密，也更远离千篇一律的细节。', items:[['01 · Island icon','Padar sunrise','不赶时间的壮丽景色。','padar.jpg'],['02 · Marine life','Manta waters','清澈海水与舒展的体验。','manta-waters.webp'],['03 · Local rhythm','Golden hour','日落、小岛与当地故事。','golden-hour.webp'],['04 · 联合国教科文组织世界遗产','科莫多国家公园','野生科莫多巨蜥的家园，岛屿与海域受到保护。','komodo.jpg']]},
    ms: {kicker:"Pengalaman istimewa", title:"Komodo, direka untuk diingati.", intro:"Perincian kecil yang menjadikan perjalanan tenang, peribadi, dan jauh daripada pelancongan massa.", items:[["01 · Ikon pulau","Matahari terbit Padar","Pemandangan dramatik, tempo yang tidak tergesa-gesa.","padar.jpg"],["02 · Kehidupan laut","Perairan manta","Laut jernih dan ruang untuk menikmati alam.","manta-waters.webp"],["03 · Irama tempatan","Waktu emas","Senja, pulau kecil, dan cerita daripada pemandu tempatan.","golden-hour.webp"],["04 · Warisan dunia UNESCO","Taman Nasional Komodo","Rumah bagi biawak Komodo liar, dengan pulau dan laut yang dilindungi.","komodo.jpg"]]},
    ru: {kicker:"Фирменные впечатления", title:"Комодо, созданный, чтобы его запомнили.", intro:"Мелочи, которые делают путешествие спокойным, личным и далеким от массового туризма.", items:[["01 · Символ острова","Рассвет на Падаре","Захватывающие виды, неспешный ритм.","padar.jpg"],["02 · Морская жизнь","Воды мант","Чистое море и простор, чтобы насладиться природой.","manta-waters.webp"],["03 · Местный ритм","Золотой час","Закат, маленькие острова и истории местных гидов.","golden-hour.webp"],["04 · Всемирное наследие ЮНЕСКО","Национальный парк Комодо","Дом для диких комодских варанов, с защищенными островами и морем.","komodo.jpg"]]},
    es: {kicker:"Experiencias exclusivas", title:"Komodo, diseñado para recordarse.", intro:"Los pequeños detalles que hacen que el viaje sea tranquilo, personal y lejos del turismo masivo.", items:[["01 · Icono de la isla","Amanecer en Padar","Vistas espectaculares, a un ritmo sin prisas.","padar.jpg"],["02 · Vida marina","Aguas de mantas","Mar cristalino y espacio para disfrutar de la naturaleza.","manta-waters.webp"],["03 · Ritmo local","Hora dorada","Atardecer, islas pequeñas e historias de los guías locales.","golden-hour.webp"],["04 · Patrimonio mundial UNESCO","Parque Nacional de Komodo","Hogar de los dragones de Komodo salvajes, con islas y mares protegidos.","komodo.jpg"]]},
    pt: {kicker:"Experiências marcantes", title:"Komodo, feito para ser lembrado.", intro:"Os pequenos detalhes que tornam a viagem tranquila, pessoal e longe do turismo de massa.", items:[["01 · Ícone da ilha","Nascer do sol em Padar","Vistas dramáticas, em ritmo sem pressa.","padar.jpg"],["02 · Vida marinha","Águas das raias manta","Mar limpo e espaço para aproveitar a natureza.","manta-waters.webp"],["03 · Ritmo local","Hora dourada","Pôr do sol, ilhas pequenas e histórias dos guias locais.","golden-hour.webp"],["04 · Patrimônio mundial UNESCO","Parque Nacional de Komodo","Lar dos dragões-de-komodo selvagens, com ilhas e mares protegidos.","komodo.jpg"]]},
    it: {kicker:"Esperienze da ricordare", title:"Komodo, pensato per essere ricordato.", intro:"I piccoli dettagli che rendono il viaggio tranquillo, personale e lontano dal turismo di massa.", items:[["01 · Icona dell’isola","Alba a Padar","Panorami mozzafiato, con un ritmo senza fretta.","padar.jpg"],["02 · Vita marina","Acque delle manta","Mare cristallino e spazio per godersi la natura.","manta-waters.webp"],["03 · Ritmo locale","Golden hour","Tramonto, isolette e racconti delle guide locali.","golden-hour.webp"],["04 · Patrimonio mondiale UNESCO","Parco Nazionale di Komodo","Casa dei draghi di Komodo selvatici, con isole e mari protetti.","komodo.jpg"]]},
    de: {kicker:"Besondere Erlebnisse", title:"Komodo, gemacht um in Erinnerung zu bleiben.", intro:"Die kleinen Details, die die Reise ruhig, persönlich und weit weg vom Massentourismus machen.", items:[["01 · Inselikone","Padar-Sonnenaufgang","Beeindruckende Aussichten, in einem Tempo ohne Eile.","padar.jpg"],["02 · Meeresleben","Manta-Gewässer","Klares Meer und Raum, die Natur zu genießen.","manta-waters.webp"],["03 · Lokaler Rhythmus","Golden Hour","Sonnenuntergang, kleine Inseln und Geschichten der lokalen Guides.","golden-hour.webp"],["04 · UNESCO-Welterbe","Komodo-Nationalpark","Heimat der wilden Komodowarane, mit geschützten Inseln und Meeren.","komodo.jpg"]]},
    fr: {kicker:"Expériences signature", title:"Komodo, conçu pour être gardé en mémoire.", intro:"Les petits détails qui rendent le voyage serein, personnel et loin du tourisme de masse.", items:[["01 · Icône de l’île","Lever de soleil à Padar","Panoramas spectaculaires, au rythme tranquille.","padar.jpg"],["02 · Vie marine","Eaux des raies manta","Mer cristalline et espace pour profiter de la nature.","manta-waters.webp"],["03 · Rythme local","Golden hour","Coucher de soleil, petites îles et récits des guides locaux.","golden-hour.webp"],["04 · Patrimoine mondial UNESCO","Parc national de Komodo","Territoire des dragons de Komodo sauvages, avec îles et mers protégées.","komodo.jpg"]]},
    ar: {kicker:"تجارب مميزة", title:"كومودو، صُمّم ليُتذكَّر.", intro:"التفاصيل الصغيرة التي تجعل الرحلة هادئة وشخصية وبعيدة عن السياحة الجماعية.", items:[["01 · أيقونة الجزيرة","شروق الشمس في بادار","إطلالات مذهلة وإيقاع هادئ بلا استعجال.","padar.jpg"],["02 · الحياة البحرية","مياه المانتا","بحر صافٍ ومساحة للاستمتاع بالطبيعة.","manta-waters.webp"],["03 · الإيقاع المحلي","الساعة الذهبية","غروب الشمس وجزر صغيرة وحكايات من المرشدين المحليين.","golden-hour.webp"],["04 · تراث عالمي لليونسكو","حديقة كومودو الوطنية","موطن تنين كومودو البري، مع جزر وبحار محمية.","komodo.jpg"]]}
  }[lang] || null;
  if (!copy || document.querySelector('.kst-bento')) return;

  /* Tombol & isi "blog" singkat: muncul saat kartu atau fotonya ditekan (urutan sama dengan copy.items) */
  const ui = {
    id: { more: 'Baca selengkapnya', close: 'Tutup' },
    en: { more: 'Read more', close: 'Close' },
    zh: { more: '查看详情', close: '关闭' },
    ms: { more: "Baca selanjutnya", close: "Tutup" },
    ru: { more: "Читать далее", close: "Закрыть" },
    es: { more: "Leer más", close: "Cerrar" },
    pt: { more: "Leia mais", close: "Fechar" },
    it: { more: "Leggi di più", close: "Chiudi" },
    de: { more: "Weiterlesen", close: "Schließen" },
    fr: { more: "Lire la suite", close: "Fermer" },
    ar: { more: "اقرأ المزيد", close: "إغلاق" }
  }[lang];
  const photoCaps = {
    id: ['Foto: Pulau Padar', 'Foto: Pari manta di Manta Point, Taman Nasional Komodo — Siharaditia / Wikimedia Commons, CC BY-SA 4.0', 'Foto: Golden hour di perairan Labuan Bajo', 'Foto: Komodo di alam liar'],
    en: ['Photo: Padar Island', 'Photo: Manta ray at Manta Point, Komodo National Park — Siharaditia / Wikimedia Commons, CC BY-SA 4.0', 'Photo: Golden hour in the waters of Labuan Bajo', 'Photo: Komodo dragon in the wild'],
    zh: ['照片：帕达尔岛', '照片：Manta Point 的蝠鲼，科莫多国家公园 — Siharaditia / Wikimedia Commons, CC BY-SA 4.0', '照片：拉布安巴焦海域的黄金时刻', '照片：野外的科莫多巨蜥'],
    ms: ["Foto: Pulau Padar","Foto: Pari manta di Manta Point, Taman Nasional Komodo — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","Foto: Golden hour di perairan Labuan Bajo","Foto: Komodo di alam liar"],
    ru: ["Фото: остров Падар","Фото: манта у Manta Point, национальный парк Комодо — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","Фото: золотой час в водах Лабуан-Баджо","Фото: комодский варан в дикой природе"],
    es: ["Foto: Isla Padar","Foto: Manta raya en Manta Point, Parque Nacional de Komodo — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","Foto: Hora dorada en las aguas de Labuan Bajo","Foto: Dragón de Komodo en libertad"],
    pt: ["Foto: Ilha Padar","Foto: Raia manta em Manta Point, Parque Nacional de Komodo — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","Foto: Hora dourada nas águas de Labuan Bajo","Foto: Dragão-de-komodo na natureza"],
    it: ["Foto: Isola di Padar","Foto: Manta a Manta Point, Parco Nazionale di Komodo — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","Foto: Golden hour nelle acque di Labuan Bajo","Foto: Drago di Komodo in natura"],
    de: ["Foto: Padar-Insel","Foto: Mantarochen bei Manta Point, Komodo-Nationalpark — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","Foto: Golden Hour in den Gewässern von Labuan Bajo","Foto: Komodowaran in freier Wildbahn"],
    fr: ["Photo : île de Padar","Photo : raie manta à Manta Point, parc national de Komodo — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","Photo : golden hour dans les eaux de Labuan Bajo","Photo : dragon de Komodo à l’état sauvage"],
    ar: ["صورة: جزيرة بادار","صورة: راي المانتا في Manta Point، حديقة كومودو الوطنية — Siharaditia / Wikimedia Commons, CC BY-SA 4.0","صورة: الساعة الذهبية في مياه لابوان باجو","صورة: تنين كومودو في البرية"]
  }[lang] || [];

  const detailPosts = {
    id: [
      { k: 'Ikon pulau · Blog perjalanan', t: 'Padar: pendakian singkat, pemandangan tiga teluk',
        p: ['Pulau Padar sering disebut sebagai salah satu pemandangan paling ikonik di Taman Nasional Komodo. Dari puncak bukitnya, tiga teluk berpasir dengan warna air yang berbeda terlihat dalam satu bingkai. Pendakiannya singkat, tetapi jalurnya menanjak dan berbatu, jadi sepatu yang nyaman sangat membantu.',
           'Waktu terbaik untuk mendaki adalah pagi hari, saat cahaya masih lembut dan belum terlalu panas. Cuaca bisa berubah, sehingga urutan kunjungan di hari itu dapat disesuaikan oleh pemandu.'],
        tips: ['Bawa air minum dan topi.', 'Gunakan sepatu yang nyaman untuk jalur berbatu.', 'Ikuti arahan pemandu selama di jalur pendakian.'] },
      { k: 'Kehidupan laut · Blog perjalanan', t: 'Manta waters: menikmati laut dengan bertanggung jawab',
        p: ['Perairan sekitar Manta Point dikenal sebagai tempat pari manta kerap melintas. Pari manta adalah satwa liar, jadi kemunculannya tidak pernah bisa dipastikan. Yang bisa dilakukan adalah datang dengan sabar, mengikuti arahan kru, dan menikmati laut yang jernih.',
           'Menjaga jarak dan tidak menyentuh satwa adalah bagian penting dari kunjungan. Dengan begitu, pari manta tetap nyaman dan ekosistemnya terjaga untuk pengunjung berikutnya.'],
        tips: ['Jangan menyentuh atau mengejar pari manta.', 'Gunakan pelampung atau rompi renang bila diperlukan.', 'Ikuti aturan kru di setiap titik snorkeling.'] },
      { k: 'Ritme lokal · Blog perjalanan', t: 'Golden hour: senja, pulau kecil, dan cerita pemandu',
        p: ['Saat matahari mulai turun, warna langit berubah dan pulau-pulau kecil di sekitar Labuan Bajo tampak lebih lembut. Inilah jam yang sering disebut golden hour, waktu yang pas untuk memotret atau sekadar duduk diam di atas kapal.',
           'Pemandu lokal biasanya punya cerita tentang pulau, laut, dan kehidupan nelayan di sekitarnya. Cerita-cerita itu membuat perjalanan terasa lebih personal daripada sekadar berpindah dari satu titik ke titik lain.'],
        tips: ['Bawa jaket tipis, angin laut bisa terasa dingin saat sore.', 'Isi daya kamera atau ponsel sebelum berangkat.', 'Bawa senter kecil untuk perjalanan pulang saat hari mulai gelap.'] },
      { k: 'Warisan dunia UNESCO · Informasi', t: 'Komodo National Park: rumah bagi kadal purba terbesar',
        p: ['Taman Nasional Komodo didirikan pada 1980 untuk melindungi komodo, kadal terbesar yang masih hidup di dunia. Kawasannya mencakup pulau-pulau besar dan kecil, serta perairan laut yang kaya akan terumbu karang dan biota laut.',
           'Taman ini masuk daftar Warisan Dunia UNESCO sejak 1991. Komodo kini berstatus terancam punah menurut IUCN, sehingga kunjungan yang tertib, didampingi ranger, dan tidak memberi makan satwa sangat penting.'],
        tips: ['Ikuti ranger dan jalur yang telah ditentukan.', 'Jangan memberi makan atau mendekati komodo.', 'Patuhi aturan area dan bawa kembali sampah Anda.'] }
    ],
    en: [
      { k: 'Island icon · Travel journal', t: 'Padar: a short climb, three bays in one frame',
        p: ['Padar Island is often named one of the most iconic views in Komodo National Park. From the top of its hill, three sandy bays with different water colours appear in a single frame. The climb is short but steep and rocky, so comfortable shoes help.',
           'The best time to hike is early morning, when the light is soft and before the heat. Weather can change, so your guide may adjust the order of stops that day.'],
        tips: ['Bring water and a hat.', 'Wear comfortable shoes for rocky paths.', 'Follow your guide on the trail.'] },
      { k: 'Marine life · Travel journal', t: 'Manta waters: enjoying the sea responsibly',
        p: ['The waters around Manta Point are known as a place where manta rays often pass by. Manta rays are wild animals, so their appearance can never be guaranteed. The best you can do is arrive patiently, follow the crew, and enjoy the clear sea.',
           'Keeping your distance and never touching the animals is an important part of the visit. That keeps the mantas comfortable and the ecosystem protected for future visitors.'],
        tips: ['Never touch or chase manta rays.', 'Use a life vest or buoyancy vest when needed.', 'Follow the crew’s rules at every snorkeling spot.'] },
      { k: 'Local rhythm · Travel journal', t: 'Golden hour: sunset, small islands, and guide stories',
        p: ['As the sun drops, the sky changes colour and the small islands around Labuan Bajo look softer. This is the hour often called golden hour, a good time for photos or simply sitting still on the boat.',
           'Local guides usually have stories about the islands, the sea, and the life of fishing communities nearby. Those stories make the trip feel more personal than simply moving from one stop to the next.'],
        tips: ['Bring a light jacket, as sea wind can feel cool in the evening.', 'Charge your camera or phone before departure.', 'Bring a small torch for the trip back as it gets dark.'] },
      { k: 'UNESCO World Heritage · Information', t: 'Komodo National Park: home of the largest living lizard',
        p: ['Komodo National Park was established in 1980 to protect the Komodo dragon, the largest lizard still living on Earth. The park covers large and small islands as well as marine waters rich in coral reefs and sea life.',
           'It has been a UNESCO World Heritage Site since 1991. The Komodo dragon is listed as endangered by the IUCN, so orderly visits with rangers and never feeding the animals matter a great deal.'],
        tips: ['Follow rangers and the marked trails.', 'Never feed or approach a Komodo dragon.', 'Respect area rules and take your rubbish with you.'] }
    ],
    zh: [
      { k: '岛屿地标 · 旅行笔记', t: '帕达尔岛：短途攀登，一框看见三个海湾',
        p: ['帕达尔岛常被视为科莫多国家公园最具代表性的风景之一。登上山顶，三个沙滩海湾与不同颜色的海水会同时映入眼帘。攀登路程不长，但坡度陡峭、路面多碎石，建议穿舒适的鞋子。',
           '最佳攀登时间是清晨，光线柔和，也不会太热。天气可能变化，向导可能会调整当天的停靠顺序。'],
        tips: ['携带饮用水和帽子。', '碎石路段请穿着舒适的鞋子。', '沿途请听从向导的指示。'] },
      { k: '海洋生物 · 旅行笔记', t: '魔鬼鱼海域：负责任地享受大海',
        p: ['蝠鲼点附近的海域是蝠鲼经常出没的地方。蝠鲼是野生动物，因此不能保证一定能见到。最好的方式是耐心等待，听从船员安排，欣赏清澈的海水。',
           '与动物保持距离、不触碰它们，是这次游览的重要部分。这样蝠鲼才会自在，海洋生态也能为之后的游客保留下来。'],
        tips: ['不要触摸或追逐蝠鲼。', '必要时请使用救生衣或浮力背心。', '在每个浮潜点遵守船员的规定。'] },
      { k: '当地节奏 · 旅行笔记', t: '黄金时刻：日落、小岛与向导的故事',
        p: ['夕阳西下时，天空颜色转变，拉布安巴焦周围的小岛显得更加柔和。这段时间常被称为黄金时刻，很适合拍照，或者安静地坐在船上。',
           '当地向导通常会讲述岛屿、海洋以及附近渔民生活的故事。这些故事让旅程比单纯地从一个地点到另一个地点更加个人化。'],
        tips: ['傍晚海风较凉，请带一件薄外套。', '出发前为相机或手机充满电。', '天色变暗时返程，请带一支小手电筒。'] },
      { k: '联合国教科文组织世界遗产 · 信息', t: '科莫多国家公园：世界上最大的蜥蜴之家',
        p: ['科莫多国家公园设立于1980年，旨在保护科莫多巨蜥，这是现存最大的蜥蜴。公园涵盖大小岛屿，以及富含珊瑚礁和海洋生物的海域。',
           '自1991年起，它被列入联合国教科文组织世界遗产名录。科莫多巨蜥在国际自然保护联盟名录中被列为濒危物种，因此有秩序地在护林员陪同下参观，并且不喂食动物，非常重要。'],
        tips: ['请跟随护林员及指定路线。', '不要喂食或靠近科莫多巨蜥。', '遵守区域规定，并将垃圾带离。'] }
    ],
    ms: [{ k: "Ikon pulau · Blog perjalanan", t: "Padar: pendakian ringkas, pemandangan tiga teluk", p: ["Pulau Padar sering disebut sebagai salah satu pemandangan paling ikonik di Taman Nasional Komodo. Dari puncak bukitnya, tiga teluk berpasir dengan warna air yang berbeza kelihatan dalam satu bingkai. Pendakiannya ringkas, tetapi laluannya curam dan berbatu, jadi kasut yang selesa sangat membantu.","Waktu terbaik untuk mendaki ialah awal pagi, ketika cahaya masih lembut dan belum terlalu panas. Cuaca boleh berubah, jadi urutan lawatan pada hari itu boleh diselaraskan oleh pemandu."], tips: ["Bawa air minuman dan topi.","Pakai kasut yang selesa untuk laluan berbatu.","Ikut arahan pemandu sepanjang laluan pendakian."] },{ k: "Kehidupan laut · Blog perjalanan", t: "Perairan manta: menikmati laut dengan bertanggungjawab", p: ["Perairan sekitar Manta Point dikenali sebagai tempat pari manta kerap melintas. Pari manta ialah satwa liar, jadi kemunculannya tidak pernah dapat dipastikan. Yang boleh dilakukan ialah datang dengan sabar, mengikuti arahan kru, dan menikmati laut yang jernih.","Menjaga jarak dan tidak menyentuh satwa adalah bahagian penting dalam lawatan. Dengan cara itu, pari manta kekal selesa dan ekosistemnya terpelihara untuk pengunjung seterusnya."], tips: ["Jangan menyentuh atau mengejar pari manta.","Gunakan jaket keselamatan atau vest apung jika perlu.","Ikut peraturan kru di setiap titik snorkeling."] },{ k: "Irama tempatan · Blog perjalanan", t: "Waktu emas: senja, pulau kecil, dan cerita pemandu", p: ["Apabila matahari mula turun, warna langit berubah dan pulau-pulau kecil di sekitar Labuan Bajo kelihatan lebih lembut. Inilah waktu yang sering disebut golden hour, saat yang sesuai untuk bergambar atau sekadar duduk diam di atas bot.","Pemandu tempatan biasanya mempunyai cerita tentang pulau, laut, dan kehidupan nelayan di sekitarnya. Cerita-cerita itu menjadikan perjalanan lebih peribadi daripada sekadar berpindah dari satu tempat ke tempat lain."], tips: ["Bawa jaket nipis, angin laut boleh terasa sejuk pada waktu petang.","Caj kamera atau telefon sebelum berlepas.","Bawa lampu suluh kecil untuk perjalanan pulang apabila hari semakin gelap."] },{ k: "Warisan dunia UNESCO · Maklumat", t: "Taman Nasional Komodo: rumah bagi biawak terbesar dunia", p: ["Taman Nasional Komodo ditubuhkan pada 1980 untuk melindungi biawak Komodo, kadal terbesar yang masih hidup di dunia. Kawasannya merangkumi pulau-pulau besar dan kecil, serta perairan laut yang kaya dengan terumbu karang dan hidupan laut.","Taman ini tersenarai sebagai Tapak Warisan Dunia UNESCO sejak 1991. Biawak Komodo kini berstatus terancam menurut IUCN, jadi lawatan yang teratur, diiringi renjer, dan tidak memberi makan kepada satwa adalah sangat penting."], tips: ["Ikut renjer dan laluan yang telah ditetapkan.","Jangan memberi makan atau mendekati biawak Komodo.","Patuhi peraturan kawasan dan bawa pulang sampah anda."] }],
    ru: [{ k: "Символ острова · Блог путешествий", t: "Падар: короткий подъем, три залива в одном кадре", p: ["Остров Падар часто называют одним из самых знаковых видов национального парка Комодо. С вершины холма видны три песчаных залива с водой разных оттенков в одном кадре. Подъем короткий, но крутой и каменистый, поэтому удобная обувь очень пригодится.","Лучшее время для подъема — раннее утро, когда свет мягкий и еще не жарко. Погода может меняться, поэтому гид может изменить порядок остановок в этот день."], tips: ["Возьмите воду и шляпу.","Наденьте удобную обувь для каменистых тропинок.","Следуйте за гидом по тропе."] },{ k: "Морская жизнь · Блог путешествий", t: "Воды мант: наслаждаемся морем ответственно", p: ["Воды вокруг Manta Point известны тем, что здесь часто проплывают манты. Манты — дикие животные, поэтому их появление никогда не гарантировано. Лучшее, что можно сделать, — терпеливо ждать, следовать указаниям экипажа и наслаждаться чистым морем.","Соблюдение дистанции и отказ от прикосновений к животным — важная часть поездки. Так мантам комфортно, а экосистема сохраняется для будущих гостей."], tips: ["Не трогайте и не преследуйте манты.","При необходимости используйте спасательный жилет или жилет плавучести.","Соблюдайте правила экипажа на каждой точке снорклинга."] },{ k: "Местный ритм · Блог путешествий", t: "Золотой час: закат, маленькие острова и истории гида", p: ["Когда солнце опускается, небо меняет цвет, а маленькие острова вокруг Лабуан-Баджо становятся мягче. Этот час часто называют золотым часом — прекрасное время для фотографий или просто тихого отдыха на лодке.","Местные гиды обычно знают истории об островах, море и жизни рыбаков. Эти истории делают поездку более личной, чем простое переезжание от одной точки к другой."], tips: ["Возьмите тонкую куртку: вечером на море может быть прохладно.","Зарядите камеру или телефон перед выходом.","Возьмите маленький фонарик для возвращения, когда стемнеет."] },{ k: "Всемирное наследие ЮНЕСКО · Информация", t: "Национальный парк Комодо: дом для крупнейших ящериц мира", p: ["Национальный парк Комодо основан в 1980 году для защиты комодских варанов — крупнейших ныне живущих ящериц. Территория включает большие и малые острова, а также морские воды, богатые коралловыми рифами и морской жизнью.","С 1991 года парк входит в список Всемирного наследия ЮНЕСКО. Комодский варан внесен МСОП в список видов, находящихся под угрозой, поэтому так важны организованные посещения в сопровождении рейнджеров и запрет на кормление животных."], tips: ["Следуйте за рейнджером и установленными маршрутами.","Не кормите и не подходите близко к комодским варанам.","Соблюдайте правила территории и уносите с собой мусор."] }],
    es: [{ k: "Icono de la isla · Blog de viaje", t: "Padar: subida corta, tres bahías en un solo encuadre", p: ["La isla Padar suele considerarse una de las vistas más emblemáticas del Parque Nacional de Komodo. Desde la cima de su colina, tres bahías de arena con aguas de colores distintos aparecen en una sola imagen. La subida es corta pero empinada y rocosa, así que unos zapatos cómodos ayudan mucho.","El mejor momento para subir es a primera hora de la mañana, cuando la luz es suave y aún no hace calor. El clima puede cambiar, así que el guía podría ajustar el orden de las paradas ese día."], tips: ["Lleva agua y un sombrero.","Usa calzado cómodo para los senderos rocosos.","Sigue a tu guía por el sendero."] },{ k: "Vida marina · Blog de viaje", t: "Aguas de mantas: disfrutar del mar con responsabilidad", p: ["Las aguas alrededor de Manta Point son conocidas por ser un lugar donde las mantas pasan con frecuencia. Las mantas son animales salvajes, así que su aparición nunca está garantizada. Lo mejor que puedes hacer es llegar con paciencia, seguir las indicaciones de la tripulación y disfrutar del mar cristalino.","Mantener la distancia y nunca tocar a los animales es una parte importante de la visita. Así las mantas se sienten cómodas y el ecosistema se conserva para los próximos visitantes."], tips: ["Nunca toques ni persigas a las mantas.","Usa chaleco salvavidas o de flotación si es necesario.","Respeta las normas de la tripulación en cada punto de snorkel."] },{ k: "Ritmo local · Blog de viaje", t: "Hora dorada: atardecer, islas pequeñas e historias del guía", p: ["Cuando el sol empieza a bajar, el cielo cambia de color y las pequeñas islas alrededor de Labuan Bajo se ven más suaves. Esta hora suele llamarse hora dorada, un momento ideal para fotografiar o simplemente sentarse tranquilo en el barco.","Los guías locales suelen tener historias sobre las islas, el mar y la vida de los pescadores de la zona. Esas historias hacen el viaje más personal que simplemente pasar de un punto a otro."], tips: ["Lleva una chaqueta ligera, el viento del mar puede ser frío por la tarde.","Carga la cámara o el teléfono antes de salir.","Lleva una linterna pequeña para el regreso cuando oscurezca."] },{ k: "Patrimonio mundial UNESCO · Información", t: "Parque Nacional de Komodo: hogar del lagarto más grande del mundo", p: ["El Parque Nacional de Komodo se creó en 1980 para proteger al dragón de Komodo, el lagarto más grande que existe hoy. Su territorio abarca islas grandes y pequeñas, así como aguas marinas ricas en arrecifes de coral y vida marina.","Desde 1991 el parque figura en la lista del Patrimonio Mundial de la UNESCO. El dragón de Komodo está catalogado como en peligro por la UICN, por eso es tan importante visitar de forma ordenada, acompañado de guardaparques, y no alimentar a los animales."], tips: ["Sigue a los guardaparques y los senderos establecidos.","No alimentes ni te acerques a los dragones de Komodo.","Respeta las normas del área y lleva tu basura de vuelta."] }],
    pt: [{ k: "Ícone da ilha · Blog de viagem", t: "Padar: uma subida curta, três baías em um só enquadramento", p: ["A Ilha Padar é frequentemente citada como uma das vistas mais icônicas do Parque Nacional de Komodo. Do topo de seu morro, três baías de areia com cores de água diferentes aparecem em um só enquadramento. A subida é curta, mas íngreme e rochosa, então sapatos confortáveis ajudam muito.","O melhor horário para subir é de manhã cedo, quando a luz é suave e ainda não está quente. O tempo pode mudar, então o guia pode ajustar a ordem das paradas naquele dia."], tips: ["Leve água e um chapéu.","Use calçados confortáveis para trilhas rochosas.","Siga o guia pela trilha."] },{ k: "Vida marinha · Blog de viagem", t: "Águas das raias manta: aproveitar o mar com responsabilidade", p: ["As águas ao redor de Manta Point são conhecidas por serem um lugar onde as raias manta costumam passar. As raias são animais selvagens, então sua aparição nunca pode ser garantida. O melhor que você pode fazer é chegar com paciência, seguir a tripulação e aproveitar o mar cristalino.","Manter distância e nunca tocar nos animais é uma parte importante da visita. Assim as raias ficam tranquilas e o ecossistema é preservado para os próximos visitantes."], tips: ["Nunca toque nem persiga as raias manta.","Use colete salva-vidas ou de flutuação quando necessário.","Siga as regras da tripulação em cada ponto de snorkel."] },{ k: "Ritmo local · Blog de viagem", t: "Hora dourada: pôr do sol, ilhas pequenas e histórias do guia", p: ["Quando o sol começa a descer, o céu muda de cor e as ilhas pequenas ao redor de Labuan Bajo ficam mais suaves. Essa hora é frequentemente chamada de hora dourada, um momento ideal para fotos ou simplesmente para ficar sentado em silêncio no barco.","Os guias locais costumam ter histórias sobre as ilhas, o mar e a vida dos pescadores da região. Essas histórias tornam a viagem mais pessoal do que apenas ir de um ponto a outro."], tips: ["Leve uma jaqueta leve, o vento do mar pode esfriar à tarde.","Carregue a câmera ou o celular antes de sair.","Leve uma lanterna pequena para a volta quando escurecer."] },{ k: "Patrimônio mundial UNESCO · Informações", t: "Parque Nacional de Komodo: lar do maior lagarto do mundo", p: ["O Parque Nacional de Komodo foi criado em 1980 para proteger o dragão-de-komodo, o maior lagarto vivo do mundo. Sua área inclui ilhas grandes e pequenas, além de águas marinhas ricas em recifes de coral e vida marinha.","Desde 1991 o parque faz parte da lista do Patrimônio Mundial da UNESCO. O dragão-de-komodo está classificado como ameaçado pela IUCN, por isso visitas organizadas, acompanhadas por rangers, e a proibição de alimentar os animais são tão importantes."], tips: ["Siga os rangers e as trilhas definidas.","Não alimente nem se aproxime dos dragões-de-komodo.","Respeite as regras da área e leve seu lixo de volta."] }],
    it: [{ k: "Icona dell’isola · Blog di viaggio", t: "Padar: una breve salita, tre baie in un’unica inquadratura", p: ["L’isola di Padar è spesso considerata uno dei panorami più iconici del Parco Nazionale di Komodo. Dalla cima della collina si vedono tre baie di sabbia con acque di colori diversi in un’unica inquadratura. La salita è breve ma ripida e rocciosa, quindi delle scarpe comode aiutano molto.","Il momento migliore per salire è il primo mattino, quando la luce è morbida e non fa ancora caldo. Il tempo può cambiare, quindi la guida potrebbe modificare l’ordine delle soste in quel giorno."], tips: ["Porta acqua e un cappello.","Indossa scarpe comode per i sentieri rocciosi.","Segui la guida lungo il sentiero."] },{ k: "Vita marina · Blog di viaggio", t: "Acque delle manta: godersi il mare con responsabilità", p: ["Le acque intorno a Manta Point sono note come luogo in cui le manta passano spesso. Le manta sono animali selvatici, quindi la loro presenza non può mai essere garantita. Il meglio che si può fare è arrivare con pazienza, seguire l’equipaggio e godersi il mare cristallino.","Mantenere le distanze e non toccare mai gli animali è una parte importante della visita. In questo modo le manta restano tranquille e l’ecosistema si conserva per i visitatori futuri."], tips: ["Non toccare né inseguire le manta.","Usa un giubbotto di salvataggio o di galleggiamento quando necessario.","Rispetta le regole dell’equipaggio in ogni punto di snorkeling."] },{ k: "Ritmo locale · Blog di viaggio", t: "Golden hour: tramonto, isolette e racconti della guida", p: ["Quando il sole scende, il cielo cambia colore e le piccole isole intorno a Labuan Bajo appaiono più morbide. Quest’ora è spesso chiamata golden hour, il momento ideale per fotografare o semplicemente restare seduti in silenzio sulla barca.","Le guide locali di solito hanno storie su isole, mare e vita dei pescatori della zona. Questi racconti rendono il viaggio più personale del semplice spostarsi da un punto all’altro."], tips: ["Porta una giacca leggera, nel pomeriggio il vento del mare può essere fresco.","Carica la fotocamera o il telefono prima di partire.","Porta una piccola torcia per il ritorno quando si fa buio."] },{ k: "Patrimonio mondiale UNESCO · Informazioni", t: "Parco Nazionale di Komodo: casa della lucertola più grande del mondo", p: ["Il Parco Nazionale di Komodo è stato istituito nel 1980 per proteggere il drago di Komodo, la lucertola più grande ancora in vita. Il territorio comprende isole grandi e piccole, oltre a mari ricchi di barriere coralline e vita marina.","Dal 1991 il parco è iscritto nella lista del Patrimonio Mondiale UNESCO. Il drago di Komodo è classificato come in pericolo dall’IUCN, quindi è molto importante visitare in modo ordinato, accompagnati dai ranger, e non dare da mangiare agli animali."], tips: ["Segui i ranger e i percorsi stabiliti.","Non dare da mangiare né avvicinarti ai draghi di Komodo.","Rispetta le regole dell’area e riporta indietro i tuoi rifiuti."] }],
    de: [{ k: "Inselikone · Reiseblog", t: "Padar: ein kurzer Aufstieg, drei Buchten in einem Bild", p: ["Die Insel Padar gilt oft als eine der ikonischsten Aussichten im Komodo-Nationalpark. Vom Gipfel des Hügels aus sind drei Sandbuchten mit unterschiedlich gefärbtem Wasser in einem einzigen Bild zu sehen. Der Aufstieg ist kurz, aber steil und felsig, daher helfen bequeme Schuhe sehr.","Die beste Zeit zum Wandern ist früh am Morgen, wenn das Licht weich ist und es noch nicht heiß ist. Das Wetter kann sich ändern, daher passt der Guide die Reihenfolge der Stopps an diesem Tag gegebenenfalls an."], tips: ["Bring Wasser und einen Hut mit.","Trag bequeme Schuhe für felsige Wege.","Folge deinem Guide auf dem Weg."] },{ k: "Meeresleben · Reiseblog", t: "Manta-Gewässer: das Meer verantwortungsvoll genießen", p: ["Die Gewässer rund um Manta Point sind dafür bekannt, dass dort oft Mantarochen vorbeiziehen. Mantarochen sind Wildtiere, daher kann ihr Erscheinen nie garantiert werden. Das Beste, was du tun kannst, ist geduldig zu kommen, der Crew zu folgen und das klare Meer zu genießen.","Abstand zu halten und die Tiere niemals zu berühren, ist ein wichtiger Teil des Besuchs. So fühlen sich die Mantas wohl und das Ökosystem bleibt für künftige Besucher geschützt."], tips: ["Mantarochen niemals berühren oder verfolgen.","Bei Bedarf eine Schwimmweste oder einen Auftriebsanzug tragen.","An jedem Schnorchelplatz die Regeln der Crew befolgen."] },{ k: "Lokaler Rhythmus · Reiseblog", t: "Golden Hour: Sonnenuntergang, kleine Inseln und Guide-Geschichten", p: ["Wenn die Sonne sinkt, verändert sich die Farbe des Himmels und die kleinen Inseln rund um Labuan Bajo wirken weicher. Diese Stunde wird oft Golden Hour genannt, eine gute Zeit für Fotos oder einfach zum stillen Sitzen auf dem Boot.","Lokale Guides haben meist Geschichten über die Inseln, das Meer und das Leben der Fischer in der Umgebung. Diese Geschichten machen die Reise persönlicher, als nur von einem Punkt zum nächsten zu fahren."], tips: ["Eine dünne Jacke mitnehmen, der Seewind kann am Nachmittag kühl sein.","Kamera oder Handy vor der Abfahrt aufladen.","Eine kleine Taschenlampe für die Rückfahrt mitnehmen, wenn es dunkel wird."] },{ k: "UNESCO-Welterbe · Information", t: "Komodo-Nationalpark: Heimat der größten Echse der Welt", p: ["Der Komodo-Nationalpark wurde 1980 gegründet, um den Komodowaran zu schützen, die größte heute lebende Echse. Das Gebiet umfasst große und kleine Inseln sowie Meeresgewässer mit reichen Korallenriffen und Meereslebewesen.","Seit 1991 gehört der Park zum UNESCO-Welterbe. Der Komodowaran gilt laut IUCN als gefährdet, daher sind geordnete Besuche in Begleitung von Rangern und das Verbot, die Tiere zu füttern, sehr wichtig."], tips: ["Folge den Rangern und den festgelegten Wegen.","Komodowarane nicht füttern und nicht zu nah herangehen.","Die Regeln des Gebiets beachten und den eigenen Müll wieder mitnehmen."] }],
    fr: [{ k: "Icône de l’île · Carnet de voyage", t: "Padar : une courte montée, trois baies dans un seul cadre", p: ["L’île de Padar est souvent citée comme l’une des vues les plus emblématiques du parc national de Komodo. Depuis le sommet de sa colline, trois baies de sable aux couleurs d’eau différentes apparaissent dans un seul cadre. La montée est courte mais raide et rocailleuse, donc de bonnes chaussures aident beaucoup.","Le meilleur moment pour monter est tôt le matin, quand la lumière est douce et qu’il ne fait pas encore chaud. La météo peut changer, donc le guide peut ajuster l’ordre des arrêts ce jour-là."], tips: ["Prenez de l’eau et un chapeau.","Portez des chaussures confortables pour les sentiers rocheux.","Suivez votre guide sur le sentier."] },{ k: "Vie marine · Carnet de voyage", t: "Eaux des raies manta : profiter de la mer en toute responsabilité", p: ["Les eaux autour de Manta Point sont connues comme un lieu où les raies manta passent souvent. Ce sont des animaux sauvages, donc leur présence ne peut jamais être garantie. Le mieux est d’arriver avec patience, de suivre l’équipage et de profiter de la mer cristalline.","Garder ses distances et ne jamais toucher les animaux fait partie intégrante de la visite. Cela permet aux mantas de rester sereines et protège l’écosystème pour les futurs visiteurs."], tips: ["Ne jamais toucher ni poursuivre les raies manta.","Utilisez un gilet de sauvetage ou de flottaison si nécessaire.","Respectez les consignes de l’équipage à chaque point de snorkeling."] },{ k: "Rythme local · Carnet de voyage", t: "Golden hour : coucher de soleil, petites îles et récits du guide", p: ["Quand le soleil descend, le ciel change de couleur et les petites îles autour de Labuan Bajo paraissent plus douces. Cette heure est souvent appelée golden hour, un moment idéal pour photographier ou simplement rester assis sur le bateau.","Les guides locaux racontent souvent des histoires sur les îles, la mer et la vie des pêcheurs de la région. Ces récits rendent le voyage plus personnel qu’un simple trajet d’un point à un autre."], tips: ["Prenez une veste légère, le vent marin peut être frais en fin de journée.","Chargez votre appareil photo ou votre téléphone avant de partir.","Prenez une petite lampe pour le retour quand la nuit tombe."] },{ k: "Patrimoine mondial UNESCO · Informations", t: "Parc national de Komodo : le royaume du plus grand lézard du monde", p: ["Le parc national de Komodo a été créé en 1980 pour protéger le dragon de Komodo, le plus grand lézard vivant. Son territoire comprend de grandes et petites îles, ainsi que des eaux marines riches en récifs coralliens et en vie marine.","Le parc est inscrit au patrimoine mondial de l’UNESCO depuis 1991. Le dragon de Komodo est classé espèce menacée par l’UICN, c’est pourquoi des visites organisées, accompagnées de rangers, et l’interdiction de nourrir les animaux sont essentielles."], tips: ["Suivez les rangers et les sentiers définis.","Ne nourrissez pas les dragons de Komodo et ne vous approchez pas d’eux.","Respectez les règles de la zone et remportez vos déchets."] }],
    ar: [{ k: "أيقونة الجزيرة · مدونة رحلات", t: "بادار: صعود قصير وثلاثة خلجان في إطار واحد", p: ["تُعدّ جزيرة بادار من أشهر المشاهد في حديقة كومودو الوطنية. من قمة تلّها تظهر ثلاثة خلجان رملية بألوان مياه مختلفة في إطار واحد. الصعود قصير لكنه شديد الانحدار وصخري، لذلك تساعد الأحذية المريحة كثيراً.","أفضل وقت للصعود هو الصباح الباكر، حين يكون الضوء ناعماً ولم يشتد الحر بعد. قد يتغير الطقس، لذلك قد يعدّل المرشد ترتيب المحطات في ذلك اليوم."], tips: ["احمل ماءً وقبعة.","ارتدِ حذاءً مريحاً للمسارات الصخرية.","اتبع المرشد على الطريق."] },{ k: "الحياة البحرية · مدونة رحلات", t: "مياه المانتا: الاستمتاع بالبحر بمسؤولية", p: ["تُعرف المياه حول Manta Point بأنها مكان تمرّ به أسماك المانتا كثيراً. أسماك المانتا حيوانات برية، لذلك لا يمكن ضمان ظهورها أبداً. أفضل ما يمكنك فعله هو القدوم بصبر واتباع توجيهات الطاقم والاستمتاع بالبحر الصافي.","الحفاظ على المسافة وعدم لمس الحيوانات جزء مهم من الزيارة، فذلك يبقي المانتا مرتاحة ويحمي النظام البيئي للزوار القادمين."], tips: ["لا تلمس المانتا ولا تطاردها أبداً.","استخدم سترة نجاة أو سترة طفو عند الحاجة.","اتبع تعليمات الطاقم في كل نقطة للغوص بالقناع."] },{ k: "الإيقاع المحلي · مدونة رحلات", t: "الساعة الذهبية: غروب الشمس وجزر صغيرة وحكايات المرشد", p: ["مع انخفاض الشمس يتغير لون السماء وتبدو الجزر الصغيرة حول لابوان باجو أكثر نعومة. تُسمّى هذه الساعة غالباً الساعة الذهبية، وهي وقت مثالي للتصوير أو للجلوس بهدوء على القارب.","عادةً ما يملك المرشدون المحليون حكايات عن الجزر والبحر وحياة الصيادين في المنطقة. هذه الحكايات تجعل الرحلة أكثر خصوصية من مجرد الانتقال من نقطة إلى أخرى."], tips: ["احمل سترة خفيفة، فقد يكون نسيم البحر بارداً في المساء.","اشحن الكاميرا أو الهاتف قبل الانطلاق.","احمل مصباحاً صغيراً للعودة عندما يحلّ الظلام."] },{ k: "تراث عالمي لليونسكو · معلومات", t: "حديقة كومودو الوطنية: موطن أكبر سحلية في العالم", p: ["أُنشئت حديقة كومودو الوطنية عام 1980 لحماية تنين كومودو، وهو أكبر سحلية حية في العالم. تشمل المنطقة جزراً كبيرة وصغيرة، إضافة إلى مياه بحرية غنية بالشعاب المرجانية والحياة البحرية.","منذ عام 1991 والحديقة مُدرجة ضمن قائمة التراث العالمي لليونسكو. وتُصنّف هيئة الاتحاد الدولي لحفظ الطبيعة تنين كومودو ضمن الأنواع المهددة، لذلك فإن الزيارات المنظمة برفقة الحراس وعدم إطعام الحيوانات أمر بالغ الأهمية."], tips: ["اتبع الحراس والمسارات المحددة.","لا تُطعم تنين كومودو ولا تقترب منه.","التزم بقواعد المنطقة واحمل نفاياتك معك."] }]
  }[lang];

  /* Judul kartu disamakan dengan judul blog di dalam dialog */
  copy.items.forEach((item, i) => { if (detailPosts[i]) item[1] = detailPosts[i].t; });

  const section = document.createElement('section');
  section.className = 'kst-bento';
  section.id = 'experiences';
  section.innerHTML = `<div class="wrap"><div class="kst-bento-head"><div><div class="eyebrow">${copy.kicker}</div><h2>${copy.title}</h2></div><p>${copy.intro}</p></div><div class="kst-bento-grid">${copy.items.map((item, i) => `<article class="kst-bento-item" data-i="${i}" role="button" tabindex="0" aria-haspopup="dialog" style="--bento-image:url('${item[3]}')"><div class="kst-bento-copy"><small>${item[0]}</small><h3>${item[1]}</h3><p>${item[2]}</p><span class="kst-bento-more">${ui.more} →</span></div></article>`).join('')}</div><p style="margin-top:20px"><span class="kst-bento-stamp"><i></i>${lang === 'id' ? 'Small groups · Local crew · Written confirmation' : 'Small groups · Local crew · Written confirmation'}</span></p></div>`;
  const anchor = document.querySelector('#cara') || document.querySelector('#rute');
  if (anchor) anchor.parentNode.insertBefore(section, anchor);

  /* Klik foto/kartu (atau Enter) membuka artikel singkat dalam dialog */
  const dlg = document.createElement('dialog');
  dlg.className = 'kst-dlg';
  dlg.setAttribute('aria-labelledby', 'kst-dlg-title');
  document.body.append(dlg);
  const showPost = i => {
    const d = detailPosts[i];
    if (!d) return;
    const cap = photoCaps[i] || '';
    const img = copy.items[i] && copy.items[i][3];
    const figHtml = img ? `<figure class="kst-dlg-fig"><img src="${img}" alt="${cap}" loading="lazy"><figcaption>${cap}</figcaption></figure><hr>` : '';
    dlg.innerHTML = `<div class="kst-dlg-in"><button type="button" class="kst-dlg-x" aria-label="${ui.close}">×</button><small>${d.k}</small><h3 id="kst-dlg-title">${d.t}</h3>${figHtml}${d.p.map(x => `<p>${x}</p>`).join('')}<ul>${d.tips.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
    dlg.querySelector('.kst-dlg-x').addEventListener('click', () => dlg.close());
    /* Tombol pesan (dan WeChat di halaman China) ditampilkan juga di dalam dialog agar tetap terlihat */
    const sticky = document.querySelector('.kst-sticky');
    if (sticky) {
      const c = sticky.cloneNode(true);
      c.classList.add('kst-sticky-dlg');
      c.addEventListener('click', () => sticky.click());
      dlg.append(c);
    }
    const wx = document.querySelector('.wx-fab'), wxPop = document.getElementById('wx-pop');
    if (wx && wxPop) {
      const p = wxPop.cloneNode(true);
      p.removeAttribute('id');
      p.classList.add('wx-pop-dlg');
      const c = wx.cloneNode(true);
      c.classList.add('wx-fab-dlg');
      c.setAttribute('aria-expanded', 'false');
      c.addEventListener('click', () => {
        const o = p.classList.toggle('open');
        c.setAttribute('aria-expanded', String(o));
      });
      dlg.append(p, c);
    }
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
  };
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  section.querySelectorAll('.kst-bento-item').forEach(el => {
    el.addEventListener('click', () => showPost(+el.dataset.i));
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showPost(+el.dataset.i); }
    });
  });

  // Mouse depth on desktop, disabled on touch and reduced-motion devices.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = document.querySelector('.hero');
  if (hero && matchMedia('(pointer:fine)').matches) {
    hero.addEventListener('pointermove', e => {
      const x = (e.clientX / innerWidth - .5) * 2;
      const y = (e.clientY / innerHeight - .5) * 2;
      hero.style.setProperty('--hero-shift', `${Math.round(y * -5)}px`);
      hero.style.setProperty('--hero-tilt', `${x * .5}deg`);
    }, {passive:true});
    hero.addEventListener('pointerleave', () => hero.style.setProperty('--hero-shift', '0px'), {passive:true});
  }

  document.querySelectorAll('.kst-bento-item').forEach(card => {
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const rx = ((e.clientY - r.top) / r.height - .5) * -3;
      const ry = ((e.clientX - r.left) / r.width - .5) * 3;
      card.style.transform = `translateY(-7px) perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    }, {passive:true});
    card.addEventListener('pointerleave', () => card.style.removeProperty('transform'), {passive:true});
  });
})();

/* WeChat: QR di footer semua halaman; tombol mengambang khusus halaman Mandarin */
(() => {
  const lang = (document.documentElement.lang || 'en').slice(0, 2);
  const text = {
    id: ['WeChat', 'Pindai QR untuk menambahkan saya di WeChat'],
    en: ['WeChat', 'Scan the QR code to add me on WeChat'],
    zh: ['微信', '扫码添加微信'],
    ms: ['WeChat', 'Imbas kod QR untuk menambah saya di WeChat'],
    ru: ['WeChat', 'Отсканируйте QR-код, чтобы добавить меня в WeChat'],
    es: ['WeChat', 'Escanea el código QR para añadirme en WeChat'],
    pt: ['WeChat', 'Escaneie o QR code para me adicionar no WeChat'],
    it: ['WeChat', 'Scansiona il codice QR per aggiungermi su WeChat'],
    de: ['WeChat', 'QR-Code scannen, um mich bei WeChat hinzuzufügen'],
    fr: ['WeChat', 'Scannez le QR code pour m’ajouter sur WeChat'],
    ar: ['WeChat', 'امسح رمز QR لإضافتي على WeChat']
  }[lang] || ['WeChat', 'Scan the QR code to add me on WeChat'];
  const [title, hint] = text;
  const name = '科莫多船游-达尔文';

  const info = document.querySelector('#contact-info');
  if (info && !document.querySelector('.wechat-contact')) {
    const box = document.createElement('div');
    box.className = 'wechat-contact';
    box.innerHTML = `<p><b>${title}</b><br>${name}</p><img src="wechat-qr.png" alt="WeChat QR: ${name}" width="132" height="132" loading="lazy"><small>${hint}</small>`;
    info.append(box);
  }

  if (lang === 'zh' && !document.querySelector('.wx-fab')) {
    const pop = document.createElement('div');
    pop.className = 'wx-pop';
    pop.id = 'wx-pop';
    pop.innerHTML = `<img src="wechat-qr.png" alt="微信二维码" width="180" height="180"><p>${name}</p>`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wx-fab';
    btn.setAttribute('aria-label', '微信');
    btn.setAttribute('aria-controls', 'wx-pop');
    btn.setAttribute('aria-expanded', 'false');
    btn.textContent = '微信';
    btn.addEventListener('click', () => {
      const open = pop.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
    document.body.append(pop, btn);
  }
})();

/* ===== Peta rute (Leaflet + OpenStreetMap), animasi titik sampai akhir perjalanan ===== */
(function(){
  var HARBOUR = [-8.4848,119.8780];
  var COORDS = {
    0: [[-8.6490,119.5833],[-8.6012,119.5198],[-8.5725,119.5021],[-8.5471,119.6367],[-8.5305,119.6693],[-8.5139,119.7019]],
    1: [[-8.5475,119.8147],[-8.5688,119.8084],[-8.6136,119.4861],[-8.4848,119.8780]],
    3: [[-8.4794,119.8992],[-8.4337,119.9636],[-8.4965,119.8877],[-8.4634,119.8756]]
  };
  function hav(a,b){var R=6371,t=Math.PI/180,dLa=(b.lat-a.lat)*t,dLo=(b.lng-a.lng)*t;
    var x=Math.sin(dLa/2)*Math.sin(dLa/2)+Math.cos(a.lat*t)*Math.cos(b.lat*t)*Math.sin(dLo/2)*Math.sin(dLo/2);
    return 2*R*Math.asin(Math.sqrt(x));}
  function loadLeaflet(cb){
    if(window.L){cb();return;}
    if(!document.querySelector('link[data-kst-leaflet]')){
      var l=document.createElement('link');l.rel='stylesheet';l.href='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';l.setAttribute('data-kst-leaflet','');document.head.appendChild(l);
    }
    var s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';s.onload=cb;document.head.appendChild(s);
  }
  function animateDot(latlngs, dot){
    var segs=[],total=0,i;
    for(i=1;i<latlngs.length;i++){var d=hav(latlngs[i-1],latlngs[i]);segs.push(d);total+=d;}
    var dur=Math.max(6000,latlngs.length*2000),t0=null;
    function step(ts){
      if(t0===null)t0=ts;
      var p=Math.min(1,(ts-t0)/dur),target=p*total,acc=0;
      for(var k=0;k<segs.length;k++){
        if(acc+segs[k]>=target||k===segs.length-1){
          var f=segs[k]?(target-acc)/segs[k]:1;f=Math.max(0,Math.min(1,f));
          var a=latlngs[k],b=latlngs[k+1];
          dot.setLatLng([a.lat+(b.lat-a.lat)*f,a.lng+(b.lng-a.lng)*f]);
          break;
        }
        acc+=segs[k];
      }
      if(p>=1){t0=null;}
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function buildRouteMap(slide, idx){
    var ol=slide.querySelector('ol.stops');
    if(!ol||!COORDS[idx])return;
    var wrap=document.createElement('div');wrap.className='kst-map-wrap';
    var box=document.createElement('div');box.className='kst-map';box.setAttribute('role','img');
    wrap.appendChild(box);
    ol.parentNode.insertBefore(wrap,ol.nextSibling);
    var names=[].map.call(ol.querySelectorAll('li h3'),function(h){return h.textContent;});
    var started=false;
    function init(){
      var stops=COORDS[idx];
      var pts=[HARBOUR].concat(stops);
      var map=L.map(box,{scrollWheelZoom:false,zoomControl:true});
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap'}).addTo(map);
      var ll=pts.map(function(p){return L.latLng(p[0],p[1]);});
      L.polyline(ll,{color:'#ffffff',weight:9,opacity:.9}).addTo(map);
      L.polyline(ll,{color:'#1a73e8',weight:5,opacity:.95}).addTo(map);
      ll.forEach(function(p,i){
        if(i===0){return;}
        L.marker(p,{icon:L.divIcon({className:'kst-pin-wrap',html:'<div class="kst-pin"><span>'+i+'</span></div>',iconSize:[28,36],iconAnchor:[14,34]})})
          .bindPopup(names[i-1]||'').addTo(map);
      });
      map.fitBounds(L.latLngBounds(ll),{padding:[34,34]});
      var dot=L.circleMarker(ll[0],{radius:8,color:'#fff',weight:3,fillColor:'#ff622e',fillOpacity:1}).addTo(map);
      animateDot(ll,dot);
      box._leafletMap=map;
    }
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(!en.isIntersecting)return;
        if(!started){started=true;loadLeaflet(function(){init();});}
        else if(box._leafletMap){box._leafletMap.invalidateSize();}
      });
    },{threshold:.2});
    io.observe(box);
  }
  function start(){
    var slides=document.querySelectorAll('.route-slide');
    [].forEach.call(slides,function(s,i){buildRouteMap(s,i);});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
