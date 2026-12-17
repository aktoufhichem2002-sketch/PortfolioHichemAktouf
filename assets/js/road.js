// Navigation : une route verticale avec des virages sur toute la hauteur de la page.
// Un petit technicien court dessus au rythme du défilement ; les panneaux mènent aux sections.
const NS = 'http://www.w3.org/2000/svg';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createRoad(stops) {
  const layer = document.createElement('div');
  layer.className = 'road-layer';
  layer.innerHTML = `
    <svg class="road-svg" aria-hidden="true">
      <path class="road-edge" />
      <path class="road-asphalt" />
      <path class="road-line" />
    </svg>
    <nav class="road-signs" aria-label="Sections de la page"></nav>
    <div class="runner" aria-hidden="true">
      <svg viewBox="0 0 40 52" width="40" height="52">
        <g class="r-body">
          <g class="r-leg r-leg-b"><rect x="17" y="31" width="5" height="13" rx="2.5"/><rect x="15" y="42" width="8" height="4" rx="2"/></g>
          <g class="r-arm r-arm-b"><rect x="18" y="20" width="4" height="12" rx="2"/></g>
          <rect class="r-torso" x="13" y="18" width="14" height="16" rx="4"/>
          <rect class="r-strap" x="13" y="27" width="14" height="3"/>
          <circle class="r-head" cx="20" cy="12" r="6.5"/>
          <path class="r-hat" d="M12.5 10.5 a7.5 7 0 0 1 15 0 h2 v2.4 h-19 v-2.4 z"/>
          <g class="r-leg r-leg-f"><rect x="18" y="31" width="5" height="13" rx="2.5"/><rect x="18" y="42" width="8" height="4" rx="2"/></g>
          <g class="r-arm r-arm-f"><rect x="18" y="20" width="4" height="12" rx="2"/></g>
        </g>
      </svg>
    </div>`;
  document.body.appendChild(layer);

  const svg = layer.querySelector('.road-svg');
  const paths = [...svg.querySelectorAll('path')];
  const signs = layer.querySelector('.road-signs');
  const runner = layer.querySelector('.runner');
  const measure = paths[1];

  let H = 0, W = 0, total = 0;
  const yTable = []; // [length, y] pour retrouver un point à partir d'une hauteur

  function build() {
    W = layer.clientWidth;
    H = document.documentElement.scrollHeight;
    layer.style.height = H + 'px';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);

    // virages : on alterne gauche / droite tous les ~320 px
    const pad = Math.max(16, W * 0.22);
    const left = pad, right = W - pad;
    const step = W > 100 ? 320 : 260;
    let d = `M ${W / 2} 0`;
    let x0 = W / 2, y0 = 0, side = 0;
    for (let y = step / 2; y < H + step; y += step) {
      const x = side % 2 ? right : left;
      d += ` C ${x0} ${y0 + step * 0.55}, ${x} ${y - step * 0.55}, ${x} ${y}`;
      x0 = x; y0 = y; side++;
    }
    paths.forEach(p => p.setAttribute('d', d));
    total = measure.getTotalLength();
    yTable.length = 0;
    for (let l = 0; l <= total; l += 8) yTable.push([l, measure.getPointAtLength(l).y]);

    // panneaux
    signs.innerHTML = '';
    stops.forEach(({ id, label }) => {
      const el = document.getElementById(id);
      if (!el) return;
      const y = Math.max(90, el.getBoundingClientRect().top + window.scrollY + 40);
      const p = pointAtY(y);
      const a = document.createElement('a');
      a.className = 'sign';
      a.href = '#' + id;
      a.style.top = p.y + 'px';
      a.style.left = p.x + 'px';
      a.dataset.side = p.x < W / 2 ? 'r' : 'l';
      a.innerHTML = `<span class="sign-post"></span><span class="sign-board">${label}</span>`;
      a.dataset.target = id;
      signs.appendChild(a);
    });
    place();
  }

  function lengthAtY(y) {
    let lo = 0, hi = yTable.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (yTable[m][1] < y) lo = m + 1; else hi = m; }
    return yTable[lo] ? yTable[lo][0] : 0;
  }
  function pointAtY(y) { return measure.getPointAtLength(lengthAtY(y)); }

  let lastY = window.scrollY, idleTimer = 0, lastX = 0;
  function place() {
    if (!total) return;
    const y = window.scrollY + window.innerHeight * 0.42;
    const l = lengthAtY(y);
    const p = measure.getPointAtLength(l);
    const ahead = measure.getPointAtLength(Math.min(total, l + 6));
    const dx = ahead.x - p.x, dy = ahead.y - p.y;
    const goingDown = window.scrollY >= lastY;
    // tourne le personnage dans le sens de la course
    const faceRight = goingDown ? dx >= 0 : dx < 0;
    const tilt = Math.atan2(dx, dy) * (180 / Math.PI) * -0.25;
    const s = parseFloat(getComputedStyle(runner).getPropertyValue('--s')) || 1.45;
    runner.style.transform = `translate(${p.x - 20}px, ${p.y - 46}px) scale(${faceRight ? s : -s}, ${s}) rotate(${tilt}deg)`;
    if (Math.abs(window.scrollY - lastY) > 1) {
      runner.classList.add('running');
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => runner.classList.remove('running'), 140);
    }
    lastY = window.scrollY; lastX = p.x;

    // panneau courant
    let current = null;
    signs.querySelectorAll('.sign').forEach(s => {
      if (parseFloat(s.style.top) <= y + 60) current = s;
    });
    signs.querySelectorAll('.sign').forEach(s => s.classList.toggle('here', s === current));
  }

  let raf = 0;
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; place(); }); }, { passive: true });
  let rt = 0;
  const rebuild = () => { clearTimeout(rt); rt = setTimeout(build, 120); };
  window.addEventListener('resize', rebuild);
  new ResizeObserver(rebuild).observe(document.querySelector('main'));
  window.addEventListener('load', build);
  build();

  if (reduceMotion) runner.classList.add('still');
}
