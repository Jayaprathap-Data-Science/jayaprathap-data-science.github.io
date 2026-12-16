/* The Honda CB750 on the 35 Years page. Parked on its side stand, with no
   movement or scroll effect. Its scene is redrawn only when the layout changes. */
import * as THREE from './vendor/three/build/three.module.js';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';

export async function mountParkedBike(host, src) {
  const canvas = document.createElement('canvas');
  canvas.className = 'parked-bike';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  camera.position.z = 800;
  let renderer, gltf;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src);
  } catch (err) {
    renderer?.dispose();
    return;
  }
  const stage = host.querySelector('.parked-stage');
  const visual = stage.querySelector('.repair-visual');
  const actor = visual.querySelector('.repair-mechanic');
  const control = stage.querySelector('.repair-toggle');   // optional: the shipped UI no longer carries it
  const shade = document.createElement('span');
  shade.className = 'repair-shadow'; shade.setAttribute('aria-hidden', 'true');
  visual.appendChild(shade);
  visual.prepend(canvas);
  // Each shot is registered to a different place on the same parked bike.
  // Actor anchors are fractions of the transparent pose art; targets are in bike widths.
  const takes = [
    {name:'engine', x:.045, y:.33, scale:.53, u:.789, v:.445},
    {name:'wheel',  x:-.250, y:.142, scale:.43, u:.86, v:.63},
    {name:'brake', x:.2946, y:.1459, scale:.40, u:.6917, v:.6333, lamp:[.810,.558]},
  ];
  const asset = (name, still) => new URL(`./assets/repair/${name}${still ? '-still' : ''}.webp`, import.meta.url);
  let take = 0;
  let layoutActor = () => {};
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  scene.add(new THREE.HemisphereLight(0xbfd0ee, 0x151517, 1.5));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.0);
  key.position.set(-2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 0.9);
  rim.position.set(3, 1.5, -4); scene.add(rim);
  // The inspection lamp in Appa's hand is a real light in the scene, so the
  // brake drum, spokes and tyre are lit and shaded by it, not by a painted glow.
  const torch = new THREE.PointLight(0xffb45e, 0, 260, 1.4);
  scene.add(torch);

  const placement = new THREE.Group();
  const lean = new THREE.Group();
  scene.add(placement);
  placement.add(lean);
  lean.add(gltf.scene);
  lean.rotation.x = .12;
  gltf.scene.rotation.y = Math.PI / 2 + .08;

  // The original model has a deployed double-legged stand. The edited mesh
  // removes it. Fit a single support on the left, under the frame near the crank.
  const modelFrame = gltf.scene.children[0].children[0];
  const standTop = new THREE.Vector3(-.108, .15, .235);
  const standFoot = new THREE.Vector3(-.259, .035, .033);
  const strut = standFoot.clone().sub(standTop);
  const steel = new THREE.MeshStandardMaterial({color:0x434951, roughness:.39, metalness:.48});
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(.013,.010,strut.length(),10), steel);
  leg.position.copy(standTop).lerp(standFoot, .5);
  leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), strut.normalize());
  modelFrame.add(leg);
  const toe = new THREE.Mesh(new THREE.BoxGeometry(.043,.031,.009), steel);
  toe.position.copy(standFoot);
  modelFrame.add(toe);
  const mount = new THREE.Mesh(new THREE.BoxGeometry(.034,.041,.032), steel);
  mount.position.copy(standTop); modelFrame.add(mount);

  const base = new THREE.Box3().setFromObject(lean, true);
  const size = base.getSize(new THREE.Vector3());
  const center = base.getCenter(new THREE.Vector3());
  const wrap = host.querySelector('.wrap');
  const draw = () => {
    const {width:w, height:h} = stage.getBoundingClientRect();
    if (!w || !h) return;
    const bikeWidth = Math.min(w * .86, h * 1.37, 610);
    const scale = bikeWidth / size.x;
    const bikeCenter = w * .52;
    const bikeFloor = h * (w < 600 ? .75 : .87);
    renderer.setSize(w, h, false);
    camera.left = -w/2; camera.right = w/2; camera.top = h/2; camera.bottom = -h/2;
    camera.updateProjectionMatrix();
    placement.scale.setScalar(scale);
    placement.position.set(bikeCenter - w/2 - center.x * scale,
      h/2 - bikeFloor - base.min.y * scale, -center.z*scale);
    layoutActor = () => {
      const p = takes[take];
      const targetX = bikeCenter + bikeWidth * p.x;
      const targetY = bikeFloor - bikeWidth * p.y;
      const actorW = bikeWidth * p.scale;
      stage.style.setProperty('--repair-w', actorW + 'px');
      stage.style.setProperty('--repair-x', (targetX - p.u * actorW) + 'px');
      stage.style.setProperty('--repair-y', (targetY - p.v * actorW * 1.25) + 'px');
      if (p.lamp) {
        shade.style.width = (actorW * .42) + 'px';
        shade.style.height = (actorW * .26) + 'px';
        shade.style.left = (targetX - actorW * .13 - actorW * .21) + 'px';
        shade.style.top = (targetY + actorW * .04 - actorW * .13) + 'px';
        shade.style.opacity = '.55';
        torch.position.set(targetX + (p.lamp[0] - p.u) * actorW - w / 2,
          h / 2 - (targetY + (p.lamp[1] - p.v) * actorW * 1.25), 90);
      }
    };
    layoutActor();
    renderer.render(scene, camera);
  };
  draw();
  const observer = new ResizeObserver(draw);
  observer.observe(stage);
  observer.observe(wrap);

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let allowed = !motion.matches, visible = false, running = false, timer = 0;
  let clips, epoch = 0;
  const ready = () => clips ??= Promise.all(takes.map(async p => {
    const r = await fetch(asset(p.name, false));
    if (!r.ok) throw new Error('Repair animation not available');
    const blob = await r.blob();
    const preloaded = new Image();
    const url = URL.createObjectURL(blob);
    try { preloaded.src = url; await preloaded.decode(); } finally { URL.revokeObjectURL(url); }
    return blob;
  }));
  let playingURL, torchBeat = 0;
  const select = blob => {
    if (playingURL) URL.revokeObjectURL(playingURL);
    playingURL = blob && URL.createObjectURL(blob);
    actor.src = playingURL || asset(takes[take].name, true);
    stage.dataset.take = takes[take].name;
    shade.style.opacity = takes[take].lamp ? '.55' : '0';
    layoutActor();
    const lit = takes[take].name === 'brake';
    clearInterval(torchBeat);
    torch.intensity = lit ? 11 : 0;
    if (lit && playingURL) {
      const t0 = performance.now();
      torchBeat = setInterval(() => {
        torch.intensity = 11 + 1.1 * Math.sin((performance.now() - t0) / 240);
        renderer.render(scene, camera);
      }, 300);
    }
    renderer.render(scene, camera);
  };
  const label = () => {
    const ta = document.documentElement.lang === 'ta';
    if (control) control.textContent = allowed ? (ta ? 'அசைவை நிறுத்து' : 'Stop animation') : (ta ? 'அசைவைக் காட்டு' : 'Play animation');
  };
  const playTake = images => {
    if (!running) return;
    select(images[take]);
    visual.classList.remove('repair-cut');
    timer = setTimeout(() => {
      if (!running) return;
      visual.classList.add('repair-cut');
      timer = setTimeout(() => {
        if (!running) return;
        take = (take + 1) % takes.length;
        playTake(images);
      }, 155);
    }, 2950);
  };
  const settle = () => {
    const wantsMotion = allowed && visible && !document.hidden;
    label();
    if (!wantsMotion && running) {
      running = false;
      epoch++;
      clearTimeout(timer);
      visual.classList.remove('repair-cut');
      select();
    } else if (wantsMotion && !running) {
      running = true;
      const thisRun = ++epoch;
      ready().then(images => { if (running && epoch === thisRun) playTake(images); }).catch(() => {
        if (epoch !== thisRun) return;
        allowed = false;
        running = false;
        if (control) control.hidden = true;
        select();
      });
    }
  };
  if (control) control.hidden = motion.matches;
  select();
  label();
  if (control) control.addEventListener('click', () => { allowed = !allowed; settle(); });
  document.addEventListener('site-language-change', label);
  document.addEventListener('visibilitychange', settle);
  motion.addEventListener('change', () => { allowed = !motion.matches; if (control) control.hidden = motion.matches; settle(); });
  const inView = new IntersectionObserver(es => {
    visible = es.some(e => e.isIntersecting);
    settle();
  }, {threshold:.24});
  inView.observe(stage);
}
