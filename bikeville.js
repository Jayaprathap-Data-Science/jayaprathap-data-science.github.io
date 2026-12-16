/* Scroll engine for the one-page build.
   One clock: a single rAF loop drives the scroll lerp, the parallax and the type.
   One ease: cubic-bezier(.16,1,.3,1) lives in CSS as --ease.
   Sections that leave the viewport are marked asleep, and their loops stop. */
(() => {
  /* Section names are the shop's, not borrowed marketing: the shop, the bay, the man,
     the works he does, the floor, the name board, and how to reach it. */
  const SECTIONS = [
    ['shop', 'Shop', 'ஒர்க்ஷாப்'], ['years', '35 Years', '35 ஆண்டுகள்'],
    ['works', 'Works', 'சர்வீஸ்'], ['floor', 'Floor', 'பணித்தளம்'],
    ['contact', 'Contact', 'தொடர்பு']
  ];
  /* Every word below is his: the twelve works and the no-puncture note from content.js,
     the address and the phone. Nothing is written for him. */
  const WORKS = ['General service', 'Engine repair and overhaul', 'Oil and filter change',
    'Brake service', 'Clutch and gearbox', 'Chain and sprocket', 'Tyres and tubes',
    'Wheel alignment and spokes', 'Suspension', 'Electrical, wiring and battery',
    'Painting and denting', 'Water wash'];
  const EYEBROW = {
    shop: 'The Shop', bay: 'In the Bay', years: '35 Years', works: 'The Works',
    floor: 'The Floor', board: 'The Board', contact: 'Contact'
  };
  const COPY = {
    shop:    { h: 'THE ROAD TO OUR WORKSHOP.', p: 'Gandhi Nagar Road, Kunnathur. Thirty five years of bikes, one workshop.' },
    bay:     { h: 'IN THE BAY', p: 'Every bike work for every bike. No puncture work.' },
    years:   { h: '35 YEARS.', p: 'Every bike. Every family.', plate: 'assets/appa-figure.jpg', mode: 'card', pw: 'clamp(220px,26vw,420px)' },
    works:   { h: 'THE WORKS', p: '' },
    floor:   { h: 'THE FLOOR', p: '', plate: 'assets/plate-floor.jpg', mode: 'key' },
    board:   { h: 'THE BOARD', p: '', plate: 'assets/logo-mark-light.png', mode: 'mark', pw: 'clamp(240px,40vw,620px)' },
    contact: { h: 'CONTACT', p: 'Gandhi Nagar Road, Kunnathur - 638103' }
  };
  const pad = n => String(n).padStart(2, '0');
  const WA = 'https://wa.me/919842703886?text=' + encodeURIComponent('Enquiry from the website');
  const TEL = 'tel:+919842703886';

  /* the plate: one photo, cut out from its own backdrop, split into a deep blurred
     plate and a sharp figure, then lit. Drop a file at the path and it appears. */
  const mkPlate = (src, mode, pw) =>
    '<div class="treat ' + (mode || 'key') + '"' + (pw ? ' style="--pw:' + pw + '"' : '') + ' aria-hidden="true">' +
      '<div class="plate" style="background-image:url(\'' + src + '\')"></div>' +
      '<div class="halo" style="background-image:url(\'' + src + '\')"></div>' +
      '<div class="fig" style="background-image:url(\'' + src + '\')"></div>' +
      '<div class="warm"></div>' +
      '<div class="glow"></div><div class="grain"></div><div class="vig"></div>' +
    '</div>';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- the bar: how much a phone's address bar can cover ---------- */
  const setBar = () => {
    const h = innerHeight, min = screen.availHeight || h;
    const bar = Math.max(0, Math.min(120, Math.max(h, min) - Math.min(h, min)));
    document.documentElement.style.setProperty('--bar', bar + 'px');
  };
  setBar(); addEventListener('resize', setBar);

  /* ---------- build the page skeleton from the one menu list ---------- */
  const main = $('main');
  /* the sections are in the document already; the script only enhances them */
  const PRERENDERED = main.children.length > 0;
  if (!PRERENDERED) SECTIONS.forEach(([id, label], i) => {
    const c = COPY[id];
    const sec = document.createElement('section');
    sec.className = 'sec' + (c.plate ? ' plate' : '');
    sec.id = id;
    sec.dataset.id = id;
    sec.innerHTML =
      (c.plate ? mkPlate(c.plate, c.mode, c.pw) : '<div class="ph" aria-hidden="true"></div>') +
      '<div class="wrap">' +
        '<div class="kicker"><span class="dash"></span><span class="eyebrow">' + (EYEBROW[id] || label) + '</span>' +
          '<span class="cnt">' + pad(i + 1) + ' / ' + pad(SECTIONS.length) + '</span></div>' +
        (id === 'shop'
          ? '<h1 class="hl" data-hl="' + c.h + '"></h1>' +
            '<div class="meta"><span><b>35</b> years</span><span>Kunnathur</span><span>9842703886</span></div>'
          : '<h2 class="hl" data-hl="' + c.h + '"></h2>') +
        (c.p ? '<p class="lede" data-lede="' + c.p + '"></p>' : '') +
        (id === 'bay'
          ? '<div class="nums">' +
              '<div><b>12</b><span>kinds of work, every bike</span></div>' +
              '<div><b>1</b><span>workshop in Kunnathur</span></div>' +
              '<div><b>0</b><span>puncture work</span></div>' +
            '</div>'
          : '') +
        (id === 'works'
          ? '<ul class="svc">' + WORKS.map((w, k) =>
              '<li><b>' + pad(k + 1) + '</b>' + w + '</li>').join('') + '</ul>'
          : '') +
        (id === 'contact'
          ? '<div class="acts"><a class="pri" href="' + WA + '">WhatsApp</a>' +
            '<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' +
            encodeURIComponent('Sri Lakshmi Auto Works, Gandhi Nagar Road, Kunnathur 638103') + '">Open in Maps</a>' +
            '<a href="' + TEL + '">Call 98427 03886</a></div>'
          : '') +
        '<div class="hint">Scroll</div>' +
      '</div>';
    main.appendChild(sec);
  });

  /* a plate only shows once its file exists; until then the frame stays a dark plate */
  $$('.treat').forEach(t => {
    const fig = $('.fig', t);
    if (!fig) return;
    const src = (fig.style.backgroundImage || '').slice(5, -2);
    if (!src) { t.classList.add('await'); return; }
    const im = new Image();
    im.onload = () => t.classList.add('has');
    im.onerror = () => t.classList.add('await');
    im.src = src;
  });
  /* The new portrait is an ordinary image, so it never depends on an entrance
     effect. The 3D bike is parked next to it and loads only as page two nears. */
  const years = $('#years');
  if (years && $('.parked-stage', years) && 'IntersectionObserver' in window) {
    const parked = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      parked.disconnect();
      import('./cb750.js').then(m => m.mountParkedBike(years, 'assets/bikes/cb750f-1970.glb')).catch(() => {});
    }, { rootMargin: '160px 0px' });
    parked.observe(years);
  }

  /* The Harley on the Works page loads the same way, one section later. */
  const worksStage = $('#works .works-stage');
  if (worksStage && 'IntersectionObserver' in window) {
    const harley = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      harley.disconnect();
      import('./worksBike.js').then(m => m.mountWorksBike(worksStage, 'assets/bikes/harley-custom-bobber.glb')).catch(() => {});
    }, { rootMargin: '400px' });
    harley.observe(worksStage);
  }

  /* the ramp and the bike on the Contact page, mounted when it comes near */
  const contactStage = $('#contact .contact-stage');
  if (contactStage && 'IntersectionObserver' in window) {
    const cObs = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      cObs.disconnect();
      import('./contactScene.js').then(m => m.mountContactScene(contactStage, 'optimized/bike.glb')).catch(() => {});
    }, { rootMargin: '400px' });
    cObs.observe(contactStage);
  }

  /* his garage on the Floor page mounts the same way, one section later */
  const garageStage = $('#floor .garage-stage');
  if (garageStage && 'IntersectionObserver' in window) {
    const garage = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      garage.disconnect();
      import('./floorGarage.js').then(m => m.mountFloorGarage(garageStage)).then(() => garageStage.classList.add('ready')).catch(() => {});
    }, { rootMargin: '120px' });
    garage.observe(garageStage);
  }

  /* the hero beat loads only when the opening screen is on screen, and never
     blocks the page: the type is already there and stays there if this fails */
  const hero = $('#shop');
  if (hero && 'IntersectionObserver' in window) {
    let started = false;
    const hio = new IntersectionObserver(es => {
      es.forEach(e => {
        if (!e.isIntersecting || started) return;
        started = true; hio.disconnect();
        import('./heroNinja.js').then(m => m.mount(hero, 'assets/bikes/kawasaki-ninja-zx10r.glb')).then(() => {
          const st = document.getElementById('bikeStage');
          if (st) requestAnimationFrame(() => st.classList.add('on'));
        }).catch(() => { const st = document.getElementById('bikeStage'); if (st) st.remove(); });
      });
    }, { rootMargin: '160px' });
    hio.observe(hero);
  }


  /* the floor film is hidden below 1099px by the stylesheet, so on a phone it is
     never requested at all: the source is only attached when the wide layout runs */
  const film = document.querySelector('#floor .floor-film video');
  if (film && film.dataset.src) {
    const wide = matchMedia('(min-width:1100px)');
    const arm = () => {
      if (!wide.matches || film.dataset.armed) return;
      film.dataset.armed = '1';
      film.src = film.dataset.src;
      film.play().catch(() => {});
    };
    arm();
    wide.addEventListener('change', arm);
  }
  const pill = $('.pill');
  pill.insertAdjacentHTML('beforeend',
    '<button class="burger" type="button" aria-expanded="false" aria-controls="menu">' +
      '<span></span><span></span><i data-ta="பட்டியல்">Menu</i></button>');
  document.body.insertAdjacentHTML('beforeend',
    '<div id="menu" aria-hidden="true">' +
      '<div class="mtop"><span class="mlogo" data-ta="ஸ்ரீ லட்சுமி">SRI LAKSHMI</span>' +
      '<button class="mclose" type="button" data-ta="மூடவும்">Close</button></div><nav>' +
      SECTIONS.map(([id, label, ta], i) =>
        '<a href="#' + id + '"><em>' + pad(i + 1) + '</em><span data-ta="' + ta + '">' + (EYEBROW[id] || label) + '</span></a>').join('') +
      '</nav><div class="mfoot"><a href="' + WA + '" data-ta="வாட்ஸ்அப்">WhatsApp</a><a href="' + TEL + '">98427 03886</a></div></div>');
  const menu = $('#menu'), burger = $('.burger', pill);
  const setMenu = on => {
    document.body.classList.toggle('menu-open', on);
    burger.setAttribute('aria-expanded', on ? 'true' : 'false');
    menu.setAttribute('aria-hidden', on ? 'false' : 'true');
    pill.classList.remove('up');
  };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('#menu nav a').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); setMenu(false); goTo(a.getAttribute('href'));
  }));
  $('.mclose').addEventListener('click', () => setMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
  $('.pill nav').innerHTML = SECTIONS.map(([id, label, ta], i) =>
    '<a href="#' + id + '" data-ta="' + ta + '"' + (i === 0 ? ' aria-current="page"' : '') + '>' + label + '</a>').join('');

  /* Keep Tamil words in one text run so the font can shape them. The English
     headline keeps its original per-letter display and entrance. */
  const played = new WeakSet();
  const setHeadline = (h, text, ta) => {
    h.replaceChildren();
    for (const [i, word] of text.split(' ').entries()) {
      if (i) h.append(' ');
      const w = document.createElement('span');
      w.className = 'w';
      h.append(w);
      for (const unit of ta ? [word] : [...word]) {
        const mask = document.createElement('span');
        mask.className = 'm';
        const ch = document.createElement('span');
        ch.className = 'c';
        ch.textContent = unit;
        mask.append(ch);
        w.append(mask);
      }
    }
    h._letters = $$('.c', h);
  };
  const playHeadline = h => {
    if (played.has(h)) return;
    played.add(h);
    h._letters.forEach((c, i) => { c.style.animationDelay = (i * 26) + 'ms'; c.classList.add('in'); });
  };
  const playLede = p => {
    if (p.dataset.lede && !p.dataset.words) {
      const text = document.documentElement.lang === 'ta' && p.dataset.ta ? p.dataset.ta : p.dataset.lede;
      p.replaceChildren();
      for (const [i, word] of text.split(' ').entries()) {
        if (i) p.append(' ');
        const w = document.createElement('span');
        w.className = 'wd'; w.textContent = word;
        w.style.transitionDelay = (i * 24) + 'ms';
        p.append(w);
      }
      p.dataset.words = '1';
    }
    p.classList.add('on');
  };
  const languageButton = $('.lang-switch', pill);
  const originalText = new WeakMap();
  if (languageButton) {
    for (const [id, , ta] of SECTIONS) {
      const eyebrow = $('#' + id + ' .eyebrow');
      if (eyebrow) eyebrow.dataset.ta = ta;
    }
  }
  const applyLanguage = (lang, initial = false) => {
    const ta = lang === 'ta';
    document.documentElement.lang = lang;
    document.title = ta ? 'ஸ்ரீ லட்சுமி ஆட்டோ வொர்க்ஸ்' : 'Sri Lakshmi Auto Works';
    $$('[data-hl]').forEach(h => {
      setHeadline(h, ta ? h.dataset.ta || h.dataset.hl : h.dataset.hl, ta);
      if (!initial) playHeadline(h);
    });
    $$('[data-ta]:not([data-hl])').forEach(el => {
      if (!originalText.has(el)) originalText.set(el, el.dataset.lede || el.textContent);
      el.textContent = ta ? el.dataset.ta : originalText.get(el);
      if (el.dataset.lede && !initial) {
        delete el.dataset.words;
        playLede(el);
      }
    });
    if (!languageButton) return;
    // The label names the language you'll switch to, not the one already shown.
    languageButton.lang = ta ? 'en' : 'ta';
    languageButton.textContent = ta ? 'English' : 'தமிழ்';
    languageButton.setAttribute('aria-label', ta ? 'Switch to English' : 'தமிழில் பார்க்க');
    $('.pill nav').setAttribute('aria-label', ta ? 'பக்கப் பகுதிகள்' : 'Sections');
    document.dispatchEvent(new Event('site-language-change'));
  };
  let startingLanguage = 'en';
  if (languageButton) {
    try { if (sessionStorage.getItem('slaw-language') === 'ta') startingLanguage = 'ta'; } catch (e) {}
    languageButton.addEventListener('click', () => {
      const language = document.documentElement.lang === 'ta' ? 'en' : 'ta';
      applyLanguage(language);
      try { sessionStorage.setItem('slaw-language', language); } catch (e) {}
    });
    languageButton.hidden = false;
  }
  applyLanguage(startingLanguage, true);

  /* letters are plain type now: no cursor heat, no colour change, no entrance */

  /* ---------- one clock ---------- */
  const state = { y: scrollY, target: scrollY, awake: new Set(), last: performance.now() };
  const secs = $$('.sec');
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const sec = e.target;
      if (e.isIntersecting) {
        state.awake.add(sec);
        sec.classList.remove('asleep');
        const h = $('.hl', sec); if (h) playHeadline(h);
        const p = $('.lede', sec); if (p) playLede(p);
        const t = $('.treat', sec); if (t) t.classList.add('on');
      } else {
        state.awake.delete(sec);
        sec.classList.add('asleep');
        const t = $('.treat', sec); if (t) t.classList.remove('on');
      }
    });
  }, { rootMargin: '-12% 0px -12% 0px' });
  secs.forEach(s => io.observe(s));

  const rail = $('.rail i');
  const tick = now => {
    const dt = Math.min(64, now - state.last); state.last = now;
    state.target = scrollY;
    // lerp towards the real scroll so the type and parallax trail the page
    state.y += (state.target - state.y) * (reduce ? 1 : 0.16);
    const vh = innerHeight;
    state.awake.forEach(sec => {
      const top = sec.offsetTop;
      const p = Math.max(-1, Math.min(1, (state.y + vh / 2 - (top + vh / 2)) / vh));
      const ph = $('.ph', sec);
      if (ph) ph.style.setProperty('--sy', p.toFixed(3));
    });
    const max = document.documentElement.scrollHeight - vh;
    if (rail) rail.style.width = (max > 0 ? (state.y / max) * 100 : 0).toFixed(2) + '%';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /* ---------- the accent is the bike ----------
     Each machine's colour, read off its own paint: the Ducati's red is the
     Vt_Liu base colour in optimized/bike.glb, the 35 page's yellow is the
     CB750's tank (boby), the Works brown is the Harley's seat leather. Two
     steps each - `lit` for the dark grounds and the pill, `deep` for the white
     35 Years page, which needs a darker step to clear 3:1 on #f7f5f2. */
  const BIKE_INK = {
    shop:  {lit:'#18a848', deep:'#0f6b2c'},   // the Kawasaki Ninja the hero mounts
    years: {lit:'#ffd800', deep:'#8a6a00'},   // the Honda CB750
    works: {lit:'#b4703f', deep:'#8d5528'},   // the Harley bobber's seat
    floor: {lit:'#f7f5f2', deep:'#f7f5f2'}    // the Floor carries no bike colour: his call, 6:49
    ,contact: {lit:'#f7f5f2', deep:'#f7f5f2'}  // the closing page shows no machine of its own either
  };
  const accent = (lit, deep) => {
    const st = document.documentElement.style;
    st.setProperty('--accent', lit);
    st.setProperty('--accent-deep', deep);
  };
  window.__setAccent = accent;   // kept for any view that wants to set it directly
  let accentSec = '';

  /* ---------- header: hides going down, comes back going up ---------- */
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    /* the language button used to hold the pill open, which meant it never hid on
       a phone - exactly where a floating pill over the headings hurts most */
    pill.classList.toggle('up', y > lastY + 6 && y > 120);
    lastY = y;
    const cur = secs.find(s => y + innerHeight * 0.4 >= s.offsetTop && y + innerHeight * 0.4 < s.offsetTop + s.offsetHeight);
    /* page two answers the bike in yellow, so the header's active underline
       follows it while that page is the one on screen */
    document.body.classList.toggle('on-years', !!(cur && cur.id === 'years'));
    /* only on a change of section, so the garage keeps the last word inside the Floor */
    /* the three beats on Contact follow the scroll, not a clock: they run as the
       section rises into the viewport, so the page ends on him answering the
       message rather than on an empty frame */
    const cs = document.getElementById('contact');
    if (cs) {
      const cp = Math.min(1, Math.max(0, (innerHeight - cs.getBoundingClientRect().top) / innerHeight));
      const beat = cp < 0.34 ? '0' : (cp < 0.74 ? '1' : '2');
      if (cs.dataset.beat !== beat) cs.dataset.beat = beat;
    }
    if (cur && BIKE_INK[cur.id] && cur.id !== accentSec) {
      accentSec = cur.id;
      accent(BIKE_INK[cur.id].lit, BIKE_INK[cur.id].deep);
    }
    if (cur) $$('.pill nav a').forEach(a => {
      if (a.getAttribute('href') === '#' + cur.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }, { passive: true });

  /* one helper every link uses */
  const goTo = sel => {
    const el = typeof sel === 'number' ? { offsetTop: sel } : (document.querySelector(sel) || document.getElementById(sel));
    if (!el) return;
    scrollTo({ top: el.offsetTop, behavior: reduce ? 'auto' : 'smooth' });
  };
  window.__goTo = goTo;
  $$('.pill nav a').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); goTo(a.getAttribute('href'));
  }));

  /* ---------- no opening ----------
     He dropped the opening on 15 Dec 2026: the face, the logo, the black gap and
     the bike beat all go, and the page lands straight on THE ROAD TO OUR
     WORKSHOP with the hero assembly already running. introOpen.js and
     introBike.js stay in the tree, unused. */
  /* ---------- preloader ---------- */
  const pre = $('#pre'), pnum = $('.pnum', pre), pbar = $('.pline i', pre);
  const t0 = performance.now();
  let shown = 0;
  const step = () => {
    const real = window.__loadProgress && window.__loadProgress.total
      ? window.__loadProgress.n / window.__loadProgress.total : null;
    const timeFloor = Math.min(1, (performance.now() - t0) / 1400);
    shown += ((real === null ? Math.max(timeFloor, 0.35) : Math.max(timeFloor, real)) - shown) * 0.18;
    const pct = Math.min(100, Math.round(shown * 100));
    pnum.textContent = pct + ' / 100';
    pbar.style.width = pct + '%';
    if (pct >= 99) {
      pre.classList.add('done');
      document.body.classList.add('ready');
      const h = $('.hl', secs[0]); if (h) playHeadline(h);
      const p = $('.lede', secs[0]); if (p) playLede(p);
      return;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
})();
setInterval(()=>{window.__kv={sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,h:document.body.scrollHeight,vh:innerHeight,ready:document.body.classList.contains("ready")}},400);
