/* The hero beat, on the Kawasaki Ninja ZX-10R he assigned to it.
   The bike arrives as wireframe parts, the parts land, a light sweeps from
   tail to nose handing each part its real material, the headlamp comes up and
   the bike turns on a slow turntable that the hand can take over.

   Everything here is an enhancement: the page is complete without it, and if
   the model or WebGL fails the stage is removed and the hero is untouched.

   The Ninja's materials are flat colours, no images, and they arrive merged by
   material rather than by part, so the parts are the materials: tyres, the red
   rim stripe, the Nardo grey bodywork, black plastic, metal, the engine, and
   the glass and mirrors. The lamp is the model's own LED material, so the
   headlight is anchored to a real part instead of being invented. */
import * as THREE from './vendor/three/build/three.module.js';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeBack = t => { const c = 1.34; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const clamp01 = v => Math.max(0, Math.min(1, v));

export async function mount(host, src) {
  const stage = document.createElement('div');
  stage.id = 'bikeStage';
  stage.setAttribute('aria-hidden', 'true');
  host.appendChild(stage);
  const turnHint = document.createElement('div');
  turnHint.className = 'turn';
  const labelTurn = () => {
    turnHint.textContent = document.documentElement.lang === 'ta' ? 'திருப்ப இழுக்கவும்' : 'Drag to turn';
  };
  labelTurn();
  document.addEventListener('site-language-change', labelTurn);
  stage.appendChild(turnHint);

  const W = () => stage.clientWidth || 1;
  const H = () => stage.clientHeight || 1;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { stage.remove(); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  renderer.setSize(W(), H());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.72;
  renderer.setClearAlpha(0);
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, W() / H(), 0.1, 100);
  const frameCam = () => {
    const a = W() / H();
    const k = Math.min(1.85, Math.max(1, 1.62 / a));
    camera.position.set(3.30 * k, 1.38 * k, 2.18 * k);
    camera.lookAt(0, 0.72, 0);
    camera.updateProjectionMatrix();
    /* a phone's stage is small, so a near-black bike needs a little more light
       there to keep its silhouette off the page's near-black background */
    renderer.toneMappingExposure = W() < 520 ? 1.95 : 1.72;
  };
  frameCam();

  /* the same gradient environment the rest of the site uses */
  const pm = new THREE.PMREMGenerator(renderer);
  const gw = 64, gh = 32, data = new Uint8Array(gw * gh * 4);
  for (let y = 0; y < gh; y++) {
    const t = y / (gh - 1);
    for (let x = 0; x < gw; x++) {
      const i = (y * gw + x) * 4;
      data[i] = 10 + (36 - 10) * t; data[i + 1] = 14 + (30 - 14) * t; data[i + 2] = 30 + (44 - 30) * t; data[i + 3] = 255;
    }
  }
  const et = new THREE.DataTexture(data, gw, gh, THREE.RGBAFormat);
  et.mapping = THREE.EquirectangularReflectionMapping;
  et.colorSpace = THREE.SRGBColorSpace; et.needsUpdate = true;
  scene.environment = pm.fromEquirectangular(et).texture; et.dispose();
  scene.environmentIntensity = 1.25;

  scene.add(new THREE.HemisphereLight(0xa8bfe8, 0x121724, 1.6));
  const sun = new THREE.DirectionalLight(0x8fa8dc, 1.05); sun.position.set(-80, 50, -180); scene.add(sun);
  const fill = new THREE.DirectionalLight(0x7a5ecb, 0.50); fill.position.set(10, 20, 60); scene.add(fill);
  const key = new THREE.SpotLight(0xd9ecff, 130, 36, 0.42, 0.6, 1.4);
  key.position.set(0, 1.1, 1.55); key.target.position.set(0, 0.05, 24); scene.add(key, key.target);
  const rim = new THREE.PointLight(0x90d6ff, 18, 7, 2); rim.position.set(1.8, 2.7, -1); scene.add(rim);
  scene.add(camera);
  const eyeFill = new THREE.PointLight(0xdce6ff, 26, 14, 2); eyeFill.position.set(1.2, 1.6, 2.2); camera.add(eyeFill);
  const eyeFill2 = new THREE.PointLight(0xe6ecff, 22, 14, 2); eyeFill2.position.set(-1.7, 0.7, 1.9); camera.add(eyeFill2);
  /* a black bike on a black page needs edges: two green rims pick out the
     bodywork and carry the accent, one from each shoulder */
  const greenRimA = new THREE.PointLight(0x39ff8c, 52, 9, 2); greenRimA.position.set(-2.6, 1.5, -1.2); scene.add(greenRimA);
  const greenRimB = new THREE.PointLight(0x1fd06a, 36, 9, 2); greenRimB.position.set(2.4, 0.9, -2.1); scene.add(greenRimB);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let gltf;
  try { gltf = await loader.loadAsync(src || 'assets/bikes/kawasaki-ninja-zx10r.glb'); }
  catch (e) { stage.remove(); return; }
  const model = gltf.scene;

  const root = new THREE.Group(); scene.add(root);
  const normalized = new THREE.Group(); normalized.add(model);
  /* the model runs along z already; keep it and normalise the size */
  normalized.updateMatrixWorld(true);
  let b = new THREE.Box3().setFromObject(normalized);
  let size = b.getSize(new THREE.Vector3());
  if (size.x > size.z) { normalized.rotation.y = Math.PI / 2; normalized.updateMatrixWorld(true); }
  b = new THREE.Box3().setFromObject(normalized);
  size = b.getSize(new THREE.Vector3());
  /* a phone's stage is short and wide, so the bike is framed larger there */
  const LEN = W() < 520 ? 4.78 : 4.0;
  normalized.scale.setScalar(LEN / Math.max(size.x, size.z));
  normalized.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(normalized);
  const c = b.getCenter(new THREE.Vector3());
  normalized.position.set(-c.x, -b.min.y, -c.z);
  root.add(normalized); root.updateMatrixWorld(true);

  const nb = new THREE.Box3().setFromObject(normalized);
  const noseZ = nb.max.z, tailZ = nb.min.z, top = nb.max.y, halfX = (nb.max.x - nb.min.x) / 2;

  /* the paint: the bodywork and the red stripe get a clearcoat so they carry a
     highlight that moves as the bike turns. Flat colours otherwise read dead. */
  const meshes = [];
  model.traverse(o => { if (o.isMesh) meshes.push(o); });
  const matName = m => (m && m.name ? m.name : '');
  const paint = (mt) => {
    const n = matName(mt);
    /* Kawasaki racing colours, his call: a deep black body with the green as
       the accent, not a green bike with black trim. The red parts become the
       green ones; the bodywork becomes black. */
    if (/Vermelho/i.test(n)) {
      return new THREE.MeshPhysicalMaterial({
        color: 0x24d967, metalness: 0.35, roughness: 0.2, clearcoat: 1,
        clearcoatRoughness: 0.05, envMapIntensity: 2.8,
        emissive: new THREE.Color(0x0e8a3a), emissiveIntensity: 2.2
      });
    }
    /* the bodywork is the green now, the way the real bike distributes it:
       panels green, belly, seat and tail black, the bright green left for the
       stripe and the accents so there are two greens, not one */
    if (/Nardo/i.test(n)) {
      return new THREE.MeshPhysicalMaterial({
        color: 0x189b3c, metalness: 0.5, roughness: 0.22, clearcoat: 1,
        clearcoatRoughness: 0.05, envMapIntensity: 2.6,
        emissive: new THREE.Color(0x07401a), emissiveIntensity: 0.7
      });
    }
    /* the source model ships its carbon as light grey, which is what read as a
       white front mudguard against black bodywork. Carbon is dark. */
    if (/Caborno/i.test(n)) {
      return new THREE.MeshPhysicalMaterial({
        color: 0x0d1013, metalness: 0.55, roughness: 0.34, clearcoat: 0.8,
        clearcoatRoughness: 0.12, envMapIntensity: 1.5
      });
    }
    if (/Black_Piano/i.test(n)) {
      return new THREE.MeshPhysicalMaterial({
        color: 0x050505, metalness: 0.3, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.0
      });
    }
    if (/Espelho|Vidro/i.test(n)) {
      return new THREE.MeshPhysicalMaterial({
        color: 0x0a0d10, metalness: 0.8, roughness: 0.28, envMapIntensity: 1.0
      });
    }
    if (/Dourado/i.test(n)) {
      return new THREE.MeshStandardMaterial({ color: 0xb8891f, metalness: 1, roughness: 0.3, envMapIntensity: 1.8 });
    }
    if (/Metal_Grafite/i.test(n)) {
      return new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.85, roughness: 0.45, envMapIntensity: 1.2 });
    }
    /* the headlamp lenses: the model's own LED part, dark until the lamp comes
       up, then lit from inside so the eyes read as lit glass, not a dot */
    if (/LED/i.test(n)) {
      const led = new THREE.MeshStandardMaterial({
        color: 0xe9fff2, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0,
        metalness: 0.05, roughness: 0.22, envMapIntensity: 1.2
      });
      led.name = n;                 /* the lamp is found by its own part name */
      return led;
    }
    return mt;
  };
  model.traverse(o => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    o.material = Array.isArray(o.material) ? list.map(paint) : paint(list[0]);
    o.userData.orig = o.material;
  });

  /* the parts are the materials. Each group flies in from its own side. */
  const byMat = new Map();
  meshes.forEach(m => {
    const n = matName(Array.isArray(m.material) ? m.material[0] : m.material).replace(/^00_-_Ninja_ZX10R_-_/, '');
    if (!byMat.has(n)) byMat.set(n, []);
    byMat.get(n).push(m);
  });
  const order = ['Pneus', 'Plastico_Vermelho', 'Pintura_Cinza_Nardo', 'Black_Piano', 'Metal', 'Metal_Preto', 'Metal_Grafite', 'Motor', 'Dourado', 'Banco', 'Vidro', 'Espelho', 'LED', 'Borracha', 'Fibra_de_Caborno', 'Plastico_Preto'];
  const groups = [];
  order.forEach(n => { if (byMat.has(n)) { groups.push(byMat.get(n)); byMat.delete(n); } });
  byMat.forEach(list => groups.push(list));

  const ghost = new THREE.MeshBasicMaterial({ color: 0x67c9ff, wireframe: true, transparent: true, opacity: 0, depthWrite: false });
  const parts = groups.map((list, idx) => {
    const away = new THREE.Vector3(
      (idx % 2 ? 1 : -1) * (34 + 7 * idx),
      (idx % 3 - 1) * 22,
      (idx % 2 ? -1 : 1) * (26 + 6 * idx)
    );
    list.forEach(m => {
      m.userData.home = m.position.clone();
      m.userData.homeQ = m.quaternion.clone();
      m.userData.orig = m.material;
      m.material = ghost;
    });
    return { list, away };
  });

  /* the lamp: the model's own LED part, measured, not guessed */
  /* the parts wear the ghost wireframe while they fly in, so the lamp has to be
     found by the material it was painted with, not the one it wears right now */
  const origMat = m => { const mm = m.userData.orig || m.material; return Array.isArray(mm) ? mm[0] : mm; };
  const ledMesh = meshes.find(m => /LED/.test(matName(origMat(m))));
  const ledMat = ledMesh ? origMat(ledMesh) : null;
  /* the lamp part is one strip across the whole nose, so lighting it lit the
     bridge between the eyes as well and the fairing read white in the middle.
     Mask it by its own local width: lit at the two eyes, dark on the bridge. */
  if (ledMat) {
    let hx = 0.4;
    if (ledMesh && ledMesh.geometry) {
      ledMesh.geometry.computeBoundingBox();
      const gb = ledMesh.geometry.boundingBox;
      hx = Math.max(Math.abs(gb.min.x), Math.abs(gb.max.x)) || hx;
    }
    const mA = (0.30 * hx).toFixed(4), mB = (0.52 * hx).toFixed(4);
    ledMat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vLx;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLx = position.x;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vLx;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat lmask = smoothstep(' + mA + ', ' + mB + ', abs(vLx));\ndiffuseColor.rgb *= lmask;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= lmask;');
    };
  }
  const glowTex = (() => {
    const s2 = 128, cv = document.createElement('canvas'); cv.width = cv.height = s2;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(s2 / 2, s2 / 2, 0, s2 / 2, s2 / 2, s2 / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.30, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s2, s2);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const addGlow = (pos, color, size2) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.copy(pos); sp.scale.setScalar(size2); root.add(sp); return sp;
  };
  /* the twin eagle eyes. The model's LED part is one merged mesh across the
     whole nose, so each lamp is a share of that part's own width: two centres,
     not one, and not a guess at a part that is not in the model. */
  let headPt = new THREE.Vector3(0, top * 0.58, noseZ - 0.10);
  const ledBox = ledMesh ? new THREE.Box3().setFromObject(ledMesh) : null;
  if (ledBox) {
    headPt = ledBox.getCenter(new THREE.Vector3());
    headPt.z = ledBox.max.z - 0.02;
  }
  const lampDX = ledBox ? (ledBox.max.x - ledBox.min.x) * 0.27 : 0.22;
  const lampPts = [
    new THREE.Vector3(headPt.x - lampDX, headPt.y, headPt.z),
    new THREE.Vector3(headPt.x + lampDX, headPt.y, headPt.z)
  ];
  const headGlows = lampPts.map(p => addGlow(p, 0xfffdf6, 0.115));
  const headHalos = lampPts.map(p => addGlow(p, 0xffe0ae, 0.25));
  const headLights = lampPts.map(p => {
    const l = new THREE.PointLight(0xfff3d6, 0, 2.6, 2);
    l.position.copy(p); root.add(l); return l;
  });
  /* the danger light. It sat at the very back of the bounding box, which is the
     tyre, so it hung in the air behind the tail as a speck. It belongs on the
     tail unit itself: high on the back, above the tyre, where the lamp is. */
  const tailPt = new THREE.Vector3(0, top * 0.745, tailZ + 0.48);
  /* the danger light is red, and it is only a lamp: a hot core, a red halo and
     the shaft behind it. There is no point light here any more - the red cast
     that coloured the paint and the rear wheel came from one, so the lamp
     glows and the bodywork stays clean. */
  const tailGlow = addGlow(tailPt, 0xffcdb8, 0.62);
  const tailHalo = addGlow(tailPt, 0xff2a12, 1.25);

  /* the beams. A glow sprite alone reads as a dot - his firefly - and a plain
     cone mesh reads as a grey wedge. This is a cone with a shader on it: bright
     where it leaves the lamp, gone at the far end, and soft at its own edges,
     added to the dark instead of drawn on it. */
  const shaft = (len, rad, color) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0);
          vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 uColor; uniform float uOpacity;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ float axial = pow(clamp(vUv.y,0.0,1.0), 2.4);
          float facing = abs(dot(normalize(vN), normalize(vV)));
          float radial = pow(facing, 1.7);
          float a = axial * radial * uOpacity;
          gl_FragColor = vec4(uColor * a, a); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 32, 1, true), mat);
    m.renderOrder = 3; return m;
  };
  const headBeams = lampPts.map(p => {
    const b = shaft(3.4, 0.58, 0xfff6e2);
    b.rotation.x = -Math.PI / 2;                     /* apex on the lamp */
    b.position.copy(normalized.worldToLocal(p.clone())).add(new THREE.Vector3(0, 0, 1.7));
    normalized.add(b); return b;
  });
  const tailBeam = shaft(2.6, 0.66, 0xff2a12);
  tailBeam.rotation.x = Math.PI / 2;
  tailBeam.position.copy(normalized.worldToLocal(tailPt.clone())).add(new THREE.Vector3(0, 0, -1.30));
  normalized.add(tailBeam);

  /* the sweep: one light running tail to nose, handing each part its material */
  const beam = new THREE.PointLight(0xfff3d6, 0, 3.2, 2);
  root.add(beam);

  const T = { fly: 0.15, stagger: 0.11, dur: 1.0, sweep: 0.15, head: 0.55 };
  const TURN = (Math.PI * 2) / 14;
  const totalFly = T.fly + T.stagger * (parts.length - 1) + T.dur;
  const tSweep = totalFly + T.sweep;
  const tHead = tSweep + 0.85;

  let t0 = performance.now(), raf = 0, running = true;
  const draw = () => renderer.render(scene, camera);

  let spin = 0, lastNow = 0, armed = false, hovered = false, dragging = false, dragX = 0, dragSpin = 0;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const el = renderer.domElement;
  const overBike = ev => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
    ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(meshes, false).length > 0;
  };
  const advance = now => {
    const dt = lastNow ? Math.min(0.08, (now - lastNow) / 1000) : 0;
    lastNow = now;
    if (!dragging && !hovered) spin += dt * TURN;
    root.rotation.y = spin;
  };
  el.addEventListener('pointermove', ev => {
    if (!armed) return;
    if (dragging) { spin = dragSpin + (ev.clientX - dragX) * 0.011; return; }
    hovered = ev.pointerType === 'touch' ? false : overBike(ev);
    el.style.cursor = hovered ? 'grab' : '';
  }, { passive: true });
  el.addEventListener('pointerdown', ev => {
    if (!armed || !overBike(ev)) return;
    dragging = true; dragX = ev.clientX; dragSpin = spin;
    el.style.cursor = 'grabbing';
    try { el.setPointerCapture(ev.pointerId); } catch (e) {}
  });
  const letGo = () => { dragging = false; el.style.cursor = ''; };
  el.addEventListener('pointerup', letGo);
  el.addEventListener('pointercancel', letGo);
  el.addEventListener('pointerleave', () => { if (!dragging) { hovered = false; el.style.cursor = ''; } });

  const frame = now => {
    if (!running) return;
    const t = (now - t0) / 1000;
    parts.forEach((p, idx) => {
      const s = T.fly + T.stagger * idx;
      const k = clamp01((t - s) / T.dur);
      if (k >= 1) {
        if (!p.done) { p.done = true; p.list.forEach(m => { m.position.copy(m.userData.home); m.quaternion.copy(m.userData.homeQ); }); }
        return;
      }
      const e = easeBack(k);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((1 - easeOut(k)) * (idx % 2 ? 0.6 : -0.6), (1 - easeOut(k)) * (idx % 2 ? -0.8 : 0.8), 0));
      p.list.forEach(m => {
        m.position.copy(m.userData.home).addScaledVector(p.away, 1 - e);
        m.quaternion.copy(m.userData.homeQ).multiply(q);
      });
    });
    const ghostIn = clamp01((t - T.fly) / 0.5);
    const sweepK = clamp01((t - tSweep) / 0.9);
    ghost.opacity = 0.85 * ghostIn * (1 - clamp01((t - tSweep) / 0.55));
    if (t >= tSweep) {
      meshes.forEach(m => {
        if (m.material === m.userData.orig) return;
        const box = new THREE.Box3().setFromObject(m);
        const z = box.getCenter(new THREE.Vector3()).z;
        const rel = clamp01((tailZ - z) / Math.max(0.001, tailZ - noseZ));
        if (sweepK >= rel) m.material = m.userData.orig;
      });
      beam.intensity = 26 * Math.sin(Math.PI * clamp01((t - tSweep) / 0.9));
      beam.position.set(0, 0.95, tailZ + (noseZ - tailZ) * clamp01((t - tSweep) / 0.9));
    }
    if (t >= tHead) { armed = true; advance(now); } else lastNow = now;
    const hk = clamp01((t - tHead) / 0.5);
    if (hk > 0) {
      const breath = 0.86 + 0.14 * Math.sin((t - tHead) * 1.5);
      headGlows.forEach(g => { g.material.opacity = 0.95 * hk * breath; g.scale.setScalar(0.115 + 0.04 * hk * breath); });
      headHalos.forEach(h => { h.material.opacity = 0.34 * hk * breath; h.scale.setScalar(0.25 + 0.08 * hk * breath); });
      headLights.forEach(l => { l.intensity = 4.5 * hk * breath; });
      headBeams.forEach(b => { b.material.uniforms.uOpacity.value = 0.8 * hk * breath; });
      if (ledMat) ledMat.emissiveIntensity = 1.5 * hk * breath;
      const tp = 0.84 + 0.16 * Math.sin(t * 1.9);
      tailBeam.material.uniforms.uOpacity.value = 0.95 * hk * tp;
      tailGlow.material.opacity = 0.95 * hk * tp;
      tailHalo.material.opacity = 0.42 * hk * tp;
    }
    draw();
    if (t < tHead + 2.2) raf = requestAnimationFrame(frame);
    else { running = false; loop(); }
  };

  let loopOn = false;
  const loop = () => {
    loopOn = true;
    const tick = now => {
      if (!loopOn) return;
      const t = (now - t0) / 1000;
      advance(now);
      const breath = 0.86 + 0.14 * Math.sin((t - tHead) * 1.5);
      headGlows.forEach(g => { g.material.opacity = 0.95 * breath; });
      headHalos.forEach(h => { h.material.opacity = 0.34 * breath; });
      headLights.forEach(l => { l.intensity = 4.5 * breath; });
      headBeams.forEach(b => { b.material.uniforms.uOpacity.value = 0.8 * breath; });
      if (ledMat) ledMat.emissiveIntensity = 1.5 * breath;
      const tp = 0.84 + 0.16 * Math.sin(t * 1.9);
      tailBeam.material.uniforms.uOpacity.value = 0.95 * tp;
      tailGlow.material.opacity = 0.95 * tp;
      tailHalo.material.opacity = 0.42 * tp;
      draw();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (reduce) {
      meshes.forEach(m => { if (m.userData.orig) m.material = m.userData.orig; });
      ghost.opacity = 0; beam.intensity = 0;
      headGlows.forEach(g => { g.material.opacity = 0.95; });
      headHalos.forEach(h => { h.material.opacity = 0.34; });
      headLights.forEach(l => { l.intensity = 4.5; });
      if (ledMat) ledMat.emissiveIntensity = 1.5;
      tailGlow.material.opacity = 0.95; tailHalo.material.opacity = 0.42;
      headBeams.forEach(b => { b.material.uniforms.uOpacity.value = 0.8; }); tailBeam.material.uniforms.uOpacity.value = 0.95;
      root.rotation.y = 0.6; draw(); return;
    }
    t0 = performance.now(); raf = requestAnimationFrame(frame);
  };
  draw();
  requestAnimationFrame(start);

  addEventListener('resize', () => {
    renderer.setSize(W(), H());
    camera.aspect = W() / H(); frameCam();
    if (!running) draw();
  }, { passive: true });

  window.__bike = { get spin() { return spin; }, get armed() { return armed; }, set(a) { spin = a; root.rotation.y = a; draw(); } };
}
