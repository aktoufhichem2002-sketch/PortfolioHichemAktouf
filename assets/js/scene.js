// Scène 3D : une ligne de convoyage en boucle, pilotable depuis le pupitre du hero.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export function createLine(container, hooks = {}) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  // --- Géométrie de la boucle (stade) ---
  const L = 8;        // longueur des lignes droites
  const R = 2.3;      // rayon des virages
  const W = 0.46;     // demi-largeur du tapis
  const BELT_Y = 0.78;
  const TOTAL = 2 * L + 2 * Math.PI * R;
  const SENSOR_S = L / 2; // capteur au milieu de la ligne avant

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
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const target = new THREE.Vector3(0.6, 0.4, 0);

  scene.add(new THREE.HemisphereLight(0xf4f6f8, 0x8a929a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 40 });
  sun.shadow.bias = -0.0008;
  scene.add(sun);

  // Sol
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.ShadowMaterial({ opacity: 0.16 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(40, 40, 0x9aa3ab, 0xb9c0c6);
  grid.material.transparent = true;
  grid.material.opacity = 0.45;
  grid.position.y = 0.001;
  scene.add(grid);

  // Marquage au sol jaune autour de la ligne (zone de sécurité)
  const zone = stadiumRing(R + W + 0.9, R + W + 1.0, 0.004);
  zone.material = new THREE.MeshBasicMaterial({ color: 0xf0b400 });
  zone.position.y = 0.002;
  scene.add(zone);

  function stadiumShape(r) {
    const s = new THREE.Shape();
    s.moveTo(-L / 2, -r);
    s.lineTo(L / 2, -r);
    s.absarc(L / 2, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-L / 2, r);
    s.absarc(-L / 2, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    return s;
  }
  function stadiumRing(rIn, rOut, depth) {
    const shape = stadiumShape(rOut);
    const hole = new THREE.Path(stadiumShape(rIn).getPoints(64).reverse());
    shape.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, depth, 0);
    const m = new THREE.Mesh(geo);
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  // Tapis
  const belt = stadiumRing(R - W, R + W, 0.1);
  belt.material = new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.9 });
  belt.position.y = BELT_Y - 0.1;
  scene.add(belt);

  // Bâti (sous le tapis)
  const frame = stadiumRing(R - W - 0.04, R + W + 0.04, 0.22);
  frame.material = new THREE.MeshStandardMaterial({ color: 0x8e979f, metalness: 0.5, roughness: 0.45 });
  frame.position.y = BELT_Y - 0.34;
  scene.add(frame);

  // Garde-corps latéraux jaunes
  const railMat = new THREE.MeshStandardMaterial({ color: 0xf0b400, roughness: 0.5 });
  for (const [a, b] of [[R + W, R + W + 0.07], [R - W - 0.07, R - W]]) {
    const rail = stadiumRing(a, b, 0.16);
    rail.material = railMat;
    rail.position.y = BELT_Y - 0.02;
    scene.add(rail);
  }

  // Pieds
  const legGeo = new THREE.BoxGeometry(0.1, BELT_Y - 0.34, 0.1);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x6f7880, metalness: 0.6, roughness: 0.4 });
  for (let s = 0.4; s < TOTAL; s += 1.6) {
    const p = pointAt(s);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      // normale à la trajectoire : (sin a, cos a)
      leg.position.set(p.x + side * (W + 0.02) * Math.sin(p.a), (BELT_Y - 0.34) / 2, p.z + side * (W + 0.02) * Math.cos(p.a));
      leg.castShadow = true;
      scene.add(leg);
    }
  }

  // Tasseaux du tapis (montrent le mouvement)
  const CLEATS = Math.floor(TOTAL / 0.45);
  const cleats = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.05, 0.02, W * 1.9),
    new THREE.MeshStandardMaterial({ color: 0x23282d, roughness: 1 }),
    CLEATS
  );
  scene.add(cleats);
  const dummy = new THREE.Object3D();

  // Capteur photoélectrique sur la ligne avant
  const sp = pointAt(SENSOR_S);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x2b3137, roughness: 0.6 });
  for (const side of [1, -1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.12), postMat);
    post.position.set(sp.x, BELT_Y + 0.31, sp.z + side * (W + 0.2));
    post.castShadow = true;
    scene.add(post);
  }
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xc8322b, transparent: true, opacity: 0.75 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2 * W + 0.4, 8), beamMat);
  beam.rotation.x = Math.PI / 2;
  beam.position.set(sp.x, BELT_Y + 0.5, sp.z);
  scene.add(beam);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0x2f8f5b }));
  lamp.position.set(sp.x, BELT_Y + 0.7, sp.z + W + 0.2);
  scene.add(lamp);


  // --- Bras robot au centre : passe d'une ligne à l'autre ---
  const ARM_X = -1.2;
  const L1 = 1.45, L2 = 1.35, SH_Y = 1.05;
  const armMat = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.45, metalness: 0.15 });
  const jointMat = new THREE.MeshStandardMaterial({ color: 0x2b3137, roughness: 0.5 });
  const armBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.3, 28), jointMat);
  armBase.position.set(ARM_X, 0.15, 0);
  armBase.castShadow = true;
  scene.add(armBase);
  const turret = new THREE.Group();
  turret.position.set(ARM_X, 0.3, 0);
  scene.add(turret);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, SH_Y - 0.3, 24), armMat);
  column.position.y = (SH_Y - 0.3) / 2;
  column.castShadow = true;
  turret.add(column);
  const shoulder = new THREE.Group();
  shoulder.position.y = SH_Y - 0.3;
  turret.add(shoulder);
  const sj = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 20), jointMat);
  sj.rotation.x = Math.PI / 2;
  shoulder.add(sj);
  const up = new THREE.Mesh(new THREE.BoxGeometry(L1, 0.26, 0.3), armMat);
  up.position.x = L1 / 2; up.castShadow = true;
  shoulder.add(up);
  const elbow = new THREE.Group();
  elbow.position.x = L1;
  shoulder.add(elbow);
  const ej = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.4, 20), jointMat);
  ej.rotation.x = Math.PI / 2;
  elbow.add(ej);
  const fore = new THREE.Mesh(new THREE.BoxGeometry(L2, 0.2, 0.22), armMat);
  fore.position.x = L2 / 2; fore.castShadow = true;
  elbow.add(fore);
  const wrist = new THREE.Group();
  wrist.position.x = L2;
  elbow.add(wrist);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 16), jointMat);
  flange.position.y = -0.09;
  wrist.add(flange);
  const fingers = [];
  for (const s of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.16), new THREE.MeshStandardMaterial({ color: 0xf0b400 }));
    f.position.set(s * 0.1, -0.28, 0);
    wrist.add(f); fingers.push(f);
  }

  // Colonne lumineuse à côté du bras
  const tower = new THREE.Group();
  tower.position.set(ARM_X - 1.4, 0, -0.9);
  scene.add(tower);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 10), jointMat);
  pole.position.y = 0.65;
  tower.add(pole);
  const lights = {};
  [['red', 0xc8322b, 1.42], ['amber', 0xf0b400, 1.62], ['green', 0x2f8f5b, 1.82]].forEach(([k, c, y]) => {
    const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, transparent: true, opacity: 0.55, roughness: 0.3 });
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 20), m);
    seg.position.y = y;
    tower.add(seg);
    lights[k] = m;
  });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.06, 20), jointMat);
  cap.position.y = 1.94;
  tower.add(cap);
  function setLight(k, on) {
    lights[k].emissiveIntensity = on ? 1.1 : 0;
    lights[k].opacity = on ? 1 : 0.45;
  }

  // Cinématique inverse à deux segments, dans le plan du bras
  function reach(d, h) {
    const c = Math.min(1, Math.max(-1, (d * d + h * h - L1 * L1 - L2 * L2) / (2 * L1 * L2)));
    const q2 = -Math.acos(c);
    const q1 = Math.atan2(h, d) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
    shoulder.rotation.z = q1;
    elbow.rotation.z = q2;
    wrist.rotation.z = -(q1 + q2); // pince toujours verticale
  }
  const ease = x => x * x * (3 - 2 * x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const HIGH = 1.0, LOW = 0.25;
  function poseArm(t) {
    // cycle de 6 s : prise devant, transfert, dépose derrière, retour
    const T = t % 6;
    let yaw, h, grip;
    if (T < 1) { yaw = -Math.PI / 2; h = lerp(HIGH, LOW, ease(T)); grip = 0; }
    else if (T < 1.5) { yaw = -Math.PI / 2; h = lerp(LOW, HIGH, ease((T - 1) / 0.5)); grip = 1; }
    else if (T < 3.3) { yaw = lerp(-Math.PI / 2, Math.PI / 2, ease((T - 1.5) / 1.8)); h = HIGH; grip = 1; }
    else if (T < 4) { yaw = Math.PI / 2; h = lerp(HIGH, LOW, ease((T - 3.3) / 0.7)); grip = 1; }
    else if (T < 4.4) { yaw = Math.PI / 2; h = lerp(LOW, HIGH, ease((T - 4) / 0.4)); grip = 0; }
    else { yaw = lerp(Math.PI / 2, -Math.PI / 2, ease((T - 4.4) / 1.6)); h = HIGH; grip = 0; }
    turret.rotation.y = yaw;
    reach(R - 0.05, BELT_Y + h - SH_Y);
    fingers.forEach((f, i) => { f.position.x = (i ? 1 : -1) * (grip ? 0.06 : 0.12); });
  }
  let armTime = 0;
  poseArm(0);

  // --- Pièces : pneus et cartons ---
  const tireGeo = new THREE.TorusGeometry(0.27, 0.13, 14, 28);
  tireGeo.rotateX(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1f2226, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 20);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xa9b1b8, metalness: 0.7, roughness: 0.35 });
  const boxGeo = new THREE.BoxGeometry(0.56, 0.42, 0.56);
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xb88d5f, roughness: 0.9 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xd9c19a, roughness: 0.8 });
  const tapeGeo = new THREE.BoxGeometry(0.57, 0.005, 0.12);

  const pieces = [];
  let nextId = 1;
  function makePiece(kind, s) {
    const g = new THREE.Group();
    if (kind === 'tire') {
      const t = new THREE.Mesh(tireGeo, tireMat); t.castShadow = true;
      const r = new THREE.Mesh(rimGeo, rimMat);
      g.add(t, r);
      g.userData.h = 0.13;
    } else {
      const b = new THREE.Mesh(boxGeo, boxMat); b.castShadow = true;
      const tape = new THREE.Mesh(tapeGeo, tapeMat); tape.position.y = 0.212;
      g.add(b, tape);
      g.userData.h = 0.21;
    }
    const piece = { id: nextId++, kind, s, prev: s, hop: 0, spin: 0, group: g };
    g.traverse(o => { o.userData.piece = piece; });
    scene.add(g);
    pieces.push(piece);
    return piece;
  }
  const START = 10;
  for (let i = 0; i < START; i++) makePiece(i % 3 === 1 ? 'box' : 'tire', (i / START) * TOTAL + 0.3);

  // --- État pilotable ---
  const state = { running: !reduceMotion, speed: 1.2, count: 0 };

  // --- Caméra & contrôles ---
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(target);
  controls.enableDamping = true;
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.minPolarAngle = 0.5;
  controls.maxPolarAngle = 1.35;
  if (coarse) {
    controls.enableRotate = false;
    renderer.domElement.style.touchAction = 'pan-y';
  }

  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // recule la caméra sur les écrans étroits pour garder toute la ligne
    const dist = Math.max(21, 26 / (w / h));
    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 0.01) dir.set(0.55, 0.62, 0.75);
    dir.normalize().multiplyScalar(dist);
    camera.position.copy(controls.target).add(dir);
    // décale la scène vers la droite sur grand écran (le texte est à gauche)
    camera.setViewOffset(w, h, w / h > 1.4 ? -w * 0.14 : 0, w / h > 1.4 ? h * 0.1 : h * 0.04, w, h);
    camera.updateProjectionMatrix();
    renderOnce = true;
  }
  camera.position.set(9, 10, 12);
  let renderOnce = true;
  new ResizeObserver(resize).observe(container);

  // --- Interaction : cliquer une pièce ---
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pieces.map(p => p.group), true)[0];
    return hit ? hit.object.userData.piece : null;
  }
  let downAt = null;
  renderer.domElement.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return;
    const p = pick(e);
    if (p && p.hop <= 0) {
      p.hop = 1;
      inspectGlow = 1.2;
      hooks.onInspect?.(p);
      renderOnce = true;
    }
  });
  if (!coarse) {
    renderer.domElement.addEventListener('pointermove', e => {
      renderer.domElement.style.cursor = pick(e) ? 'pointer' : 'grab';
    });
  }

  // --- Boucle ---
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);
  const clock = new THREE.Clock();
  let beamOn = 0;
  let inspectGlow = 0;

  function place(p) {
    const pt = pointAt(p.s);
    const hopY = p.hop > 0 ? Math.sin((1 - p.hop) * Math.PI) * 0.9 : 0;
    p.group.position.set(pt.x, BELT_Y + p.group.userData.h + hopY, pt.z);
    p.group.rotation.y = pt.a + (p.hop > 0 ? (1 - p.hop) * Math.PI * 2 : 0);
  }
  function placeCleats(offset) {
    for (let i = 0; i < CLEATS; i++) {
      const pt = pointAt(i * (TOTAL / CLEATS) + offset);
      dummy.position.set(pt.x, BELT_Y + 0.005, pt.z);
      dummy.rotation.set(0, pt.a, 0);
      dummy.updateMatrix();
      cleats.setMatrixAt(i, dummy.matrix);
    }
    cleats.instanceMatrix.needsUpdate = true;
  }
  let beltOffset = 0;

  function tick() {
    requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible || document.hidden) return;
    const moving = state.running || inspectGlow > 0 || pieces.some(p => p.hop > 0);
    const damped = controls.update();
    if (!moving && !damped && !renderOnce) return;
    renderOnce = false;

    const ds = state.running ? state.speed * dt : 0;
    beltOffset += ds;
    placeCleats(beltOffset);

    for (const p of pieces) {
      p.prev = p.s;
      p.s += ds;
      // franchissement du capteur
      const a = ((p.prev % TOTAL) + TOTAL) % TOTAL, b = ((p.s % TOTAL) + TOTAL) % TOTAL;
      if (ds > 0 && ((a < SENSOR_S && b >= SENSOR_S) || (a > b && (a < SENSOR_S || b >= SENSOR_S)))) {
        state.count++; beamOn = 0.25;
        hooks.onCount?.(state.count, p);
      }
      if (p.hop > 0) p.hop = Math.max(0, p.hop - dt * 1.3);
      place(p);
    }
    if (state.running) { armTime += dt * (0.6 + state.speed * 0.35); poseArm(armTime); }
    inspectGlow = Math.max(0, inspectGlow - dt);
    setLight('green', state.running);
    setLight('red', !state.running);
    setLight('amber', inspectGlow > 0 && Math.floor(inspectGlow * 6) % 2 === 0);
    beamOn = Math.max(0, beamOn - dt);
    beamMat.color.setHex(beamOn > 0 ? 0x2f8f5b : 0xc8322b);
    lamp.material.color.setHex(state.running ? 0x2f8f5b : 0xc8322b);
    renderer.render(scene, camera);
  }
  pieces.forEach(place);
  placeCleats(0);
  tick();

  return {
    get state() { return state; },
    setRunning(v) { state.running = v; renderOnce = true; },
    setSpeed(v) { state.speed = v; },
    addPiece() {
      if (pieces.length >= 18) return null;
      // place la nouvelle pièce dans le plus grand trou de la boucle
      const ss = pieces.map(p => ((p.s % TOTAL) + TOTAL) % TOTAL).sort((x, y) => x - y);
      let best = 0, gap = 0;
      ss.forEach((s, i) => {
        const n = i + 1 < ss.length ? ss[i + 1] : ss[0] + TOTAL;
        if (n - s > gap) { gap = n - s; best = s + (n - s) / 2; }
      });
      if (gap < 1.1) return null;
      const p = makePiece(Math.random() < 0.6 ? 'tire' : 'box', best);
      p.hop = 1;
      place(p);
      renderOnce = true;
      return p;
    },
  };
}
