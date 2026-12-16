/* The last two beats of the opening: the bike assembles out of its own parts,
   then rides the highway with the shop logo going with it.

   One orthographic three.js scene, no lights beyond two, no shadows, no post.
   The bike is the CB750 already in the repo (models/honda-cb750f-1970.glb,
   copied to assets/bikes for the site), the logo is the same PNG the header
   uses. Everything is placed from the beat clock, so a frame can be held for a
   capture with hold(t). */

import * as THREE from './vendor/three/build/three.module.js';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';

const BIKE_SRC = 'assets/bikes/cb750f-1970.glb';
const LOGO_SRC = 'assets/logo-mark-light.png';

export const BIKE_DURATION = 6.2;

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (v) => { v = clamp01(v); return 1 - Math.pow(1 - v, 3); };
const hash = (i) => { let x = (i * 2246822519) >>> 0; x ^= x >>> 15; return (x >>> 8) / 16777216; };

export async function mountBikeBeat(opts = {}) {
  const onDone = opts.onDone || (() => {});
  const root = document.createElement('div');
  root.id = 'openBike';
  root.style.cssText = 'position:fixed;inset:0;z-index:96;background:#05070c;overflow:hidden;' +
    'touch-action:none;cursor:pointer;opacity:1;transition:opacity .45s ease';
  document.body.appendChild(root);

  const cv = document.createElement('canvas');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  root.appendChild(cv);

  let W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
  } catch (e) { root.remove(); onDone(); return { skip() {} }; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x05070c, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, -60, 60);
  camera.position.set(0, 0, 20);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xbfd0ee, 0x141416, 2.0));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.2); key.position.set(-2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.2); rim.position.set(3, 1.5, -4); scene.add(rim);

  /* the road: two solid edges and a dashed centre, all scrolling */
  const road = new THREE.Group();
  scene.add(road);
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x2a2a2e });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0x4a4a50 });
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(4000, 2), lineMat);
  edge.position.set(0, -H * 0.30, 0); road.add(edge);
  const edge2 = new THREE.Mesh(new THREE.PlaneGeometry(4000, 1), lineMat);
  edge2.position.set(0, -H * 0.19, 0); road.add(edge2);
  const dashes = [];
  const dashGeo = new THREE.PlaneGeometry(46, 3);
  for (let i = 0; i < 26; i++) {
    const d = new THREE.Mesh(dashGeo, dashMat);
    d.position.set(-W + i * (W / 6), -H * 0.245, 0);
    road.add(d); dashes.push(d);
  }

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let gltf;
  try { gltf = await loader.loadAsync(BIKE_SRC); } catch (e) { root.remove(); onDone(); return { skip() {} }; }

  const bike = gltf.scene;
  const pivot = new THREE.Group();
  scene.add(pivot);
  pivot.add(bike);

  /* fit: longest horizontal axis along x, wheels on the road */
  const L = () => Math.min(W * 0.64, H * 0.62);
  const fit = () => {
    /* measure the model as it came, never the version this function already
       scaled, or a second call shrinks it to nothing */
    bike.scale.set(1, 1, 1);
    bike.rotation.set(0, 0, 0); bike.position.set(0, 0, 0); bike.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(bike);
    let size = box.getSize(new THREE.Vector3());
    if (size.z > size.x) bike.rotation.y = Math.PI / 2;
    bike.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(bike);
    size = box.getSize(new THREE.Vector3());
    bike.scale.setScalar(L() / Math.max(size.x, 0.001));
    bike.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(bike);
    const c = box.getCenter(new THREE.Vector3());
    bike.position.x -= c.x; bike.position.z -= c.z;
    bike.position.y -= box.min.y;
    bike.updateMatrixWorld(true);
  };
  fit();

  /* every mesh remembers where it belongs, and comes in from its own offset */
  const parts = [];
  bike.traverse((o) => {
    if (!o.isMesh) return;
    o.updateMatrixWorld(true);
    parts.push({ o, home: o.position.clone() });
  });
  const rootScale = () => Math.max(0.0001, bike.scale.x);
  const scatter = (k) => {
    const a = hash(k), b = hash(k + 977), c = hash(k + 4231);
    const inv = 1 / rootScale();
    return { x: (a - 0.5) * W * 1.1 * inv, y: ((b - 0.5) * H * 0.9 + H * 0.18) * inv, z: (c - 0.5) * 30 * inv };
  };
  const homes = parts.map((p, i) => ({ p, off: scatter(i) }));

  /* the logo rides with the bike, above it */
  const tex = new THREE.TextureLoader().load(LOGO_SRC);
  tex.colorSpace = THREE.SRGBColorSpace;
  const logoH = () => H * 0.11;
  const logoW = () => logoH() * 2.6;
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(logoW(), logoH()),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0 })
  );
  scene.add(logo);

  const ROAD_Y = -H * 0.245;

  const place = (t) => {
    /* 0.0 - 1.9  the parts fly in and the bike builds
       1.9 - 2.5  it sits
       2.5 - 5.6  it runs, logo aboard
       5.6 - 6.2  fade out */
    const build = clamp01(t / 1.9);
    homes.forEach((h, i) => {
      const k = ease((build - hash(i + 31) * 0.45) / 0.55);
      h.p.o.position.set(
        h.p.home.x + h.off.x * (1 - k),
        h.p.home.y + h.off.y * (1 - k),
        h.p.home.z + h.off.z * (1 - k)
      );
    });

    const run = clamp01((t - 2.5) / 3.1);
    const span = W + L() * 2;
    const x = -span / 2 + ease(run) * span;
    const bob = Math.sin(t * 9) * 1.4;
    pivot.position.set(t < 2.5 ? 0 : x, ROAD_Y + bob, 0);
    /* a small nose-up as it settles, then it sits level */
    pivot.rotation.z = t < 2.5 ? 0 : Math.sin(t * 3.1) * 0.006;

    /* the road scrolls with the bike once it is running */
    const scroll = t < 2.5 ? 0 : (t - 2.5) * 240;
    dashes.forEach((d, i) => {
      const period = W / 6;
      let dx = d.position.x - (scroll % period);
      while (dx < -W) dx += period * 26;
      d.position.x = dx;
    });

    logo.position.set(pivot.position.x, ROAD_Y + H * 0.30, 2);
    logo.material.opacity = ease((t - 3.0) / 0.6);

    const fade = clamp01((t - 5.6) / 0.6);
    root.style.opacity = String(1 - fade);
    return fade >= 1;
  };

  const draw = (t) => { renderer.render(scene, camera); };

  const resize = () => {
    W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    camera.left = -W / 2; camera.right = W / 2; camera.top = H / 2; camera.bottom = -H / 2;
    camera.updateProjectionMatrix();
    fit();
  };
  resize();
  addEventListener('resize', resize, { passive: true });

  let done = false, started = false, raf = 0, t0 = 0, holdAt = null;
  const finish = () => {
    if (done) return;
    done = true;
    if (raf) cancelAnimationFrame(raf);
    root.style.opacity = '0';
    setTimeout(() => { root.remove(); }, 480);
    onDone();
  };
  const loop = (now) => {
    if (done) return;
    const t = holdAt !== null ? holdAt : (now - t0) / 1000;
    const over = place(t);
    draw(t);
    if (holdAt === null && over) { finish(); return; }
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (started) return; started = true; t0 = performance.now(); raf = requestAnimationFrame(loop); };
  root.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!started) start(); else finish(); });
  addEventListener('keydown', () => { if (done) return; if (!started) start(); else finish(); });

  return {
    start, skip: finish, isActive: () => !done, duration: BIKE_DURATION,
    hold: (v) => { holdAt = v === null ? null : Math.max(0, v); if (holdAt !== null) { started = true; place(holdAt); draw(holdAt); } },
    dbg: () => { const b = new THREE.Box3().setFromObject(bike); return { parts: parts.length, min: b.min.toArray().map(v => Math.round(v)), max: b.max.toArray().map(v => Math.round(v)), pivot: pivot.position.toArray().map(v => Math.round(v)), L: Math.round(L()) }; },
  };
}
