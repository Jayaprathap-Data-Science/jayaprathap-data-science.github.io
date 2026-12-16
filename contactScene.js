/* The lift on the Contact page.
   A bike is ridden up a ramp like this to be lifted and worked on, so the
   closing page is the shop at work rather than a card: the red Ducati stands on
   the deck, and Appa acts out the three ways work arrives. Geometry only - the
   ramp is built here, not bought - and the bike is the site's own V4R.
   One ortho camera, redrawn on layout only, so it costs nothing per frame. */
import * as THREE from './vendor/three/build/three.module.js';
import { GLTFLoader } from './vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './vendor/three/examples/jsm/libs/meshopt_decoder.module.js';

const DECK = 1.05;          // height of the flat top the bike stands on

export async function mountContactScene(stage, src) {
  const canvas = document.createElement('canvas');
  canvas.className = 'contact-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 2000);
  camera.position.set(0, 0, 400);   // looks down -z at the rig's own origin
  let renderer, gltf;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(src);
  } catch (err) {
    renderer?.dispose();
    return;
  }
  renderer.setClearAlpha(0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  scene.add(new THREE.HemisphereLight(0xbfd0ee, 0x151517, 1.35));
  const key = new THREE.DirectionalLight(0xfff2dc, 2.45);
  key.position.set(-2.4, 3.4, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fc4ff, 1.0);
  rim.position.set(3, 1.6, -4); scene.add(rim);
  /* a warm fill from the camera side, so the red fairing is lit rather than only
     outlined against the black */
  const fill = new THREE.DirectionalLight(0xffe6d2, 0.9);
  fill.position.set(2.4, 1.1, 3.4); scene.add(fill);
  /* The bike is a metal model: with no environment map every metalness-1 part
     renders black, which is what made it read as underlit. A small warm gradient
     through PMREM gives the paint and the chrome something to reflect. */
  const pm = new THREE.PMREMGenerator(renderer);
  {
    const ew = 64, eh = 32, data = new Uint8Array(ew * eh * 4);
    for (let y = 0; y < eh; y++) {
      const t2 = y / (eh - 1);
      for (let x = 0; x < ew; x++) {
        const i = (y * ew + x) * 4;
        data[i] = 34 + (170 - 34) * t2;
        data[i + 1] = 31 + (158 - 31) * t2;
        data[i + 2] = 29 + (150 - 29) * t2;
        data[i + 3] = 255;
      }
    }
    const et = new THREE.DataTexture(data, ew, eh, THREE.RGBAFormat);
    et.mapping = THREE.EquirectangularReflectionMapping;
    et.colorSpace = THREE.SRGBColorSpace; et.needsUpdate = true;
    scene.environment = pm.fromEquirectangular(et).texture; et.dispose();
  }
  scene.environmentIntensity = 1.15;

  /* the lift: a single-post hydraulic service lift, the thing a two-wheeler
     mechanic actually raises a bike on. Built rather than implied - a heavy base
     plate, a column with a telescoping ram and a collar, a pair of crossed scissor
     arms under the deck, the platform with a warning lip on both long edges, the
     flap the bike is pushed up, and a foot pedal. Chunky plates and a rounded
     column keep it in the same cartoon register as Appa. */
  const lift = new THREE.Group();
  lift.position.x = 1.32;                       // the platform sits under the bike
  const paint   = new THREE.MeshStandardMaterial({color: 0xc0392b, roughness: .46, metalness: .22});
  const paintD  = new THREE.MeshStandardMaterial({color: 0x7d2419, roughness: .55, metalness: .28});
  const steel   = new THREE.MeshStandardMaterial({color: 0x33383f, roughness: .52, metalness: .38});
  const deckMat = new THREE.MeshStandardMaterial({color: 0x4a5058, roughness: .58, metalness: .30});
  const warn    = new THREE.MeshStandardMaterial({color: 0xf2b21a, roughness: .50, metalness: .10});
  const slab = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); lift.add(m); return m;
  };
  /* the base: a wide casting on the floor and a painted plinth above it */
  slab(1.34, 0.10, 0.90, paintD, 0, 0.05, 0);
  slab(1.12, 0.08, 0.72, paint,  0, 0.14, 0);
  /* the column: painted post, steel collar, bare ram coming out of it */
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.140, 0.66, 18), paint);
  post.position.set(0, 0.51, 0); lift.add(post);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.160, 0.160, 0.09, 18), steel);
  collar.position.set(0, 0.78, 0); lift.add(collar);
  const ramRod = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.30, 14), deckMat);
  ramRod.position.set(0, 0.95, 0); lift.add(ramRod);
  /* the scissor: two crossed arms between the column and the deck - the shape
     that makes it read as a lift rather than a table on a post */
  const arm = (ang, x, y, len) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.075, 0.11), steel);
    m.position.set(x, y, 0); m.rotation.z = ang; lift.add(m); return m;
  };
  arm( 0.55, 0, 0.90, 0.86);
  arm(-0.55, 0, 0.90, 0.86);
  /* the platform, its warning lips, and the flap down to the floor */
  slab(1.90, 0.10, 1.10, deckMat, 0, DECK, 0);
  slab(1.90, 0.06, 0.05, warn, 0, DECK + 0.08,  0.55);
  slab(1.90, 0.06, 0.05, warn, 0, DECK + 0.08, -0.55);
  /* a short plate hooked off the deck edge, not a long run: it reads as the
     flap a bike is pushed up, and it stays clear of Appa standing at the side */
  const flap = slab(1.15, 0.10, 0.92, deckMat, -1.35, 0.58, 0);
  flap.rotation.z = 1.00;
  const nose = slab(0.20, 0.11, 0.92, warn, -1.66, 0.10, 0);
  nose.rotation.z = 1.00;
  /* the foot pedal that raises it */
  slab(0.17, 0.05, 0.34, warn, 0.54, 0.21, 0);
  scene.add(lift);

  /* the bike, standing on the deck */
  const rig = new THREE.Group();
  rig.add(lift);
  gltf.scene.rotation.y = 0;   // side on, so the machine reads as a profile on the lift
  const bike = new THREE.Group();
  bike.add(gltf.scene);
  rig.add(bike);
  scene.add(rig);

  gltf.scene.updateMatrixWorld(true);   // the yaw above has to be in the matrices first
  /* the model carries hidden glow cards, and a plain Box3 counts them: that made
     the bike measure 76 units long and the fit blew up. Measure only what is
     actually drawn. */
  const visibleBox = root => {
    const b = new THREE.Box3(), t = new THREE.Box3();
    root.traverse(o => {
      if (!o.isMesh || o.visible === false || /_glows?$/i.test(o.name || '')) return;
      if (!o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      b.union(t);
    });
    return b;
  };
  /* do not trust the model's units: normalise it to a real machine, about 2.1 m
     long, then place it by its own measured box */
  const rawSize = visibleBox(gltf.scene).getSize(new THREE.Vector3());
  gltf.scene.scale.setScalar(2.10 / Math.max(rawSize.x, rawSize.z, 1e-6));
  gltf.scene.updateMatrixWorld(true);
  const box = visibleBox(gltf.scene);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  bike.position.set(1.32 - centre.x, (DECK + 0.05) - box.min.y, -centre.z);

  /* one box for the whole rig, lift and machine, so the fit is to what is seen */
  rig.updateMatrixWorld(true);
  const rigBox = visibleBox(rig);
  const rigSize = rigBox.getSize(new THREE.Vector3());
  const rigCentre = rigBox.getCenter(new THREE.Vector3());

  const draw = () => {
    const {width: w, height: h} = stage.getBoundingClientRect();
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.left = -w/2; camera.right = w/2; camera.top = h/2; camera.bottom = -h/2;
    camera.updateProjectionMatrix();
    const s = Math.min((w * 0.86) / rigSize.x, (h * 0.80) / rigSize.y);
    rig.scale.setScalar(s);
    /* the ortho frustum is already centred on the stage, so the rig is centred in
       world units, not in pixels */
    rig.position.set(-rigCentre.x * s, -rigCentre.y * s, 0);
    renderer.render(scene, camera);
  };
  stage.appendChild(canvas);
  draw();
  /* the stage can still be mid-layout when this mounts, so draw once more after
     the browser has settled and again on any resize */
  requestAnimationFrame(draw);
  addEventListener('resize', draw, {passive: true});
  const ro = new ResizeObserver(draw);
  ro.observe(stage);
  stage.__contact = {renderer, scene, camera, rig, rigSize, rigCentre, size, centre, box};
}
