/* The questions popup: a phone in the corner of the page that acts out the way
   work actually reaches the shop - a call rings, he answers and talks, and while
   he is on it a customer's question lands as a text and he types the answer back.
   The enquiries are drawn from the site's own facts (hours, address, all bikes,
   water wash), never invented services or prices, and they repeat in the same
   pattern with a different question each round. */
(() => {
  const root = document.getElementById('qpop');
  if (!root) return;
  const btn = root.querySelector('.qpop-btn');
  const panel = root.querySelector('.qpop-panel');
  const phone = root.querySelector('.phone');
  const callTo = root.querySelector('.ph-to');
  const timer = root.querySelector('.ph-timer');
  const askBubble = root.querySelector('.ph-ask');
  const sayBubble = root.querySelector('.ph-say');
  const typing = root.querySelector('.ph-typing');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  /* every question is answerable from what the page already says */
  const ENQUIRIES = [
    ['Is the shop open today?', 'Yes sir, 8:30 to 8, Monday to Saturday. Sunday holiday.'],
    ['Do you service all bikes?', 'All bikes, all work. Bring it in.'],
    ['Can I come in the evening?', 'Till 8 PM, Monday to Saturday.'],
    ['Where is the shop exactly?', 'Gandhi Nagar Road, Kunnathur.'],
    ['Do you do water wash too?', 'Yes, water wash also.'],
    ['My bike is not starting.', 'Bring it in, we will look at it.']
  ];

  const sec = root.closest('section') || root;
  let open = false, run = 0, order = [], idx = 0;

  const shuffle = () => {
    order = ENQUIRIES.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
  };
  const nextQ = () => {
    if (!order.length) shuffle();
    idx = order.pop();
    return ENQUIRIES[idx];
  };

  const setStep = s => phone.dataset.step = s;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const typeOut = async (el, text, mine) => {
    el.textContent = '';
    el.classList.add('on');
    if (reduce.matches) { el.textContent = text; return; }
    for (let i = 0; i < text.length; i++) {
      el.textContent = text.slice(0, i + 1);
      await sleep(26 + Math.random() * 34);
      if (!open) return;
    }
    void mine;
  };

  /* ---- one state machine, shared by the character and the phone ----
     idle: the phone is parked above his head, arms folded, nothing happening
     ring: it buzzes in place and the rings pulse
     answer: he lifts it to his ear and talks
     read:   he drops it to his chest and reads the question
     type:   he types the answer back
     pocket: it goes into his pocket and disappears, and he folds his arms again */
  const setState = s => {
    lay(s);
    sec.dataset.state = s; root.dataset.state = s;
    /* the bubble's visibility is set here as well as in the stylesheet, so it can
       never sit a state behind the phone */
    if (bubble) bubble.style.opacity = (s === 'idle' || s === 'read' || s === 'type') ? '1' : '0';
  };

  /* ?freeze, only alongside ?qdebug: hold the machine still so a capture can
     watch one transition without the loop advancing underneath it. It stops the
     cycle only - layout, sizing and every state rule still run normally. */
  const frozen = /[?&]freeze/.test(location.search) && location.search.indexOf('qdebug') > -1;
  const cycle = async () => {
    if (frozen) return;
    const mine = ++run;
    const alive = () => open && mine === run;
    while (alive()) {
      /* idle: nothing is happening, the phone sits above his head */
      setState('idle'); setStep('idle');
      bubble.textContent = 'shop today';
      await sleep(2400); if (!alive()) return;
      const [q, a] = nextQ();
      /* 1. the call rings, in his hand */
      setState('ring'); setStep('ring');
      callTo.textContent = 'Customer';
      askBubble.textContent = ''; sayBubble.textContent = '';
      askBubble.classList.remove('on'); sayBubble.classList.remove('on');
      typing.classList.remove('on');
      await sleep(2600); if (!alive()) return;
      /* 2. he answers and holds it to his ear, the call runs on a clock */
      setState('answer'); setStep('talk');
      const t0 = performance.now();
      timer.textContent = '00:00';
      const tick = setInterval(() => {
        const s = Math.floor((performance.now() - t0) / 1000);
        timer.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      }, 250);
      await sleep(3000); if (!alive()) { clearInterval(tick); return; }
      /* 3. the question lands while he is still on the call and he reads it */
      setState('read'); setStep('msg');
      bubble.textContent = q;
      await sleep(1700); if (!alive()) { clearInterval(tick); return; }
      /* 4. he types the answer back */
      setState('type');
      typing.classList.add('on');
      await sleep(1100); if (!alive()) { clearInterval(tick); return; }
      typing.classList.remove('on');
      await typeOut(bubble, a);
      clearInterval(tick);
      await sleep(1800); if (!alive()) return;
      /* 5. into the pocket: the phone disappears and he folds his arms */
      setState('pocket'); setStep('idle');
      await sleep(2200);
    }
  };

  /* ---- the phone is sized against the character, not the page ----
     Its width is a fraction of Appa's own width and it is parked above his head
     on the side he is not facing. Every distance it travels - to his ear, to his
     chest, into his pocket - is a fraction of his own height, so it scales with
     him at every viewport instead of drifting with the page. It is also clamped
     inside the stage so it can never creep up over the buttons. */
  const stage = sec.querySelector('.contact-stage');
  const appa = sec.querySelector('.contact-appa.pose-look');
  const bubble = sec.querySelector('.contact-bubble');
  /* where his head starts inside each photograph, measured off the transparent
     margin, so the phone can come right up to him in every pose without ever
     covering his face */
  const POSE_HEAD = { idle: 0.398, pocket: 0.398, ring: 0.477, answer: 0.477, read: 0.419, type: 0.419 };
  const lay = (stateArg) => {
    const stt = typeof stateArg === 'string' ? stateArg : (sec.dataset.state || 'idle');
    if (!appa || !stage) return;
    const sr = sec.getBoundingClientRect();
    const ar = appa.getBoundingClientRect();
    const st = stage.getBoundingClientRect();
    if (!ar.width || !sr.height) return;
    const wide = innerWidth >= 1100;
    /* a phone is not a slab: at true scale it is about a sixth of his own width,
       the same size it already takes when it lies on his notepad */
    const normalW = Math.round(Math.max(16, Math.min(40, ar.width * 0.15)));
    const faceLeft = ar.left + ar.width * (POSE_HEAD[stt] || 0.46);
    const faceRight = ar.left + ar.width * 0.78;
    const headTop = ar.top;

    /* the notepad in the note photograph, measured off the image itself: its
       centre, its width, and the tilt it is held at. In read and type the phone
       sits exactly on it, at its size and its angle, so he is looking at the
       phone instead of the pad he was photographed holding. */
    const PAD = { cx: 0.597, cy: 0.307, w: 0.144, rot: -25 };
    let w, left, top;
    if (stt === 'read' || stt === 'type') {
      w = Math.round(ar.width * PAD.w);
      const ph = Math.round(w * 1.444);
      left = ar.left + ar.width * PAD.cx - w / 2;
      top = ar.top + ar.height * PAD.cy - ph / 2;
    } else {
      w = normalW;
      const ph = Math.round(w * 1.44 + 8);
      top = headTop - ph - 6;
      if (!wide) top = headTop - ph * 0.2;
      if (top < st.top + 8) top = st.top + 8;
      left = Math.round(faceLeft - w - 2);
    }
    root.style.setProperty('--qpw', w + 'px');
    root.style.setProperty('--qx', Math.round(left - sr.left) + 'px');
    root.style.setProperty('--qy', Math.round(top - sr.top) + 'px');
    root.style.setProperty('--dy-ear', Math.round((headTop + ar.height * 0.15) - top) + 'px');
    root.style.setProperty('--dy-pocket', Math.round(ar.height * 0.42) + 'px');

    /* the bubble goes first, because on a narrow screen the phone has to park
       below it: both of them live in the dark band left of his head, and the
       bike starts at the right edge of that band */
    if (bubble) {
      let bl, bt, bw;
      if (wide) {
        bw = 190;
        bl = Math.round(faceLeft - normalW - 2);
        bt = Math.min(headTop - 60, headTop - Math.round(normalW * 1.44 + 8) - 54);
      }
      else { bw = innerWidth < 560 ? 92 : 190; bl = st.left + 6; bt = st.top + 4; }
      bubble.style.left = Math.round(bl - st.left) + 'px';
      bubble.style.top = Math.round(bt - st.top) + 'px';
      bubble.style.bottom = 'auto';
      bubble.style.maxWidth = bw + 'px';
    }
  };
  lay();
  addEventListener('resize', lay, { passive: true });
  addEventListener('load', lay);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(lay);
  setTimeout(lay, 700);
  setTimeout(lay, 2000);
  if ('ResizeObserver' in window && stage) new ResizeObserver(() => lay()).observe(stage);

  const setOpen = v => {
    open = v;
    root.dataset.open = v ? '1' : '0';
    btn.setAttribute('aria-expanded', v ? 'true' : 'false');
    panel.setAttribute('aria-hidden', v ? 'false' : 'true');
    if (v) { shuffle(); run++; cycle(); } else { run++; }
  };


  /* a stills hook, only when ?qdebug is in the URL: freeze the machine on one
     state so a screenshot can be taken of that state alone */
  if (location.search.indexOf('qdebug') > -1) {
    window.__qstate = s => {
      run++; setState(s);
      setStep(s === 'ring' ? 'ring' : s === 'answer' ? 'talk' : (s === 'read' || s === 'type') ? 'msg' : 'idle');
      if (bubble) bubble.textContent = s === 'idle' ? 'shop today'
        : s === 'read' ? ENQUIRIES[0][0]
        : s === 'type' ? ENQUIRIES[0][1] : '';
      root.dataset.open = '1';
      return sec.dataset.state;
    };
  }
  btn.addEventListener('click', () => setOpen(!open));
  root.querySelector('.qpop-x').addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setOpen(false); });
  panel.setAttribute('aria-hidden', 'true');
  /* it lives in the Contact scene now, so it opens itself when that scene comes
     up - he scrolls fast and a pill he never taps is a scene he never sees */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting && !open) setOpen(true); });
    }, { threshold: 0.3 }).observe(sec);
  }
})();
