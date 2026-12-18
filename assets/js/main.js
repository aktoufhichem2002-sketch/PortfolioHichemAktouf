// Interactions de la page : parcours, projets filtrables, fiches, photos, pupitre 3D.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ---------------- Parcours ---------------- */
const steps = [
  {
    when: '2021 – 2022',
    title: 'Licence informatique',
    place: 'Université Mohamed El Bachir El Ibrahimi, Bordj Bou Arréridj (Algérie)',
    text: 'Première année de licence : bases de la programmation et de l\'algorithmique.',
  },
  {
    when: '2022 – 2023',
    title: 'Première année de prépa intégrée',
    place: 'ESISAR, Grenoble INP — Valence',
    text: 'Première année de cycle préparatoire : maths, physique et informatique.',
  },
  {
    when: '2023 – 2026',
    title: 'BUT GEII, parcours automatisme et informatique industrielle',
    logo: ['assets/img/logo-iut1.png', 'IUT1, Université Grenoble Alpes'],
    place: 'IUT1, Université Grenoble Alpes',
    text: 'Trois ans entre électronique, électrotechnique, automates et supervision. Diplôme obtenu en 2026.',
    list: [
      'BUT 1 : robot suiveur de ligne, armoire électrique industrielle',
      'BUT 2 : maquettes multi-automates, IHM et supervision',
      'BUT 3 : système cobotique et vision industrielle',
    ],
  },
  {
    when: 'Sept. 2024 – août 2026',
    title: 'Alternance chez ARaymond France',
    place: 'Service automatisme, Saint-Égrève',
    text: 'Deux ans d\'alternance pendant le BUT. Un premier projet sur une maquette formeuse de boîtes, puis la migration de la supervision technique (GTC) des deux sites grenoblois.',
    project: 'gtc',
  },
  {
    when: 'Depuis 2026',
    title: 'Cycle ingénieur à l\'ECE Lyon, alternance chez Michelin',
    logo: ['assets/img/logo-ece.png', 'ECE, école d\'ingénieurs'],
    place: 'ECE Lyon · Michelin, site des Carmes, Clermont-Ferrand',
    text: 'Formation Digital Transformation & Innovation. Chez Michelin, je suis alternant ingénieur en supervision et automatisme industriel dans l\'équipe LTF (Layout, Transitic, Flow) : supervision des lignes de transitique sur l\'environnement Rockwell et FactoryTalk Optix.',
  },
];

const stops = [...document.querySelectorAll('.stop')];
const panel = document.getElementById('stepPanel');
const fill = document.getElementById('trackFill');

function showStep(i, focus = false, instant = false) {
  stops.forEach((b, k) => {
    b.setAttribute('aria-selected', String(k === i));
    b.tabIndex = k === i ? 0 : -1;
    b.classList.toggle('passed', k < i);
  });
  if (focus) stops[i].focus({ preventScroll: true });
  const tr = stops[i].parentElement;
  if (tr.scrollWidth > tr.clientWidth) {
    tr.scrollTo({ left: stops[i].offsetLeft - tr.clientWidth / 2 + stops[i].offsetWidth / 2, behavior: reduceMotion || instant ? 'auto' : 'smooth' });
  }
  fill.style.setProperty('--p', i / (stops.length - 1));
  const s = steps[i];
  panel.classList.remove('in');
  void panel.offsetWidth; // relance l'animation
  panel.innerHTML = `
    ${s.logo ? `<img class="step-logo" src="${s.logo[0]}" alt="${s.logo[1]}" />` : ''}
    <p class="step-when">${s.when}</p>
    <h3>${s.title}</h3>
    <p class="step-place">${s.place}</p>
    <p>${s.text}</p>
    ${s.list ? `<ul>${s.list.map(l => `<li>${l}</li>`).join('')}</ul>` : ''}
    ${s.project ? `<button type="button" class="linkish" data-open="${s.project}">Voir le projet GTC</button>` : ''}
  `;
  panel.classList.add('in');
}
stops.forEach((b, i) => {
  b.addEventListener('click', () => showStep(i));
  b.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') showStep(Math.min(i + 1, stops.length - 1), true);
    if (e.key === 'ArrowLeft') showStep(Math.max(i - 1, 0), true);
  });
});
requestAnimationFrame(() => showStep(stops.length - 1, false, true));

/* ---------------- Projets ---------------- */
const projects = [
  {
    id: 'gtc', tags: ['supervision', 'reseaux', 'automates'],
    title: 'Migration de la supervision technique de deux sites',
    meta: 'ARaymond France · 2024 – 2026',
    img: 'assets/img/araymond-gtc.jpg',
    short: 'De AVEVA/Citect vers Beckhoff TwinCAT HMI, sans couper les services.',
    goal: 'Remplacer la GTC (gestion technique centralisée) des deux sites de Grenoble, vieillissante, par une solution plus souple, sans interrompre le suivi des installations.',
    list: [
      'Analyse de la GTC existante et de ses limites',
      'Comparaison des solutions avec des intégrateurs ; choix de TwinCAT HMI plutôt que PcVue pour le coût et le développement web',
      'Passage d\'OPC DA à OPC UA avec KEPServerEX et le module TF6100',
      'Synoptiques du module Eau Process (eau froide, glacée, nappe), dessinés sous Inkscape',
      'Convention de nommage, dossier technique et FAQ pour l\'équipe',
    ],
  },
  {
    id: 'maquette', tags: ['automates', 'supervision', 'reseaux'],
    title: 'Maquette formeuse de boîtes',
    meta: 'ARaymond France · 2024',
    img: 'assets/img/araymond-maquette.jpg',
    short: 'Deux automates en Modbus RTU et une IHM Vijeo Designer.',
    goal: 'Programmer et superviser une maquette de machine qui forme des boîtes, en premier projet d\'alternance.',
    list: [
      'Analyse et conception du cycle machine',
      'Deux automates (principal et réglage) qui communiquent en Modbus RTU',
      'IHM sous Vijeo Designer reliée à l\'automate',
      'Prise en compte de la documentation technique et de la sécurité',
    ],
  },
  {
    id: 'cobot', tags: ['robotique', 'automates', 'reseaux'],
    title: 'Système cobotique et vision industrielle',
    meta: 'BUT GEII · 3e année',
    img: 'assets/img/cobot.jpg',
    short: 'Cobot, S7-1500, variateur, IO-Link et RFID sur un même réseau PROFINET.',
    goal: 'Mettre en œuvre une cellule où un cobot, un convoyeur et des capteurs travaillent ensemble.',
    list: [
      'Analyse fonctionnelle du système cobotique',
      'Automates S7-1200 et S7-1500 pour coordonner le process',
      'Pilotage d\'un variateur pour la bande transporteuse',
      'Capteurs IO-Link supervisés avec Moneo',
      'Lecture et écriture de tags RFID',
      'Communication PROFINET entre tous les équipements',
    ],
  },
  {
    id: 'ihm', tags: ['supervision'],
    title: 'IHM et supervision',
    meta: 'BUT GEII · 2e année',
    img: 'assets/img/supervision.jpg',
    short: 'Serveur OPC Kepware, supervision Panorama, écran Vijeo Designer.',
    goal: 'Concevoir une IHM et une supervision pour suivre et piloter un process industriel.',
    list: [
      'Serveur OPC avec Kepware pour lire les variables de l\'automate',
      'Supervision Panorama connectée au serveur OPC',
      'IHM sous Vijeo Designer',
      'Liaison des écrans aux variables automate',
    ],
  },
  {
    id: 'maquettes', tags: ['automates', 'reseaux'],
    title: 'Maquettes multi-automates',
    meta: 'BUT GEII · 2e année',
    img: 'assets/img/reseau-automates.jpg',
    short: 'Plusieurs automates et protocoles : Modbus, CAN, Profibus.',
    goal: 'Programmer des maquettes avec des automates différents qui doivent se parler.',
    list: [
      'Étude des automates et de leur architecture',
      'Protocoles Modbus, CAN et Profibus',
      'Programmation en ladder et en texte structuré',
      'Tests de communication entre automates et documentation',
    ],
  },
  {
    id: 'robot', tags: ['electronique', 'logiciel'],
    title: 'Robot suiveur de ligne',
    meta: 'BUT GEII · 1re année',
    img: 'assets/img/robot-suiveur.jpg',
    short: 'Cartes dessinées sous KiCad, soudées à la main, programme en C++.',
    goal: 'Concevoir un robot autonome qui suit une ligne au sol, de la carte électronique au code.',
    list: [
      'Schéma et routage des cartes sous KiCad',
      'Dimensionnement et choix des composants',
      'Fabrication, soudure et tests des cartes',
      'Programmation en C++ sur microcontrôleur, réglage de la régulation',
    ],
  },
  {
    id: 'armoire', tags: ['electronique'],
    title: 'Armoire électrique industrielle',
    meta: 'BUT GEII · 1re année',
    img: 'assets/img/armoire.jpg',
    short: 'Du schéma à la mise sous tension.',
    goal: 'Câbler et mettre en service une armoire complète à partir d\'un schéma.',
    list: [
      'Schéma électrique et implantation des composants',
      'Câblage de l\'armoire',
      'Mesures, dépannage et vérifications',
      'Mise sous tension',
    ],
  },
  {
    id: 'minios', tags: ['logiciel'],
    title: 'MiniOS',
    meta: 'ECE Lyon · 2026 · équipe de 3',
    img: null, glyph: 'C', link: ['minios', 'Ouvrir le carton MiniOS'],
    short: 'Un petit système d\'exploitation simulé en C.',
    goal: 'Simuler en espace utilisateur ce que fait un système d\'exploitation.',
    list: [
      'Processus et PCB, ordonnanceur à trois politiques',
      'Mémoire simulée, entrées-sorties',
      'Mutex et sémaphores',
      'Traces d\'exécution et graphique',
    ],
  },
  {
    id: 'jeu', tags: ['logiciel'],
    title: 'Le Petit Aventurier',
    meta: 'ECE Lyon · 2026 · équipe de 3',
    img: null, glyph: '2D', link: ['jeu', 'Ouvrir le carton du jeu'],
    short: 'Jeu de plateforme en C avec raylib. Ma partie : les 10 niveaux.',
    goal: 'Créer un jeu de plateforme 2D en C, en équipe.',
    list: [
      'Langage C et bibliothèque raylib',
      'Ma partie : la conception et le code des 10 niveaux, du plus simple au plus dur',
      'Ambiance donjon sombre',
    ],
  },
];

const grid = document.getElementById('projectGrid');
grid.innerHTML = projects.filter(p => p.img).map(p => `
  <button type="button" class="tile tilt" data-id="${p.id}" data-tags="${p.tags.join(' ')}">
    <span class="tile-media">${p.img
      ? `<img src="${p.img}" alt="" loading="lazy" />`
      : `<span class="glyph" aria-hidden="true">${p.glyph}</span>`}</span>
    <span class="tile-meta">${p.meta}</span>
    <span class="tile-title">${p.title}</span>
    <span class="tile-short">${p.short}</span>
  </button>`).join('');

// Filtres
const chips = [...document.querySelectorAll('.chip')];
chips.forEach(c => c.addEventListener('click', () => {
  chips.forEach(o => o.setAttribute('aria-pressed', String(o === c)));
  const tag = c.dataset.tag;
  grid.querySelectorAll('.tile').forEach(t => {
    const on = tag === 'all' || t.dataset.tags.split(' ').includes(tag);
    t.classList.toggle('dim', !on);
  });
  grid.classList.toggle('filtered', tag !== 'all');
}));

// Fiche projet
const dlg = document.getElementById('projectDialog');
function openProject(id) {
  const p = projects.find(x => x.id === id);
  if (!p) return;
  const img = document.getElementById('dlgImg');
  img.hidden = !p.img;
  if (p.img) { img.src = p.img; img.alt = ''; }
  document.getElementById('dlgMeta').textContent = p.meta;
  document.getElementById('dlgTitle').textContent = p.title;
  document.getElementById('dlgGoal').textContent = p.goal;
  document.getElementById('dlgList').innerHTML = p.list.map(l => `<li>${l}</li>`).join('');
  const link = document.getElementById('dlgLink');
  link.hidden = !p.link;
  if (p.link) { link.href = '#/' + p.link[0]; link.dataset.box = p.link[0]; link.textContent = p.link[1]; }
  dlg.showModal();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-id], [data-open]');
  if (t) openProject(t.dataset.id || t.dataset.open);
});
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.id === 'dlgLink') dlg.close(); });

/* ---------------- Inclinaison 3D au survol ---------------- */
if (finePointer && !reduceMotion) {
  document.addEventListener('pointermove', e => {
    const el = e.target.closest?.('.tilt');
    document.querySelectorAll('.tilt.tilting').forEach(o => { if (o !== el) { o.classList.remove('tilting'); o.style.removeProperty('--rx'); o.style.removeProperty('--ry'); } });
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.classList.add('tilting');
    el.style.setProperty('--ry', `${x * 10}deg`);
    el.style.setProperty('--rx', `${-y * 10}deg`);
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  });
}

/* ---------------- Pile de photos ---------------- */
const deck = document.getElementById('deck');
let order = [...deck.children];
function layoutDeck() {
  order.forEach((card, i) => {
    card.style.setProperty('--i', i);
    card.style.zIndex = String(order.length - i);
    card.tabIndex = i === 0 ? 0 : -1;
    card.style.pointerEvents = i === 0 ? 'auto' : 'none';
    card.setAttribute('aria-label', 'Photo suivante');
    card.setAttribute('aria-hidden', String(i !== 0));
  });
}
deck.addEventListener('click', e => {
  const card = e.target.closest('.deck-card');
  if (!card || card !== order[0]) return;
  card.classList.add('flying');
  setTimeout(() => {
    card.classList.remove('flying');
    order = [...order.slice(1), card];
    layoutDeck();
    order[0].focus({ preventScroll: true });
  }, reduceMotion ? 0 : 380);
});
layoutDeck();

/* ---------------- Titre et apparitions au défilement ---------------- */
document.querySelectorAll('.hero-name span').forEach((line, li) => {
  line.innerHTML = [...line.textContent].map((ch, i) => `<b style="--d:${li * 6 + i}">${ch}</b>`).join('');
});
document.documentElement.classList.add('ready');

if (!reduceMotion && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  // les tuiles de projet arrivent l'une après l'autre
  document.querySelectorAll('.tile').forEach((tile, i) => {
    tile.classList.add('reveal');
    tile.style.setProperty('--delay', `${(i % 3) * 90}ms`);
    io.observe(tile);
  });
} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('shown'));
}


/* ---------------- Cartons et univers ---------------- */
const BOXES = [
  { key: 'moi', label: 'Qui je suis', hint: 'Michelin, ECE, outils', style: 'portrait' },
  { key: 'parcours', label: 'Parcours', hint: 'de 2021 à aujourd\'hui', style: 'stamps' },
  { key: 'projets-but', label: 'Projets BUT', hint: 'IUT et ARaymond', style: 'crate' },
  { key: 'projets-ece', label: 'Projets ECE', hint: 'jeu et MiniOS', style: 'circuit' },
  { key: 'musique', label: 'Musique', hint: 'guitare et piano', style: 'flightcase' },
  { key: 'randonnee', label: 'Randonnée', hint: 'la vidéo', style: 'mountain' },
  { key: 'contact', label: 'Contact', hint: 'écrire, appeler', style: 'mail' },
];
const labelOf = k => BOXES.find(b => b.key === k)?.label || k;
const dive = document.getElementById('dive');
const tip = document.getElementById('boxTip');
let line = null;
let current = null;
let switching = false;

// liens vers les autres cartons dans la barre de chaque univers
document.querySelectorAll('.universe').forEach(u => {
  const self = u.dataset.parent || u.dataset.key;
  u.querySelector('.u-next').innerHTML = BOXES.filter(b => b.key !== self)
    .map(b => `<button type="button" data-box="${b.key}">${b.label}</button>`).join('');
});

const wait = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
const parentOf = key => document.getElementById('u-' + key)?.dataset.parent || null;
let detail = null; // univers « détail » ouvert par-dessus (le jeu, MiniOS)

function showUniverse(u) {
  u.hidden = false;
  u.scrollTop = 0;
  u.classList.remove('leaving');
  void u.offsetWidth;
  u.classList.add('entering');
  u.querySelectorAll('.reveal').forEach(el => el.classList.add('shown'));
  setTimeout(() => u.classList.remove('entering'), reduceMotion ? 0 : 700);
}
async function hideUniverse(u, ms = 550) {
  u.classList.add('leaving');
  await wait(ms);
  u.hidden = true;
  u.classList.remove('leaving');
}
function setHash(path, push) {
  const url = path ? '#/' + path : location.pathname;
  if (push) history.pushState({}, '', url); else history.replaceState({}, '', url);
}

async function openBox(key, { instant = false, push = true } = {}) {
  if (switching || !document.getElementById('u-' + key)) return;
  const parent = parentOf(key);
  if (parent) return openDetail(key, { instant, push });
  if (current === key && !detail) return;
  switching = true;
  tip.hidden = true;
  if (detail) await closeDetail({ push: false, quick: true });
  if (current && current !== key) { switching = false; await closeBox({ push: false, quick: true }); switching = true; }
  if (current !== key) {
    setHash(key, push);
    document.body.classList.add('diving');
    if (line && !instant) await line.enter(key);
    else if (line) line.jumpInside(key);
    const u = document.getElementById('u-' + key);
    document.body.classList.add('in-universe');
    showUniverse(u);
    current = key;
    document.title = labelOf(key) + ' — Hichem Aktouf';
    onUniverse(key, true);
    await wait(700);
    u.querySelector('.u-back').focus({ preventScroll: true });
  }
  switching = false;
}

async function openDetail(key, { instant = false, push = true } = {}) {
  const parent = parentOf(key);
  if (current !== parent) await openBox(parent, { instant, push: false });
  if (detail === key) return;
  switching = true;
  setHash(parent + '/' + key, push);
  const p = document.getElementById('u-' + parent);
  const d = document.getElementById('u-' + key);
  p.classList.add('behind');
  showUniverse(d);
  detail = key;
  onUniverse(key, true);
  await wait(500);
  p.hidden = true;
  p.classList.remove('behind');
  d.querySelector('.u-back').focus({ preventScroll: true });
  switching = false;
}

async function closeDetail({ push = true, quick = false } = {}) {
  if (!detail) return;
  const key = detail;
  const p = document.getElementById('u-' + parentOf(key));
  onUniverse(key, false);
  p.hidden = false;
  await hideUniverse(document.getElementById('u-' + key), quick ? 300 : 450);
  detail = null;
  if (push) setHash(current, true);
  p.querySelector(`[data-detail="${key}"]`)?.focus({ preventScroll: true });
}

async function closeBox({ push = true, quick = false } = {}) {
  if (!current || switching) return;
  switching = true;
  if (detail) await closeDetail({ push: false, quick: true });
  const key = current;
  onUniverse(key, false);
  await hideUniverse(document.getElementById('u-' + key), quick ? 350 : 550);
  document.body.classList.remove('in-universe');
  current = null;
  document.title = 'Hichem Aktouf — supervision et automatisme industriel';
  if (push) setHash('', true);
  if (line) await line.exit();
  document.body.classList.remove('diving');
  document.querySelector(`.box-list [data-box="${key}"]`)?.focus({ preventScroll: true });
  switching = false;
}

document.addEventListener('click', e => {
  const d = e.target.closest('[data-detail]');
  if (d) { openDetail(d.dataset.detail); return; }
  const b = e.target.closest('[data-box]');
  if (b) { e.preventDefault(); openBox(b.dataset.box); return; }
  const back = e.target.closest('.u-back');
  if (back) { if (back.closest('[data-parent]')) closeDetail(); else closeBox(); }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !current || dlg.open || switching) return;
  if (detail) closeDetail(); else closeBox();
});
window.addEventListener('popstate', () => {
  const parts = (location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?/) || []).slice(1).filter(Boolean);
  if (!parts.length) { if (current) closeBox({ push: false }); return; }
  if (!parts[1] && detail && parts[0] === parentOf(detail)) { closeDetail({ push: false }); return; }
  openBox(parts[1] || parts[0], { push: false });
});

// survol de la liste : le carton correspondant se met en avant sur le tapis
document.querySelectorAll('.box-list button').forEach(b => {
  b.addEventListener('mouseenter', () => line?.highlight(b.dataset.box));
  b.addEventListener('focus', () => line?.highlight(b.dataset.box));
  b.addEventListener('mouseleave', () => line?.highlight(null));
  b.addEventListener('blur', () => line?.highlight(null));
});

import('./scene.js').then(({ createLine }) => createLine(document.getElementById('scene'), {
  boxes: BOXES,
  photo: 'assets/img/moi-detoure.png',
  head: 'assets/img/tete.png',
  anchor: document.querySelector('.landing .hero-name'),
  onAvatarMove: () => document.getElementById('walkHint')?.classList.add('done'),
  onPick: key => openBox(key),
  onHover: (key, pos, byKeys) => {
    document.querySelectorAll('.box-list button').forEach(b => b.classList.toggle('lit', b.dataset.box === key));
    if (!key) { tip.hidden = true; return; }
    tip.hidden = false;
    tip.innerHTML = byKeys ? `<kbd>Entrée</kbd> pour ouvrir : ${labelOf(key)}` : 'Ouvrir : ' + labelOf(key);
    tip.classList.toggle('keys', !!byKeys);
    tip.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  },
})).then(l => {
  line = l;
  const parts = (location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?/) || []).slice(1).filter(Boolean);
  if (parts.length) openBox(parts[1] || parts[0], { instant: true, push: false });
}).catch(err => {
  console.error(err);
  document.querySelector('.landing').classList.add('no3d');
  const parts = (location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?/) || []).slice(1).filter(Boolean);
  if (parts.length) openBox(parts[1] || parts[0], { push: false });
});

/* ---------------- Ce qui se passe à l'ouverture de chaque univers ---------------- */
let game = null, gameLoading = null;
function onUniverse(key, open) {
  if (key === 'jeu') {
    gameOpen = open;
    if (open) loadGame();
  }
  if (key === 'randonnee') {
    const v = document.getElementById('hikeVideo');
    if (open) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  }
  if (key === 'parcours' && open) requestAnimationFrame(() => showStep(stops.length - 1, false, true));
}

/* ---------------- Le Petit Aventurier ---------------- */
let gameOpen = false;
const gameCanvas = document.getElementById('gameCanvas');
function loadGame() {
  if (gameLoading) { gameLoading.then(g => g && kick(g)); return; }
  gameLoading = import('../../demos/aventurier/game.js')
    .then(({ startGame }) => startGame(gameCanvas, { isActive: () => gameOpen && !document.hidden && !dlg.open }))
    .then(g => {
      game = g;
      document.getElementById('gameLoading')?.remove();
      document.querySelectorAll('.touchpad button').forEach(b => {
        const k = +b.dataset.k;
        b.addEventListener('pointerdown', ev => { ev.preventDefault(); g.hold(k, true); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => g.hold(k, false)));
      });
      kick(g);
      return g;
    })
    .catch(() => { const l = document.getElementById('gameLoading'); if (l) l.textContent = 'Le jeu n\'a pas pu se charger sur ce navigateur.'; return null; });
}
// la partie démarre toute seule à l'arrivée dans le carton
function kick(g) { setTimeout(() => { if (gameOpen) g.press(257); }, 1100); }

/* ---------------- Randonnée : le son ---------------- */
const hikeSound = document.getElementById('hikeSound');
hikeSound.addEventListener('click', () => {
  const v = document.getElementById('hikeVideo');
  v.muted = !v.muted;
  if (!v.muted) v.play().catch(() => {});
  hikeSound.setAttribute('aria-pressed', String(!v.muted));
  hikeSound.textContent = v.muted ? 'Activer le son' : 'Couper le son';
});
