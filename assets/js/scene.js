// Page d'accueil 3D : un tapis en boucle, ma photo au centre,
// et des cartons qui portent chacun une partie du portfolio.
// On clique un carton : la caméra plonge dedans et on entre dans son univers.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export async function createLine(container, { boxes, photo, head, anchor, onHover, onPick, onAvatarMove }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;

  // --- Tapis rond autour de la photo (L = 0 : la boucle devient un cercle) ---
  const L = 0, R = 4.2, W = 0.55, BELT_Y = 0.78;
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
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.75, 0.45, 64), new THREE.MeshStandardMaterial({ color: 0x2b3137, roughness: 0.6 }));
  plinth.position.y = 0.225; plinth.castShadow = true; plinth.receiveShadow = true;
  scene.add(plinth);
  const plinthRing = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.04, 8, 96), new THREE.MeshBasicMaterial({ color: 0xf0b400 }));
  plinthRing.rotation.x = Math.PI / 2; plinthRing.position.y = 0.45;
  scene.add(plinthRing);
  const photoTex = await new THREE.TextureLoader().loadAsync(photo);
  photoTex.colorSpace = THREE.SRGBColorSpace;
  photoTex.anisotropy = 4;
  const PH = 3.7;
  const portrait = new THREE.Mesh(new THREE.PlaneGeometry(PH, PH), new THREE.MeshBasicMaterial({ map: photoTex, transparent: true, alphaTest: 0.02 }));
  scene.add(portrait);

  // --- Cartons : chacun a son propre design ---
  try { await document.fonts.load('700 120px "Barlow Condensed"'); } catch (e) { /* police de secours */ }
  const items = [];
  const FONT = (w, s) => `${w} ${s}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  function fitText(g, text, max, weight, size) {
    g.font = FONT(weight, size);
    while (g.measureText(text).width > max && size > 30) { size -= 4; g.font = FONT(weight, size); }
    return size;
  }
  function kraftBase(g, color = '#b88d5f') {
    g.fillStyle = color; g.fillRect(0, 0, 512, 512);
    g.globalAlpha = 0.08; g.fillStyle = '#4a3018';
    for (let i = 0; i < 40; i++) g.fillRect(0, i * 13 + (i % 3), 512, 2);
    g.globalAlpha = 1;
  }
  function upArrows(g, color) {
    g.fillStyle = color;
    for (const x of [64, 448]) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x - 20, 72); g.lineTo(x + 20, 72); g.fill(); g.fillRect(x - 6, 70, 12, 36); }
  }
  // Chaque style : taille du carton, couleur des rabats et dessin des faces.
  const STYLES = {
    // Qui je suis : carton kraft avec une étiquette-portrait
    portrait: { size: [0.95, 0.95, 0.95], flap: 0xb88d5f, paint(g, b) {
      kraftBase(g); upArrows(g, '#1b2026');
      g.fillStyle = '#f6f3ec'; g.fillRect(40, 120, 432, 300); g.strokeStyle = '#1b2026'; g.lineWidth = 6; g.strokeRect(40, 120, 432, 300);
      g.save(); g.beginPath(); g.arc(140, 270, 78, 0, Math.PI * 2); g.fillStyle = '#d7dbdf'; g.fill(); g.clip();
      if (photoImg) g.drawImage(photoImg, 140 - 95, 270 - 82, 190, 190);
      g.restore();
      g.strokeStyle = '#f0b400'; g.lineWidth = 8; g.beginPath(); g.arc(140, 270, 80, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#1b2026'; g.textAlign = 'left'; g.textBaseline = 'middle';
      fitText(g, b.label, 230, 700, 76); g.fillText(b.label, 236, 248);
      g.font = '600 26px "Barlow", sans-serif'; g.fillStyle = '#59646e'; g.fillText(b.hint, 236, 318);
    } },
    // Parcours : carton qui a voyagé, couvert de tampons
    stamps: { size: [1.05, 0.8, 0.8], flap: 0xc49a6c, paint(g, b) {
      kraftBase(g, '#c49a6c');
      const stamp = (x, y, r, col, txt, rot) => {
        g.save(); g.translate(x, y); g.rotate(rot); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 6; g.globalAlpha = 0.85;
        g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, r - 12, 0, Math.PI * 2); g.lineWidth = 2; g.stroke();
        g.font = FONT(700, r * 0.62); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 2); g.restore();
      };
      stamp(92, 96, 62, '#2c568c', '2021', -0.3); stamp(424, 92, 56, '#c8322b', '2023', 0.25);
      stamp(110, 420, 56, '#2f8f5b', '2024', 0.2); stamp(412, 418, 64, '#1b2026', '2026', -0.15);
      g.fillStyle = '#1b2026'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, b.label, 380, 700, 120); g.fillText(b.label, 256, 250);
      g.font = '600 30px "Barlow", sans-serif'; g.fillText(b.hint, 256, 330);
    } },
    // Projets BUT : caisse d'atelier gris acier, bandes de sécurité
    crate: { size: [1.0, 0.9, 0.9], flap: 0x59646e, paint(g, b) {
      g.fillStyle = '#6b7680'; g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#5b6670'; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 6, 512);
      for (const y of [0, 452]) {
        g.save(); g.beginPath(); g.rect(0, y, 512, 60); g.clip();
        for (let x = -60; x < 560; x += 56) { g.fillStyle = '#f0b400'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 28, y); g.lineTo(x - 32, y + 60); g.lineTo(x - 60, y + 60); g.fill(); }
        g.restore();
        g.fillStyle = '#1b2026'; g.globalAlpha = 0.0;
      }
      g.globalAlpha = 1;
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, b.label.toUpperCase(), 430, 700, 110); g.fillText(b.label.toUpperCase(), 256, 230);
      g.font = '600 30px "Barlow", sans-serif'; g.fillStyle = '#f0b400'; g.fillText(b.hint, 256, 312);
      // plaque rivetée
      g.strokeStyle = '#e9ecef'; g.lineWidth = 4; g.strokeRect(60, 150, 392, 200);
      g.fillStyle = '#e9ecef'; for (const [x, y] of [[72, 162], [440, 162], [72, 338], [440, 338]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    } },
    // Projets ECE : boîte couleur école, motif de circuit
    circuit: { size: [0.9, 0.9, 0.9], flap: 0x0e7c86, paint(g, b) {
      g.fillStyle = '#0e7c86'; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 4;
      for (let i = 0; i < 9; i++) {
        const y = 30 + i * 56; g.beginPath(); g.moveTo(0, y); g.lineTo(80 + (i * 37) % 120, y); g.lineTo(110 + (i * 37) % 120, y + 28); g.lineTo(512, y + 28); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(80 + (i * 37) % 120, y, 7, 0, 7); g.fill();
      }
      g.fillStyle = '#0b5f67'; g.fillRect(48, 150, 416, 212);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = FONT(700, 54); g.fillStyle = '#7ee0e8'; g.fillText('{ C }', 256, 196);
      g.fillStyle = '#fff'; fitText(g, b.label, 380, 700, 92); g.fillText(b.label, 256, 268);
      g.font = '600 28px "Barlow", sans-serif'; g.fillStyle = '#cdeff2'; g.fillText(b.hint, 256, 330);
    } },
    // Musique : flight case noir à coins métalliques
    flightcase: { size: [1.1, 0.7, 0.75], flap: 0x1b1d20, corners: true, paint(g, b) {
      g.fillStyle = '#1b1d20'; g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#26292d'; for (let i = 0; i < 512; i += 8) g.fillRect(0, i, 512, 3);
      g.fillStyle = '#b9c0c6'; g.fillRect(0, 0, 512, 22); g.fillRect(0, 490, 512, 22); g.fillRect(0, 0, 22, 512); g.fillRect(490, 0, 22, 512);
      // médiator jaune
      g.save(); g.translate(256, 170); g.fillStyle = '#f0b400'; g.beginPath(); g.moveTo(-46, -36); g.quadraticCurveTo(0, -62, 46, -36); g.quadraticCurveTo(40, 30, 0, 56); g.quadraticCurveTo(-40, 30, -46, -36); g.fill(); g.restore();
      g.fillStyle = '#eef0f2'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, b.label.toUpperCase(), 400, 700, 100); g.fillText(b.label.toUpperCase(), 256, 300);
      g.font = '600 28px "Barlow", sans-serif'; g.fillStyle = '#9aa3ab'; g.fillText(b.hint, 256, 372);
    } },
    // Randonnée : caisse verte avec des montagnes et un bouton lecture
    mountain: { size: [0.9, 1.0, 0.9], flap: 0x3d6b4f, paint(g, b) {
      g.fillStyle = '#3d6b4f'; g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#e8f1ec'; g.beginPath(); g.moveTo(40, 250); g.lineTo(160, 90); g.lineTo(230, 170); g.lineTo(310, 60); g.lineTo(472, 250); g.closePath(); g.fill();
      g.fillStyle = '#3d6b4f'; g.beginPath(); g.moveTo(130, 130); g.lineTo(160, 90); g.lineTo(190, 128); g.lineTo(170, 120); g.lineTo(160, 136); g.lineTo(148, 122); g.closePath(); g.fill();
      g.beginPath(); g.arc(256, 330, 0, 0, 0);
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, b.label, 400, 700, 100); g.fillText(b.label, 256, 320);
      g.fillStyle = '#f0b400'; g.beginPath(); g.arc(256, 420, 40, 0, 7); g.fill();
      g.fillStyle = '#1b2026'; g.beginPath(); g.moveTo(244, 400); g.lineTo(244, 440); g.lineTo(276, 420); g.fill();
    } },
    // Contact : colis rouge façon courrier, avec une enveloppe
    mail: { size: [0.85, 0.75, 0.85], flap: 0xc8322b, paint(g, b) {
      g.fillStyle = '#c8322b'; g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#fff';
      for (let x = 0; x < 512; x += 64) { g.fillStyle = (x / 64) % 2 ? '#fff' : '#2c568c'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x, 32); g.fill(); g.beginPath(); g.moveTo(x, 512); g.lineTo(x + 32, 512); g.lineTo(x, 480); g.fill(); }
      g.fillStyle = '#fff'; g.fillRect(146, 96, 220, 140);
      g.strokeStyle = '#c8322b'; g.lineWidth = 8; g.beginPath(); g.moveTo(146, 96); g.lineTo(256, 180); g.lineTo(366, 96); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, b.label.toUpperCase(), 400, 700, 100); g.fillText(b.label.toUpperCase(), 256, 320);
      g.font = '600 28px "Barlow", sans-serif'; g.fillText(b.hint, 256, 392);
    } },
  };
  const photoImg = photoTex.image;
  const inside = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 1 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xd9c19a, roughness: 0.7 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.8, roughness: 0.3 });

  boxes.forEach((b, i) => {
    const st = STYLES[b.style] || STYLES.portrait;
    const [sx, sy, sz] = st.size;
    const c = document.createElement('canvas'); c.width = c.height = 512;
    st.paint(c.getContext('2d'), b);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const face = new THREE.MeshStandardMaterial({ map: tex, roughness: st.corners ? 0.5 : 0.85 });
    const flapMat = new THREE.MeshStandardMaterial({ color: st.flap, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), [face, face, inside, flapMat, face, face]);
    body.castShadow = true; body.receiveShadow = true;
    const group = new THREE.Group();
    group.add(body);
    const flaps = [-1, 1].map(side => {
      const hinge = new THREE.Group();
      hinge.position.set(side * sx / 2, sy / 2, 0);
      const f = new THREE.Mesh(new THREE.BoxGeometry(sx / 2, 0.014, sz), flapMat);
      f.position.set(-side * sx / 4, 0.007, 0);
      f.castShadow = true;
      hinge.add(f);
      if (side === -1 && !st.corners) {
        const tape = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.004, sz + 0.01), tapeMat);
        tape.position.set(sx / 4 - 0.035, 0.016, 0);
        hinge.add(tape);
      }
      group.add(hinge);
      return { hinge, side };
    });
    if (st.corners) {
      const cg = new THREE.BoxGeometry(0.09, 0.09, 0.09);
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
        const m = new THREE.Mesh(cg, metalMat); m.position.set(x * sx / 2, y * sy / 2, z * sz / 2); body.add(m);
      }
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20, Math.PI), metalMat);
      handle.position.set(0, 0.05, sz / 2 + 0.02); body.add(handle);
    }
    scene.add(group);
    const item = { ...b, group, flaps, half: sy / 2, s: (i / boxes.length) * TOTAL, open: 0, lift: 0, hover: 0 };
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
    return { group: g, s: ((i + 0.5) / items.length) * TOTAL };
  });


  // --- Le bonhomme : mon visage sur un petit corps ---
  const headTex = await new THREE.TextureLoader().loadAsync(head);
  headTex.colorSpace = THREE.SRGBColorSpace;
  const avatar = new THREE.Group();
  avatar.scale.setScalar(1.7);
  scene.add(avatar);
  const bodyRoot = new THREE.Group(); // tourne vers la direction de marche
  avatar.add(bodyRoot);
  const shirt = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.8 });
  const jeans = new THREE.MeshStandardMaterial({ color: 0x2c4a6e, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc98e64, roughness: 0.7 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.32, 6, 12), shirt);
  torso.position.y = 0.86; torso.castShadow = true;
  bodyRoot.add(torso);
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 6, 24, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd9dde1, metalness: 0.9, roughness: 0.2 }));
  chain.rotation.set(Math.PI / 2 + 0.5, 0, Math.PI); chain.position.set(0, 1.08, 0.12);
  bodyRoot.add(chain);
  function limb(mat, len, rad) {
    const pivot = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 4, 8), mat);
    m.position.y = -len / 2 - rad; m.castShadow = true;
    pivot.add(m);
    return pivot;
  }
  const legL = limb(jeans, 0.36, 0.075), legR = limb(jeans, 0.36, 0.075);
  legL.position.set(-0.09, 0.62, 0); legR.position.set(0.09, 0.62, 0);
  for (const leg of [legL, legR]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.22), shoe);
    s.position.set(0, -0.56, 0.04); s.castShadow = true; leg.add(s);
  }
  const armL = limb(shirt, 0.3, 0.06), armR = limb(shirt, 0.3, 0.06);
  armL.position.set(-0.27, 1.08, 0); armR.position.set(0.27, 1.08, 0);
  for (const arm of [armL, armR]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skin);
    hand.position.y = -0.48; arm.add(hand);
  }
  bodyRoot.add(legL, legR, armL, armR);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.1, 12), skin);
  neck.position.y = 1.14; bodyRoot.add(neck);
  // la tête est ma photo : elle regarde toujours la caméra
  const HEAD_H = 0.78;
  const headMesh = new THREE.Mesh(new THREE.PlaneGeometry(HEAD_H * 440 / 600, HEAD_H), new THREE.MeshBasicMaterial({ map: headTex, transparent: true, alphaTest: 0.05 }));
  headMesh.position.y = 1.16 + HEAD_H * 0.42;
  avatar.add(headMesh);
  // ombre douce sous les pieds
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.003;
  avatar.add(blob);

  const AV = { speed: 3.2, moving: false, heading: 0, walk: 0, userMoved: false, target: null, keys: new Set(), wave: 0 };
  const BAND_IN = R - W - 0.25, BAND_OUT = R + W + 0.3, PLINTH = 1.95;
  // garde le bonhomme hors du tapis et du socle
  function constrain(p) {
    const r = Math.hypot(p.x, p.z) || 0.0001;
    if (r < PLINTH) p.multiplyScalar(PLINTH / r);
    else if (r > BAND_IN && r < BAND_OUT) p.multiplyScalar((r - BAND_IN < BAND_OUT - r ? BAND_IN : BAND_OUT) / r);
    const lim = 13;
    p.x = Math.max(-lim, Math.min(lim, p.x)); p.z = Math.max(-lim, Math.min(lim, p.z));
    return p;
  }

  // --- Caméra ---
  const controls = new OrbitControls(camera, renderer.domElement);
    // sur téléphone, on regarde la boucle dans le sens de la longueur pour qu'elle tienne à l'écran
  const home = { target: new THREE.Vector3(0, 1.0, 0), dir: new THREE.Vector3(0.35, 0.62, 0.8).normalize(), dist: 17 };
  controls.target.copy(home.target);
  controls.enableDamping = true; controls.enableZoom = false; controls.enablePan = false;
  controls.minPolarAngle = 0.55; controls.maxPolarAngle = 1.3;
  if (coarse) { controls.enableRotate = false; renderer.domElement.style.touchAction = 'pan-y'; }

  let busy = false, inBox = null;
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    home.dist = camera.aspect < 0.9 ? 17.5 / camera.aspect : Math.max(24, 34 / camera.aspect);
    if (!busy && !inBox) {
      const dir = camera.position.clone().sub(controls.target);
      if (dir.lengthSq() < 0.01) dir.copy(home.dir);
      camera.position.copy(controls.target).add(dir.normalize().multiplyScalar(home.dist));
    }
    // sur téléphone, le tapis monte dans la moitié haute (le texte est en bas)
    if (camera.aspect < 0.9) camera.setViewOffset(w, h, 0, h * 0.2, w, h); else camera.setViewOffset(w, h, 0, h * 0.1, w, h);
    camera.updateProjectionMatrix();
    if (!AV.userMoved && !AV.target) placeAvatarHome();
  }
  // Position de départ : juste au-dessus de mon nom, à l'écran
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function groundAt(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, camera);
    const hit = new THREE.Vector3();
    return rc.ray.intersectPlane(groundPlane, hit) ? hit : null;
  }
  function placeAvatarHome() {
    const a = anchor?.getBoundingClientRect?.();
    let p = a && a.width ? groundAt(a.left + Math.min(a.width, 320) * 0.42, a.top - 6) : null;
    if (!p) p = new THREE.Vector3(-3, 0, 7);
    avatar.position.copy(constrain(p));
    AV.heading = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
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
    const v = item.group.position.clone(); v.y += item.half * 2.1;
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
    item.group.position.set(pt.x, BELT_Y + item.half + item.lift + item.hover * 0.12, pt.z);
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
    updateAvatar(dt, clock.elapsedTime);
    if (!busy && !inBox) controls.update();
    if (hovered) onHover?.(hovered.key, screenPos(hovered));
    renderer.render(scene, camera);
  }

  // --- Déplacement du bonhomme ---
  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), step = new THREE.Vector3();
  function updateAvatar(dt, time) {
    step.set(0, 0, 0);
    if (!inBox && !busy) {
      // flèches : relatives à la caméra (haut = s'éloigner)
      camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
      right.crossVectors(fwd, new THREE.Vector3(0, 1, 0));
      if (AV.keys.has('ArrowUp')) step.add(fwd);
      if (AV.keys.has('ArrowDown')) step.sub(fwd);
      if (AV.keys.has('ArrowRight')) step.add(right);
      if (AV.keys.has('ArrowLeft')) step.sub(right);
    }
    if (AV.target) {
      step.set(AV.target.x - avatar.position.x, 0, AV.target.z - avatar.position.z);
      if (step.length() < 0.08) { step.set(0, 0, 0); }
    }
    AV.moving = step.lengthSq() > 0;
    if (AV.moving) {
      step.normalize().multiplyScalar(AV.speed * dt);
      const next = avatar.position.clone().add(step);
      const before = next.clone();
      constrain(next);
      // s'il bute sur le tapis, il glisse le long du bord
      if (next.distanceToSquared(before) > 1e-6 && AV.target) {
        const r = Math.hypot(next.x, next.z);
        const ang = Math.atan2(next.z, next.x);
        const tAng = Math.atan2(AV.target.z, AV.target.x);
        let d = tAng - ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const a2 = ang + Math.sign(d) * Math.min(Math.abs(d), (AV.speed * dt) / r);
        next.set(Math.cos(a2) * r, 0, Math.sin(a2) * r);
      }
      avatar.position.copy(next);
      const want = Math.atan2(step.x, step.z);
      let d = want - AV.heading; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      AV.heading += d * Math.min(1, dt * 12);
      AV.walk += dt * 11;
      onAvatarMove?.();
    } else {
      // à l'arrêt, il se tourne vers nous
      const want = Math.atan2(camera.position.x - avatar.position.x, camera.position.z - avatar.position.z);
      let d = want - AV.heading; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      AV.heading += d * Math.min(1, dt * 5);
      AV.walk *= 0.85;
    }
    bodyRoot.rotation.y = AV.heading;
    const sw = AV.moving ? Math.sin(AV.walk) * 0.7 : 0;
    legL.rotation.x = sw; legR.rotation.x = -sw;
    armL.rotation.x = -sw * 0.8; armR.rotation.x = sw * 0.8;
    // petit signe de la main quand il attend
    const idle = !AV.moving && !reduceMotion;
    const waving = idle && (time % 6) < 1.6;
    armR.rotation.z = waving ? 2.6 + Math.sin(time * 12) * 0.35 : armR.rotation.z * 0.85;
    if (!waving && !AV.moving) armR.rotation.x *= 0.85;
    const bob = AV.moving ? Math.abs(Math.sin(AV.walk)) * 0.06 : (reduceMotion ? 0 : Math.sin(time * 2) * 0.015);
    bodyRoot.position.y = bob;
    headMesh.position.y = 1.16 + HEAD_H * 0.42 + bob;
    headMesh.rotation.y = Math.atan2(camera.position.x - avatar.position.x, camera.position.z - avatar.position.z);
    headMesh.rotation.z = AV.moving ? Math.sin(AV.walk) * 0.05 : 0;
    avatar.visible = !inBox;

    // arrivé contre un carton en marchant aux flèches : on l'ouvre
    if (!AV.target && AV.moving && !busy && !inBox) {
      for (const it of items) {
        if (Math.hypot(it.group.position.x - avatar.position.x, it.group.position.z - avatar.position.z) < 1.05) { onPick?.(it.key); break; }
      }
    }
  }

  // Clavier : les flèches pilotent le bonhomme quand on est sur l'accueil
  const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  addEventListener('keydown', e => {
    if (!ARROWS.includes(e.key) || inBox || busy || document.body.classList.contains('in-universe')) return;
    if (e.target.closest?.('input, textarea, select, dialog')) return;
    e.preventDefault();
    AV.keys.add(e.key); AV.userMoved = true; AV.target = null;
  });
  addEventListener('keyup', e => AV.keys.delete(e.key));
  addEventListener('blur', () => AV.keys.clear());

  // Marcher jusqu'à un carton (clic sur un carton ou dans la liste)
  function walkTo(item) {
    return new Promise(res => {
      if (reduceMotion) { res(); return; }
      const t0 = performance.now();
      const follow = () => {
        // point au bord extérieur du tapis, en face du carton
        const p = item.group.position;
        const r = Math.hypot(p.x, p.z) || 1;
        AV.target = new THREE.Vector3(p.x / r * (BAND_OUT + 0.05), 0, p.z / r * (BAND_OUT + 0.05));
        const d = Math.hypot(AV.target.x - avatar.position.x, AV.target.z - avatar.position.z);
        if (d < 0.12 || performance.now() - t0 > 6000) { AV.target = null; res(); return; }
        requestAnimationFrame(follow);
      };
      follow();
    });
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
    AV.keys.clear();
    await walkTo(item);
    // il se tourne vers le carton et le soulève un peu
    AV.heading = Math.atan2(item.group.position.x - avatar.position.x, item.group.position.z - avatar.position.z);
    await new Promise(r => setTimeout(r, reduceMotion ? 0 : 250));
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
