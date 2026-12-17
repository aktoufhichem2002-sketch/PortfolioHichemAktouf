// Page d'accueil 3D : un tapis en boucle, ma photo au centre,
// et des cartons qui portent chacun une partie du portfolio.
// On clique un carton : la caméra plonge dedans et on entre dans son univers.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export async function createLine(container, { boxes, photo, onHover, onPick }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  // --- Boucle (stade) ---
  const L = 8, R = 2.4, W = 0.5, BELT_Y = 0.78;
  const TOTAL = 2 * L + 2 * Math.PI * R;
  function pointAt(s) {
    s = ((s % TOTAL) + TOTAL) % TOTAL;
    if (s < L) return { x: -L / 2 + s, z: R, a: 0 };
    s -= L;
    if (s < Math.PI * R) { const t = s / R; return { x: L / 2 + R * Math.sin(t), z: R * Math.cos(t), a: t }; }
    s -= Math.PI * R;
    if (s < L) return { x: L / 2 - s, z: -R, a: Math.PI };
    s -= L;
    const t = s / R;
    return { x: -L / 2 - R * Math.sin(t), z: -R * Math.cos(t), a: Math.PI + t };
  }

  // --- Rendu ---
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 120);
  scene.add(new THREE.HemisphereLight(0xf4f6f8, 0x8a929a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: 0.16 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(40, 40, 0x9aa3ab, 0xb9c0c6);
  grid.material.transparent = true; grid.material.opacity = 0.45; grid.position.y = 0.001;
  scene.add(grid);

  function stadiumShape(r) {
    const s = new THREE.Shape();
    s.moveTo(-L / 2, -r); s.lineTo(L / 2, -r);
    s.absarc(L / 2, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-L / 2, r);
    s.absarc(-L / 2, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    return s;
  }
  function stadiumRing(rIn, rOut, depth, material) {
    const shape = stadiumShape(rOut);
    shape.holes.push(new THREE.Path(stadiumShape(rIn).getPoints(64).reverse()));
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 });
    geo.rotateX(Math.PI / 2); geo.translate(0, depth, 0);
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  const zone = stadiumRing(R + W + 0.9, R + W + 1.0, 0.004, new THREE.MeshBasicMaterial({ color: 0xf0b400 }));
  zone.position.y = 0.002;
  stadiumRing(R - W, R + W, 0.1, new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.9 })).position.y = BELT_Y - 0.1;
  stadiumRing(R - W - 0.04, R + W + 0.04, 0.22, new THREE.MeshStandardMaterial({ color: 0x8e979f, metalness: 0.5, roughness: 0.45 })).position.y = BELT_Y - 0.34;
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf0b400, roughness: 0.5 });
  stadiumRing(R + W, R + W + 0.07, 0.16, railMat).position.y = BELT_Y - 0.02;
  stadiumRing(R - W - 0.07, R - W, 0.16, railMat).position.y = BELT_Y - 0.02;

  const legGeo = new THREE.BoxGeometry(0.1, BELT_Y - 0.34, 0.1);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x6f7880, metalness: 0.6, roughness: 0.4 });
  for (let s = 0.4; s < TOTAL; s += 1.6) {
    const p = pointAt(s);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(p.x + side * (W + 0.02) * Math.sin(p.a), (BELT_Y - 0.34) / 2, p.z + side * (W + 0.02) * Math.cos(p.a));
      leg.castShadow = true;
      scene.add(leg);
    }
  }
  const CLEATS = Math.floor(TOTAL / 0.45);
  const cleats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.02, W * 1.9), new THREE.MeshStandardMaterial({ color: 0x23282d, roughness: 1 }), CLEATS);
  scene.add(cleats);
  const dummy = new THREE.Object3D();
  function placeCleats(off) {
    for (let i = 0; i < CLEATS; i++) {
      const pt = pointAt(i * (TOTAL / CLEATS) + off);
      dummy.position.set(pt.x, BELT_Y + 0.005, pt.z);
      dummy.rotation.set(0, pt.a, 0);
      dummy.updateMatrix();
      cleats.setMatrixAt(i, dummy.matrix);
    }
    cleats.instanceMatrix.needsUpdate = true;
  }

  // --- Ma photo au centre, sur un socle ---
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.45, 48), new THREE.MeshStandardMaterial({ color: 0x2b3137, roughness: 0.6 }));
  plinth.position.y = 0.225; plinth.castShadow = true; plinth.receiveShadow = true;
  scene.add(plinth);
  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: 0xf0b400 }));
  plinthRing.rotation.x = Math.PI / 2; plinthRing.position.y = 0.45;
  scene.add(plinthRing);
  const photoTex = await new THREE.TextureLoader().loadAsync(photo);
  photoTex.colorSpace = THREE.SRGBColorSpace;
  photoTex.anisotropy = 4;
  const PH = 2.9;
  const portrait = new THREE.Mesh(new THREE.PlaneGeometry(PH, PH), new THREE.MeshBasicMaterial({ map: photoTex, transparent: true, alphaTest: 0.02 }));
  scene.add(portrait);

  // --- Cartons étiquetés ---
  try { await document.fonts.load('700 120px "Barlow Condensed"'); } catch (e) { /* police de secours */ }
  const S = 0.86;
  const cardboard = 0xb88d5f;
  function labelTexture(text, small) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#b88d5f'; g.fillRect(0, 0, 512, 512);
    g.globalAlpha = 0.08; g.fillStyle = '#5a3d1f';
    for (let i = 0; i < 40; i++) g.fillRect(0, i * 13 + (i % 3), 512, 2);
    g.globalAlpha = 1;
    g.fillStyle = '#f6f3ec'; g.fillRect(36, 150, 440, 212);
    g.strokeStyle = '#1b2026'; g.lineWidth = 6; g.strokeRect(36, 150, 440, 212);
    g.fillStyle = '#1b2026';
    let size = 120;
    const setFont = () => { g.font = `700 ${size}px "Barlow Condensed", "Arial Narrow", sans-serif`; };
    setFont();
    while (g.measureText(text).width > 400 && size > 50) { size -= 6; setFont(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 262);
    g.font = '600 30px "Barlow", sans-serif';
    g.fillStyle = '#59646e';
    g.fillText(small, 256, 410);
    g.fillStyle = '#1b2026';
    for (const x of [70, 442]) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x - 22, 80); g.lineTo(x + 22, 80); g.fill(); g.fillRect(x - 6, 78, 12, 40); }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const inside = new THREE.MeshStandardMaterial({ color: 0x4a3018, roughness: 1 });
  const flapMat = new THREE.MeshStandardMaterial({ color: cardboard, roughness: 0.9 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xd9c19a, roughness: 0.7 });
  const flapGeo = new THREE.BoxGeometry(S / 2, 0.012, S);
  const items = [];

  boxes.forEach((b, i) => {
    const label = new THREE.MeshStandardMaterial({ map: labelTexture(b.label, b.hint), roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(S, S, S), [label, label, inside, flapMat, label, label]);
    body.castShadow = true; body.receiveShadow = true;
    const group = new THREE.Group();
    group.add(body);
    const flaps = [-1, 1].map(side => {
      const hinge = new THREE.Group();
      hinge.position.set(side * S / 2, S / 2, 0);
      const f = new THREE.Mesh(flapGeo, flapMat);
      f.position.set(-side * S / 4, 0.006, 0);
      f.castShadow = true;
      hinge.add(f);
      if (side === -1) {
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.004, S + 0.01), tapeMat);
        tape.position.set(S / 4 - 0.035, 0.014, 0);
        hinge.add(tape);
      }
      group.add(hinge);
      return { hinge, side };
    });
    scene.add(group);
    const item = { ...b, group, flaps, s: (i / boxes.length) * TOTAL + 0.6, open: 0, lift: 0, hover: 0 };
    group.traverse(o => { o.userData.item = item; });
    items.push(item);
  });

  // pneus entre les cartons, pour le décor
  const tireGeo = new THREE.TorusGeometry(0.26, 0.12, 14, 28); tireGeo.rotateX(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1f2226, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 20);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xa9b1b8, metalness: 0.7, roughness: 0.35 });
  const tires = items.map((_, i) => {
    const g = new THREE.Group();
    const t = new THREE.Mesh(tireGeo, tireMat); t.castShadow = true;
    g.add(t, new THREE.Mesh(rimGeo, rimMat));
    scene.add(g);
    return { group: g, s: ((i + 0.5) / items.length) * TOTAL + 0.6 };
  });

  // --- Caméra ---
  const controls = new OrbitControls(camera, renderer.domElement);
  const portraitScreen = container.clientWidth / container.clientHeight < 0.9;
  // sur téléphone, on regarde la boucle dans le sens de la longueur pour qu'elle tienne à l'écran
  const home = { target: new THREE.Vector3(0, 1.0, 0), dir: (portraitScreen ? new THREE.Vector3(0.9, 0.62, 0.32) : new THREE.Vector3(0.45, 0.55, 0.8)).normalize(), dist: 17 };
  controls.target.copy(home.target);
  controls.enableDamping = true; controls.enableZoom = false; controls.enablePan = false;
  controls.minPolarAngle = 0.55; controls.maxPolarAngle = 1.3;
  if (coarse) { controls.enableRotate = false; renderer.domElement.style.touchAction = 'pan-y'; }

  let busy = false, inBox = null;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    home.dist = camera.aspect < 0.9 ? 13.5 / camera.aspect : Math.max(19.5, 28 / camera.aspect);
    if (!busy && !inBox) {
      const dir = camera.position.clone().sub(controls.target);
      if (dir.lengthSq() < 0.01) dir.copy(home.dir);
      camera.position.copy(controls.target).add(dir.normalize().multiplyScalar(home.dist));
    }
    // sur téléphone, le tapis monte dans la moitié haute (le texte est en bas)
    if (camera.aspect < 0.9) camera.setViewOffset(w, h, 0, h * 0.2, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  camera.position.copy(home.target).addScaledVector(home.dir, home.dist);
  new ResizeObserver(resize).observe(container);

  // --- Survol et clic ---
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(items.map(i => i.group), true)[0];
    return hit ? hit.object.userData.item : null;
  }
  function screenPos(item) {
    const v = item.group.position.clone(); v.y += S * 0.95;
    v.project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }
  function setHover(item) {
    if (hovered === item) return;
    hovered = item;
    renderer.domElement.style.cursor = item ? 'pointer' : (coarse ? '' : 'grab');
    if (!item) onHover?.(null, null);
  }
  if (!coarse) renderer.domElement.addEventListener('pointermove', e => { if (!busy && !inBox) setHover(pick(e)); });
  renderer.domElement.addEventListener('pointerleave', () => setHover(null));
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (busy || inBox || !downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
    const it = pick(e);
    if (it) onPick?.(it.key);
  });

  // --- Boucle d'animation ---
  const clock = new THREE.Clock();
  let beltOffset = 0, visible = true;
  const SPEED = 0.55;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);
  const tweens = new Set();
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function tween(ms, fn) {
    if (reduceMotion) ms = 1;
    return new Promise(res => tweens.add({ t: 0, ms, fn, res }));
  }
  function place(item) {
    const pt = pointAt(item.s);
    item.group.position.set(pt.x, BELT_Y + S / 2 + item.lift + item.hover * 0.12, pt.z);
    item.group.rotation.y = pt.a + item.hover * 0.25;
    item.group.scale.setScalar(1 + item.hover * 0.15);
    const ang = item.open * 2.1;
    item.flaps.forEach(f => { f.hinge.rotation.z = f.side === -1 ? ang : -ang; });
  }

  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible || document.hidden) return;
    const now = performance.now();
    for (const tw of tweens) {
      tw.start ??= now;
      tw.t = Math.min(1, (now - tw.start) / tw.ms);
      tw.fn(ease(tw.t));
      if (tw.t >= 1) { tweens.delete(tw); tw.res(); }
    }
    const moving = !reduceMotion && !hovered && !busy && !inBox;
    const ds = moving ? SPEED * dt : 0;
    beltOffset += ds;
    placeCleats(beltOffset);
    items.forEach(it => {
      it.s += ds;
      it.hover += ((it === hovered ? 1 : 0) - it.hover) * Math.min(1, dt * 10);
      place(it);
    });
    tires.forEach(t => {
      t.s += ds;
      const pt = pointAt(t.s);
      t.group.position.set(pt.x, BELT_Y + 0.12, pt.z);
    });
    portrait.rotation.y = Math.atan2(camera.position.x - portrait.position.x, camera.position.z - portrait.position.z);
    portrait.position.set(0, 0.45 + PH / 2 - 0.02 + (reduceMotion ? 0 : Math.sin(clock.elapsedTime * 1.3) * 0.04), 0);
    if (!busy && !inBox) controls.update();
    if (hovered) onHover?.(hovered.key, screenPos(hovered));
    renderer.render(scene, camera);
  }
  resize();
  items.forEach(place);
  placeCleats(0);
  tick();

  // Plonger dans un carton
  async function enter(key) {
    const item = items.find(i => i.key === key);
    if (!item || busy || inBox) return;
    busy = true;
    setHover(null);
    controls.enabled = false;
    const fromPos = camera.position.clone(), fromTarget = controls.target.clone(), fromFov = camera.fov;
    const box = item.group.position.clone();
    const back = new THREE.Vector3(camera.position.x - box.x, 0, camera.position.z - box.z).normalize();
    const above = box.clone().add(new THREE.Vector3(0, 3.2, 0)).addScaledVector(back, 1.5);
    const t0 = controls.target.clone();
    await tween(1000, k => {
      item.lift = k * 0.3;
      camera.position.lerpVectors(fromPos, above, k);
      controls.target.lerpVectors(t0, item.group.position, k);
      camera.lookAt(controls.target);
    });
    await tween(480, k => { item.open = k; });
    const p0 = camera.position.clone();
    const lookFrom = item.group.position.clone();
    await tween(700, k => {
      const inPos = item.group.position.clone().add(new THREE.Vector3(0, 0.22, 0)).addScaledVector(back, 0.01);
      camera.position.lerpVectors(p0, inPos, k);
      camera.fov = fromFov + (75 - fromFov) * k;
      camera.updateProjectionMatrix();
      camera.lookAt(lookFrom.x, lookFrom.y - 1.2 * k, lookFrom.z);
    });
    inBox = { item, fromPos, fromTarget, fromFov, back };
    busy = false;
  }

  // Ressortir du carton
  async function exit() {
    if (!inBox || busy) return;
    busy = true;
    const { item, fromPos, fromTarget, fromFov, back } = inBox;
    const p0 = camera.position.clone();
    const above = item.group.position.clone().add(new THREE.Vector3(0, 3.2, 0)).addScaledVector(back, 1.5);
    await tween(650, k => {
      camera.position.lerpVectors(p0, above, k);
      camera.fov = 75 + (fromFov - 75) * k;
      camera.updateProjectionMatrix();
      camera.lookAt(item.group.position);
    });
    const p1 = camera.position.clone();
    const t1 = item.group.position.clone();
    await tween(950, k => {
      item.open = 1 - Math.min(1, k * 1.6);
      item.lift = (1 - k) * 0.3;
      camera.position.lerpVectors(p1, fromPos, k);
      controls.target.lerpVectors(t1, fromTarget, k);
      camera.lookAt(controls.target);
    });
    inBox = null; busy = false;
    controls.enabled = true;
  }

  // Lien direct vers un univers : on se place dans le carton sans animation
  function jumpInside(key) {
    const item = items.find(i => i.key === key);
    if (!item || inBox) return;
    const back = new THREE.Vector3(camera.position.x - item.group.position.x, 0, camera.position.z - item.group.position.z).normalize();
    inBox = { item, fromPos: camera.position.clone(), fromTarget: controls.target.clone(), fromFov: camera.fov, back };
    item.open = 1; item.lift = 0.3; place(item);
    camera.position.copy(item.group.position).add(new THREE.Vector3(0, 0.22, 0)).addScaledVector(back, 0.01);
    camera.fov = 75; camera.updateProjectionMatrix();
    camera.lookAt(item.group.position.x, item.group.position.y - 1.2, item.group.position.z);
    controls.enabled = false;
  }

  return {
    enter, exit, jumpInside,
    highlight(key) { setHover(key ? items.find(i => i.key === key) || null : null); },
    get inside() { return !!inBox; },
  };
}
