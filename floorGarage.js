/* The Floor page: his garage, standing in it.

   The room is the showroom model Appa sent, kept at its own 1:1 metre scale and
   re-tinted to the site's palette; its own emissive ceiling panel is the light
   source. The four bikes are normalised to 2.2 m long and set in a U - the two
   arms facing each other across the mouth, the back pair facing out - and Appa
   stands at the mouth looking across them, then folds his arms.

   Everything is built once, on demand: the section only mounts when it comes
   near the viewport, the same way the Works bike does. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const GARAGE = 'assets/garage/garage-showroom.glb';
/* Four machines in one rank, parked at the same angle the way a showroom lines
   them up. They used to be a U with two of them set back, which meant the view
   only ever came close to the front pair and he never saw the CB750 or the
   Ninja. In one rank every machine is the nearest one at some point of the
   sweep, and the room and its staircase are left exactly as they are. */
const BIKES = [
  ['v4r',    'optimized/bike.glb',                    {x:-2.10, z: 1.10, yaw: 62}],
  ['cb750',  'assets/bikes/cb750f-1970.glb',          {x:-0.70, z: 1.10, yaw: 62}],
  ['ninja',  'assets/bikes/kawasaki-ninja-zx10r.glb', {x: 0.70, z: 1.10, yaw: 62}],
  ['harley', 'assets/bikes/harley-custom-bobber.glb', {x: 2.10, z: 1.10, yaw: 62}]
];
const TINT = {
  'Material.003': [0x1b1c21, .96, 0],
  'Material.002': [0x15171b, .9, 0],
  'Material.004': [0x101115, .95, 0],
  'Material.007': [0x14151a, .62, .04],
  'Material':     [0x0e0f12, .97, 0],
  'Material.006': [0x0d0e11, .97, 0],
  'ringhiera':    [0x2b2e35, .36, .7],
  'Material.008': [0x23262c, .42, .55],
  'material_0':   [0x1d2026, .45, .5]
};


/* ---------- the dressing ----------
   A real workshop, built from plain geometry so nothing is bought or borrowed:
   a bench with a chest under it, a peg rack with the tools on it, tyres stacked
   where they get stacked, oil and a drum by the wall. All of it sits in the same
   dark palette as the room, and only the key light picks it out. His logo goes on
   the walls where a shop would hang its board - one over the bench, one on the
   back wall, one by the way in - never as wallpaper. */
const MAT = (c, r = .72, m = .12) =>
  new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m});

function slab(parent, w, h, d, x, y, z, c, ry = 0, r = .72, m = .12) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT(c, r, m));
  mesh.position.set(x, y, z);
  mesh.rotation.y = ry;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function drum(parent, x, y, z, rad, h, c, rx = 0) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, h, 18), MAT(c, .55, .45));
  mesh.position.set(x, y, z);
  mesh.rotation.x = rx;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

async function dress(scene) {
  const props = new THREE.Group();
  props.name = 'workshop dressing';
  scene.add(props);

  /* Kit sits where a shop keeps it and where the camera can read it: the bench
     against the left wall with its tool board behind it, tyres and drums on the
     right. Nothing crosses a bike's footprint (the arms of the U run x -3.25..-1.05
     and 1.05..3.25 at z 1.35; the back pair x -2.25..2.25 at z -2.45). */
  const steel = 0x272b33, dark = 0x191c22, red = 0x6b1f1f, tyre = 0x0b0c0e,
        wood = 0x2b2118;

  const bench = new THREE.Group();
  bench.position.set(-3.9, 0, .55);
  props.add(bench);
  slab(bench, 2.0, .1, .78, -.05, .92, 0, wood, 0, .9, .03);            // top
  for (const s of [-1, 1]) {
    slab(bench, .1, .92, .1, s*.98, .46, -.3, steel);
    slab(bench, .1, .92, .1, s*.98, .46, .3, steel);
  }
  slab(bench, 2.0, .05, .68, 0, .17, 0, steel);                        // shelf under it
  /* the chest that lives under a bench */
  slab(bench, 1.02, .8, .58, -.45, .4, .02, red, 0, .62, .28);
  for (let i = 0; i < 4; i++)
    slab(bench, .88, .15, .04, -.45, .13 + i*.19, .31, 0x7d2727, 0, .58, .3);
  /* a vice at one end, oil at the other */
  slab(bench, .24, .16, .24, .82, 1.05, 0, steel, 0, .5, .55);
  slab(bench, .1, .1, .26, .82, 1.12, 0, 0x363c45, 0, .5, .55);
  for (const [ox, oz, h] of [[.34, -.16, .32], [.44, .12, .24]]) {
    drum(bench, ox, .92 + h/2, oz, .085, h, 0x2f2d24);
    slab(bench, .04, .1, .04, ox + .07, .92 + h + .03, oz, 0x2f2d24);
  }

  /* the tool board behind the bench, standing on its own legs */
  const rack = new THREE.Group();
  rack.position.set(-3.9, 0, -.62);
  props.add(rack);
  slab(rack, 2.2, 1.3, .06, 0, 1.92, 0, steel, 0, .85, .08);           // board
  for (const s of [-1, 1]) slab(rack, .08, 1.95, .08, s*1.02, .97, 0, steel);
  for (let i = 0; i < 6; i++) {
    const x = -.86 + i*.345;
    slab(rack, .045, .44, .03, x, 2.12, .05, 0x545c67, 0, .42, .55);   // spanner shaft
    slab(rack, .16, .14, .03, x, 2.36, .05, 0x545c67, 0, .42, .55);    // its jaw
  }
  slab(rack, .46, .24, .05, .55, 1.5, .05, 0x3d2c1b, 0, .88, .06);     // mallet head
  slab(rack, .05, .3, .05, .55, 1.72, .05, 0x3d2c1b, 0, .88, .06);

  /* tyres, stacked where they get stacked, right of the U */
  for (let i = 0; i < 4; i++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(.3, .1, 8, 20), MAT(0x111214, 1, 0));
    t.position.set(4.15, .1 + i*.21, .2);
    t.rotation.x = Math.PI/2;
    t.castShadow = true; t.receiveShadow = true;
    props.add(t);
  }
  drum(props, 4.6, .42, -1.5, .28, .84, 0x222b37);
  drum(props, 4.15, .12, -2.05, .15, .24, 0x2e382d);

  /* two lamps of his own, so the kit reads without lifting the whole room */
  for (const [x, y, z, i2] of [[-3.9, 2.4, .3, 13], [4.1, 2.15, .1, 17]]) {
    const lamp = new THREE.PointLight(0xffd7a6, i2, 7, 2);
    lamp.position.set(x, y, z);
    props.add(lamp);
  }

  /* his board, where a shop hangs it: over the tool bench, and on the back wall */
  try {
    const tex = await new THREE.TextureLoader().loadAsync('assets/logo-mark-light.png');
    tex.colorSpace = THREE.SRGBColorSpace;
    const sign = (w, x, y, z, ry) => {
      /* a board, the way a shop mounts one: a matte slab with an edge that catches
         the room's light, and the mark painted on it - lit by the hall, not a lamp
         of its own, so it sits in the wall instead of floating in front of it */
      const plate = new THREE.Mesh(new THREE.BoxGeometry(w * 1.1, w * .36, .05),
        new THREE.MeshStandardMaterial({color: 0x14161a, roughness: .95, metalness: .04}));
      plate.position.set(x, y, z - .03);
      plate.rotation.y = ry;
      plate.castShadow = true;
      plate.receiveShadow = true;
      props.add(plate);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .28),
        new THREE.MeshStandardMaterial({
          map: tex, transparent: true, roughness: .88, metalness: 0, color: 0x8f8f8f,
          emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .14
        }));
      m.position.set(x + Math.sin(ry) * .035, y, z + Math.cos(ry) * .035);
      m.rotation.y = ry;
      props.add(m);
      return m;
    };
    sign(1.7, -3.9, 2.72, -.58, 0);       // over the tool board
    sign(2.2, 2.9, 2.2, -3.72, 0);        // the partition behind the bikes
  } catch (err) {}
  return props;
}

export async function mountFloorGarage(stage) {
  const canvas = document.createElement('canvas');
  canvas.className = 'floor-garage';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08080a);
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
  } catch (err) { return; }
  renderer.setClearColor(0x08080a, 1);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  /* nothing in this room moves, so the shadow map is baked once after the set is
     built instead of being re-rendered on every frame - it halves the geometry
     the renderer submits per frame */
  renderer.shadowMap.autoUpdate = false;
  stage.prepend(canvas);

  const camera = new THREE.PerspectiveCamera(60, 1, .1, 300);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

  /* his room, kept whole, re-tinted dark so it sits with the rest of the site */
  try {
    const gg = await loader.loadAsync(GARAGE);
    gg.scene.traverse(n => {
      if (!n.isMesh) return;
      n.castShadow = false; n.receiveShadow = true;
      if (n.material && n.material.name === 'Material.001') {
        /* the panel is the room's source: it has to read as a lit surface, not a
           white rectangle punched out of the frame, so it goes through the same
           tone map as everything else and sits under clipping */
        n.material = new THREE.MeshStandardMaterial({
          color: 0x141414, emissive: 0xffe3bb, emissiveIntensity: 1.05,
          roughness: .85, metalness: 0
        });
        return;
      }
      const t = n.material && TINT[n.material.name];
      if (t) n.material = new THREE.MeshStandardMaterial({color:t[0], roughness:t[1], metalness:t[2]});
    });
    scene.add(gg.scene);
  } catch (err) { return; }

  let dressing = null;
  try { dressing = await dress(scene); } catch (err) {}

  /* his ceiling panel is the key light; the rest only shapes the fall-off */
  const key = new THREE.PointLight(0xffe9c8, 88, 26, 2);
  key.position.set(0, 3.35, 0.2); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0012; key.shadow.camera.far = 24;
  scene.add(key);
  const side = new THREE.PointLight(0xffe2b8, 64, 18, 2); side.position.set(3.4, 3.0, 1.2); scene.add(side);
  const back = new THREE.PointLight(0xffd9a8, 34, 12, 2); back.position.set(0, 2.6, -2.2); scene.add(back);
  const front = new THREE.PointLight(0xffdcae, 10, 9, 2); front.position.set(0, 1.9, 4.6); scene.add(front);
  const cool = new THREE.DirectionalLight(0x9fc4ff, .38); cool.position.set(-1, 3.2, 9); scene.add(cool);
  scene.add(new THREE.HemisphereLight(0x2a3242, 0x0a0a0c, .34));
  /* the far end of the hall falls away instead of ending in a hard edge */
  scene.fog = new THREE.FogExp2(0x08090b, .040);
  /* the staircase sits behind the U's back opening: lift it a little so it reads as depth */
  const stair = new THREE.PointLight(0xffdcb4, 74, 14, 2); stair.position.set(2.6, 2.3, -4.4); scene.add(stair);
  /* a work lamp over the bench, so the near wall reads as a wall with a bench on
     it rather than a void when the view turns that way */
  const lamp = new THREE.PointLight(0xffcf9a, 16, 9, 2); lamp.position.set(-3.6, 1.9, 0.2); scene.add(lamp);

  /* the U */
  const group = new THREE.Group();
  group.position.set(0, 0, 0.6)   // the U sits on the hall's centre line;
  scene.add(group);
  /* the three machines are fetched together, not one after another: on a phone
     connection a serial chain of four models is what made the room arrive late */
  const shipped = await Promise.all(BIKES.map(async ([name, src, slot]) => {
    try { return { name, gltf: await loader.loadAsync(src), slot }; } catch (err) { return null; }
  }));
  for (const item of shipped) {
    if (!item) continue;
    const { gltf: g, slot } = item;
    const o = g.scene;
    let box = new THREE.Box3().setFromObject(o, true);
    let size = box.getSize(new THREE.Vector3());
    // the Harley is modelled along X and the others along Z; face them all the same way first
    if (size.x > size.z) { o.rotation.y = Math.PI/2; o.updateMatrixWorld(true); box = new THREE.Box3().setFromObject(o, true); size = box.getSize(new THREE.Vector3()); }
    const s = 2.2 / size.z;                      // every bike is 2.2 m long, whatever units it ships in
    o.scale.setScalar(s); o.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(o, true);
    const c = box.getCenter(new THREE.Vector3());
    o.position.sub(c); o.position.y -= box.min.y - c.y;   // wheels on the floor
    o.traverse(n => {
      if (!n.isMesh) return;
      n.castShadow = true; n.receiveShadow = true;
      // light-glow quads ship as flat opaque sheets on some of these models
      if (/glow/i.test(n.name)) n.visible = false;
    });
    const holder = new THREE.Group();
    holder.position.set(slot.x, 0, slot.z);
    holder.rotation.y = slot.yaw * Math.PI/180;
    holder.add(o);
    group.add(holder);
  }

  /* Appa is a cutout, so he is projected through the same camera as the bikes */
  const appas = [...stage.querySelectorAll('.garage-appa')];
  const byPose = {}; appas.forEach(im => { byPose[im.dataset.pos] = im; });
  const POSES = ['look', 'fold', 'spanner', 'note', 'done'];
  let beat = -1;
  const setBeat = i => {
    i = Math.max(0, Math.min(POSES.length - 1, i | 0));
    if (i === beat) return;
    const inn = byPose[POSES[i]];
    if (!inn) return;
    beat = i;
    appas.forEach(im => { if (im !== inn) im.classList.remove('on'); });
    inn.classList.add('on');      // the incoming pose runs its snap, the outgoing one fades
  };
  const anchor = new THREE.Vector3();            // his feet, on the floor at the mouth of the U
  let base = {x:0, y:1.58, z:8, lx:0, ly:1.06, lz:0}, hcap = 400, forcedP = null;

  const layout = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w/h;
    /* a phone stage is small, so it gets a wider lens and stands closer: the hall
       fills the frame instead of sitting in a black border */
    camera.fov = w < 560 ? 76 : (w/h < 1.4 ? 60 : 54);
    camera.updateProjectionMatrix();
    const vfov = camera.fov*Math.PI/180;
    const hfov = 2*Math.atan(Math.tan(vfov/2)*camera.aspect);
    const centre = new THREE.Box3().setFromObject(group, true).getCenter(new THREE.Vector3());
    // a narrow stage keeps the same shape but needs a wider step off the axis, or
    // his staircase lands on Appa's line as a black mass instead of depth behind him
    const wide = w/h > 1.5;                 // a wide, short stage frames the same room differently
    const narrow = w < 560 || wide;
    const camX = centre.x + (narrow ? 1.35 : 0.62);
    const lookX = centre.x + (narrow ? 0.72 : 0.2);
    let camZ = -Infinity;
    group.children.forEach(hd => {
      const halfW = Math.abs(hd.position.x) + 0.95 + (narrow ? 0.25 : 0);   // the near arms need the most room
      camZ = Math.max(camZ, group.position.z + hd.position.z + halfW/Math.tan(hfov/2));
    });
    camZ = Math.min(camZ + 0.45, 12.5);
    base = {x:camX, y:1.60, z:camZ + 0.30, lx:lookX, ly:1.15, lz:centre.z - .25};
    anchor.set(group.position.x - .55, 0, group.position.z + 2.35);   // clear of the Ninja's front wheel
    /* the phone frame sits right of the room's centre, so the kit steps over with it */
    if (dressing) dressing.position.x = narrow ? .95 : 0;
    stair.intensity = narrow ? 300 : 110;
    if (narrow) stair.position.set(2.0, 3.2, -3.4); else stair.position.set(2.6, 2.3, -4.4);
    hcap = h * (wide ? .44 : .56);
    draw();
  };

  /* the reel: the view stands in the hall at a person's height and turns across
     the rank as the section crosses the screen. It is a head turn with a step in
     it, not a dolly: the camera moves about half a metre over the whole section
     while the aim sweeps roughly 45 degrees, so the near machines slide against
     the back of the room and the turn is what carries the picture. */
  let curP = null, lastT = 0, queued = 0;
  const schedule = () => {
    if (queued) return;
    queued = requestAnimationFrame(() => { queued = 0; draw(); });
  };
  const draw = () => {
    const r = stage.getBoundingClientRect();
    const vh = innerHeight || 1;
    let pT = forcedP != null ? forcedP : (vh - r.top) / (vh + r.height);   // 0 as it enters, 1 once it has left
    pT = Math.min(1, Math.max(0, pT));
    const nowT = performance.now();
    const dt = Math.min(.1, (nowT - (lastT || nowT)) / 1000); lastT = nowT;
    if (forcedP != null || curP == null) curP = pT;
    else curP += (pT - curP) * Math.min(1, dt*9);          // the turn has weight: it trails the scroll a beat
    if (Math.abs(pT - curP) < .0006) curP = pT; else schedule();
    const p = curP;
    const e = p < .5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2)/2;
    const rankZ = group.position.z + 1.10;
    const camX = base.x + .30 - .60*e;                      // one step sideways, no more
    const camZ = base.z - .50*e;                            // and a step into the room
    camera.position.set(camX, base.y + .02*e, camZ);
    /* the sweep is an angle, not a distance, so the phone frame turns as far as
       the desktop one even though it has to stand further back to fit the rank */
    const amp = Math.max(1.05, (camZ - rankZ) * .22);
    camera.lookAt(base.lx + .10 - amp + 2*amp*e, base.ly + .10*e, base.lz);
    setBeat(p < .20 ? 0 : p < .40 ? 1 : p < .60 ? 2 : p < .80 ? 3 : 4);
    const w = stage.clientWidth, h = stage.clientHeight;
    const v = anchor.clone().project(camera);   // his feet stay on the hall's floor
    /* he is pinned to a point on the hall floor, but at the ends of the travel
       that point projects past the edge of the stage - keep him in frame rather
       than letting him slide out of the picture */
    const axRaw = (v.x*.5 + .5) * w, ay = (-v.y*.5 + .5) * h;
    const ax = Math.max(w*0.13, Math.min(w*0.87, axRaw));
    stage.style.setProperty('--ax', ax.toFixed(1) + 'px');
    stage.style.setProperty('--ab', (h - ay).toFixed(1) + 'px');
    const dist = Math.max(.9, Math.hypot(camera.position.x - anchor.x, camera.position.z - anchor.z));
    const hpx = 1.75/(2*dist*Math.tan(camera.fov*Math.PI/360))*h;
    appas.forEach(im => { im.style.height = Math.round(Math.min(hpx, hcap)) + 'px'; });
    renderer.render(scene, camera);
  };

  /* a fixed-step hook for recording: the caller sets the progress and the pose
     blend, so the film's timeline comes from the frame count, not the clock */
  /* dev probe: where does a world point land on the stage, in stage pixels */
  stage.__proj = (x, y, z) => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return [(v.x*.5 + .5) * stage.clientWidth, (-v.y*.5 + .5) * stage.clientHeight, v.z];
  };
  stage.__world = group;
  stage.__renderer = renderer;
  stage.__camera = camera;
  stage.__bikes = BIKES;   // dev probe: where the machines stand, for the walk-through check
  stage.__scene = scene;
  stage.__ray = (x, y, z) => {
    const rc = new THREE.Raycaster(camera.position.clone(),
      new THREE.Vector3(x, y, z).sub(camera.position).normalize());
    const hit = rc.intersectObjects(scene.children, true).filter(h => h.object.visible)[0];
    return hit ? {d: +hit.distance.toFixed(2), name: hit.object.name || hit.object.type,
                  mat: hit.object.material && hit.object.material.name} : null;
  };
  stage.__frame = (p, beatIdx) => {
    forcedP = p;
    if (beatIdx != null) setBeat(beatIdx);
    draw();
  };

  renderer.shadowMap.needsUpdate = true;   // bake the one shadow pass now the set is complete
  layout();
  stage.dataset.ready = '1';   // first frame is on the canvas
  new ResizeObserver(layout).observe(stage);
  addEventListener('scroll', schedule, {passive:true});
  addEventListener('resize', schedule, {passive:true});
  /* the beats: five distinct poses he acts out across the section, in the order
     the page reads - look around, fold the arms, pick up a spanner, write the job
     down, thumbs up. Each holds until the view has moved on, so stopping anywhere
     shows one finished pose rather than a figure caught mid-swap. */
  setBeat(0, true);
}
