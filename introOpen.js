/* The opening, in his order:
     his father's photo assembling -> the eye close-up -> cut to black ->
     the shop logo -> the title card -> 35 years -> the bike assembling ->
     the logo riding the bike down the highway.

   Beats 1-6 are canvas 2D over the photographs and the logo already in the
   repo, so they cost the phone almost nothing. The bike beats are wired in
   introBike.js and take over at BIKE_AT.

   MUSIC: the intro is silent on purpose. A track drops into exactly one place:
   INTRO_TRACK_SRC, below. Point it at a file and it plays from the gate to the
   hand-over, then stops as the site's own ambience takes the page. Leave it
   null and the opening runs silent, which is how it ships tonight. */

export const INTRO_TRACK_SRC = null;   // <-- the one place a track goes

const PHOTO_SRC = 'assets/appa-portrait.jpg';
const LOGO_SRC = 'assets/logo-mark-light.png';
const YEARS = '35 YEARS IN THE FIELD';
const WORD_1 = 'SRI LAKSHMI';
const WORD_2 = 'AUTO WORKS';

/* beat times, in seconds */
const T = {
  photo: 0.0,        /* the photo assembles */
  eye: 2.6,          /* push in on the eyes */
  black: 4.2,        /* hard cut to black */
  logo: 4.6,         /* the shop logo arrives */
  title: 6.4,        /* title card, 35 years */
  bike: 8.6,         /* the bike beats take over */
};

export const OPEN_DURATION = T.bike;

const hash = (i) => {
  let x = (i * 2654435761) >>> 0;
  x ^= x >>> 13; x = (x * 1274126177) >>> 0;
  return (x >>> 8) / 16777216;
};
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v) => { v = clamp01(v); return 1 - Math.pow(1 - v, 3); };

export function mountOpening(opts = {}) {
  const onDone = opts.onDone || (() => {});
  const onBike = opts.onBike || null;
  const root = document.createElement('div');
  root.id = 'open';
  root.style.cssText = 'position:fixed;inset:0;z-index:95;background:#05070c;overflow:hidden;' +
    'touch-action:none;cursor:pointer;opacity:1;transition:opacity .5s ease';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  root.appendChild(cv);
  document.body.appendChild(root);

  const ctx = cv.getContext('2d');
  let W = 1, H = 1, dpr = 1;
  const size = () => {
    W = root.clientWidth || innerWidth;
    H = root.clientHeight || innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  addEventListener('resize', size, { passive: true });

  let photo = null, logo = null, ready = 0;
  const load = (src) => new Promise((res) => {
    const im = new Image();
    im.onload = () => { ready++; res(im); };
    im.onerror = () => { ready++; res(null); };
    im.src = src;
  });
  load(PHOTO_SRC).then((im) => { photo = im; });
  load(LOGO_SRC).then((im) => { logo = im; });

  /* the photo is drawn to cover, centred on the face */
  const cover = (im, zoom, cx, cy) => {
    const s = Math.max(W / im.width, H / im.height) * zoom;
    const w = im.width * s, h = im.height * s;
    return { x: W / 2 - cx * w, y: H / 2 - cy * h, w, h };
  };

  const drawPhoto = (t) => {
    ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
    if (!photo) return;
    const d = cover(photo, 1, 0.5, 0.42);
    /* the photo assembles in tiles: each cell fades up on its own beat */
    const cols = 22, rows = 34;
    const t0 = T.photo, span = 2.1;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const k = r * cols + c;
        const delay = hash(k) * span;
        const p = ease((t - t0 - delay) / 0.55);
        if (p <= 0) continue;
        const sw = photo.width / cols, sh = photo.height / rows;
        const dx = d.x + (c / cols) * d.w, dy = d.y + (r / rows) * d.h;
        const dw = d.w / cols + 0.6, dh = d.h / rows + 0.6;
        ctx.globalAlpha = p;
        ctx.drawImage(photo, c * sw, r * sh, sw, sh, dx, dy, dw, dh);
      }
    }
    ctx.globalAlpha = 1;
  };

  const drawEye = (t) => {
    ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
    if (!photo) return;
    const k = clamp01((t - T.eye) / (T.black - T.eye));
    const zoom = 1 + 1.9 * ease(k);
    const d = cover(photo, zoom, 0.52, 0.53);
    ctx.drawImage(photo, d.x, d.y, d.w, d.h);
    /* the rest of the frame falls away */
    const g = ctx.createRadialGradient(W * 0.5, H * 0.52, Math.min(W, H) * 0.16, W * 0.5, H * 0.52, Math.max(W, H) * 0.72);
    g.addColorStop(0, 'rgba(5,7,12,0)');
    g.addColorStop(1, 'rgba(5,7,12,0.96)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  };

  const drawLogo = (t) => {
    ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
    if (!logo) return;
    const k = ease((t - T.logo) / 0.9);
    const h = Math.min(H * 0.26, W * 0.42);
    const w = h * (logo.width / logo.height);
    const s = 1.1 - 0.1 * k;
    ctx.globalAlpha = k;
    /* a warm bloom behind the mark, so it arrives out of the black */
    const rg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(w, h) * 1.1);
    rg.addColorStop(0, 'rgba(255,176,32,0.16)');
    rg.addColorStop(1, 'rgba(255,176,32,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(logo, W / 2 - (w * s) / 2, H / 2 - (h * s) / 2, w * s, h * s);
    /* the rule under the mark grows out from the centre */
    const rw = Math.min(W * 0.42, 320) * ease((t - T.logo - 0.35) / 0.6);
    if (rw > 1) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c8102e';
      ctx.fillRect(W / 2 - rw / 2, H / 2 + h * 0.72, rw, 2);
    }
    ctx.globalAlpha = 1;
  };

  const drawTitle = (t) => {
    ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
    const k = ease((t - T.title) / 0.7);
    const fam = getComputedStyle(document.body).fontFamily || 'Inter,system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = k;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 ' + Math.round(Math.min(W * 0.11, 46)) + 'px ' + fam;
    ctx.letterSpacing = '0.04em';
    ctx.fillText(WORD_1, W / 2, H * 0.44);
    ctx.fillStyle = '#ffb020';
    ctx.font = '700 ' + Math.round(Math.min(W * 0.035, 15)) + 'px ' + fam;
    ctx.letterSpacing = '0.42em';
    ctx.fillText(WORD_2, W / 2, H * 0.44 + Math.min(W * 0.06, 26));
    ctx.globalAlpha = k * ease((t - T.title - 0.45) / 0.7);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 ' + Math.round(Math.min(W * 0.055, 24)) + 'px ' + fam;
    ctx.letterSpacing = '0.14em';
    ctx.fillText(YEARS, W / 2, H * 0.62);
    ctx.globalAlpha = 1;
  };

  const draw = (t) => {
    if (t < T.eye) drawPhoto(t);
    else if (t < T.black) drawEye(t);
    else if (t < T.logo) { ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H); }
    else if (t < T.title) drawLogo(t);
    else if (t < T.bike) drawTitle(t);
  };

  let done = false, started = false, raf = 0, t0 = 0, holdAt = null;
  const finish = () => {
    if (done) return;
    done = true;
    if (raf) cancelAnimationFrame(raf);
    root.style.opacity = '0';
    setTimeout(() => { root.remove(); }, 520);
    try { sessionStorage.setItem('sl-open', '1'); } catch (e) {}
    onDone();
  };

  let handed = false;
  const handOver = () => {
    if (handed) return;
    handed = true;
    if (!onBike) { finish(); return; }
    draw(T.bike);
    onBike();
  };

  const loop = (now) => {
    if (done) return;
    const t = holdAt !== null ? holdAt : (now - t0) / 1000;
    draw(t);
    if (holdAt === null && t >= T.bike) { handOver(); return; }
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (started) return;
    started = true;
    t0 = performance.now();
    raf = requestAnimationFrame(loop);
  };

  root.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!started) start(); else finish(); });
  addEventListener('keydown', () => { if (done) return; if (!started) start(); else finish(); });

  return {
    start,
    skip: finish,
    isActive: () => !done,
    duration: OPEN_DURATION,
    /* capture hook: freeze the opening at a moment (seconds) */
    hold: (v) => { holdAt = v === null ? null : Math.max(0, v); if (holdAt !== null) { started = true; draw(holdAt); } },
    bike: handOver,
    dispose: () => { done = true; if (raf) cancelAnimationFrame(raf); root.remove(); },
  };
}
