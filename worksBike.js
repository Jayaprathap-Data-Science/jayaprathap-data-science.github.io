/* The Harley-Davidson Custom Bobber on the Works page.
   Same parked-bike treatment as the CB750 on the Years page: one ortho
   camera, the same three lights, fitted to its stage and redrawn only when
   the layout changes. Appa's illustrated character stands at the machine
   and alternates between two expressions - spanner raised, finding the
   fault, and notepad out, writing it down. */
import * as THREE from './vendor/three/build/three.module.js';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';

export async function mountWorksBike(stage, src) {
  const canvas = document.createElement('canvas');
  canvas.className = 'works-bike';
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
  stage.prepend(canvas);
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  scene.add(new THREE.HemisphereLight(0xbfd0ee, 0x151517, 1.5));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.0);
  key.position.set(-2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 0.9);
  rim.position.set(3, 1.5, -4); scene.add(rim);

  const placement = new THREE.Group();
  scene.add(placement);
  placement.add(gltf.scene);
  gltf.scene.rotation.y = .10;

  const base = new THREE.Box3().setFromObject(placement, true);
  const size = base.getSize(new THREE.Vector3());
  const center = base.getCenter(new THREE.Vector3());
  const draw = () => {
    const {width: w, height: h} = stage.getBoundingClientRect();
    if (!w || !h) return;
    // on a phone the bike fills the width edge to edge, so the four places
    // he works at are far enough apart to read as a walk around it
    const bikeWidth = w < 620 ? Math.min(w * .97, h * 1.9, 700) : Math.min(w * .88, h * 1.36, 600);
    const scale = bikeWidth / size.x;
    renderer.setSize(w, h, false);
    camera.left = -w / 2; camera.right = w / 2; camera.top = h / 2; camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
    placement.scale.setScalar(scale);
    placement.position.set(w * .48 - w / 2 - center.x * scale,
      h / 2 - h * .86 - base.min.y * scale, -center.z * scale);
    renderer.render(scene, camera);
  };
  draw();
  new ResizeObserver(draw).observe(stage);

  const poses = [...stage.querySelectorAll('.works-appa')];
  if (poses.length > 1) {
    // Both poses live in the page and stay decoded, so the swap is a class
    // toggle - never a blank frame while a new image arrives.
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let i = 0, timer = 0;
    const step = () => {
      poses[i].classList.remove('on');
      i = (i + 1) % poses.length;
      poses[i].classList.add('on');
    };
    const start = () => {
      if (timer || reduce.matches) return;
      timer = setInterval(step, 2600);
    };
    const stop = () => { clearInterval(timer); timer = 0; };
    new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) start(); else stop();
    }, {threshold: .2}).observe(stage);
    document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  }
}
