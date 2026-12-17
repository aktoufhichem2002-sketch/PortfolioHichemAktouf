// Le Petit Aventurier dans le navigateur.
// game.wasm est le code C de l'équipe (game.c, level.c, player.c) compilé tel quel ;
// ce fichier remplace raylib : il dessine sur un <canvas> et transmet le clavier.
const BASE = new URL('.', import.meta.url);
const W = 1000, H = 600;

const KEYS = {
  ArrowRight: 262, ArrowLeft: 263, ArrowDown: 264, ArrowUp: 265,
  ' ': 32, Spacebar: 32, Enter: 257, Backspace: 259, Delete: 261,
  m: 77, M: 77, r: 82, R: 82,
};
const TEXTURES = ['girl_idle', 'girl_run1', 'girl_jump', 'girl_fall', 'boy_idle', 'boy_run1', 'boy_jump', 'boy_fall', 'ece_logo']
  .map(n => `assets/${n}.png`);

export async function startGame(canvas, { isActive }) {
  const ctx = canvas.getContext('2d');
  canvas.width = W; canvas.height = H;

  // images du jeu, chargées avant de démarrer
  const images = new Map();
  await Promise.all(TEXTURES.map(path => new Promise(res => {
    const img = new Image();
    img.onload = () => { images.set(path, img); res(); };
    img.onerror = res;
    img.src = new URL(path, BASE);
  })));
  const texList = [null];

  let mem;
  const dec = new TextDecoder();
  const str = (ptr, len) => dec.decode(new Uint8Array(mem.buffer, ptr, len));
  const rgba = (r, g, b, a) => `rgba(${r},${g},${b},${a / 255})`;
  const font = size => `700 ${size}px "Barlow", "Trebuchet MS", sans-serif`;

  const down = new Set();
  let pressed = new Set();
  let frameDt = 1 / 60;
  const t0 = performance.now();

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, w, h, Math.max(0, r)) : ctx.rect(x, y, w, h);
  }

  const rl = {
    rect(x, y, w, h, r, g, b, a) { ctx.fillStyle = rgba(r, g, b, a); ctx.fillRect(x, y, w, h); },
    rectLines(x, y, w, h, th, r, g, b, a) { ctx.strokeStyle = rgba(r, g, b, a); ctx.lineWidth = th; ctx.strokeRect(x + th / 2, y + th / 2, w - th, h - th); },
    gradV(x, y, w, h, r1, g1, b1, a1, r2, g2, b2, a2) {
      const gr = ctx.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, rgba(r1, g1, b1, a1)); gr.addColorStop(1, rgba(r2, g2, b2, a2));
      ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
    },
    rrect(x, y, w, h, rad, r, g, b, a) { ctx.fillStyle = rgba(r, g, b, a); rr(x, y, w, h, rad); ctx.fill(); },
    rrectLines(x, y, w, h, rad, th, r, g, b, a) { ctx.strokeStyle = rgba(r, g, b, a); ctx.lineWidth = th; rr(x, y, w, h, rad); ctx.stroke(); },
    circle(x, y, rad, r, g, b, a) { ctx.fillStyle = rgba(r, g, b, a); ctx.beginPath(); ctx.arc(x, y, Math.max(0, rad), 0, Math.PI * 2); ctx.fill(); },
    ring(x, y, inner, outer, a0, a1, r, g, b, a) {
      const s = a0 * Math.PI / 180, e = a1 * Math.PI / 180;
      ctx.fillStyle = rgba(r, g, b, a); ctx.beginPath();
      ctx.arc(x, y, outer, s, e); ctx.arc(x, y, inner, e, s, true); ctx.closePath(); ctx.fill();
    },
    tri(x1, y1, x2, y2, x3, y3, r, g, b, a) { ctx.fillStyle = rgba(r, g, b, a); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.closePath(); ctx.fill(); },
    text(p, len, x, y, size, r, g, b, a) { ctx.font = font(size); ctx.textBaseline = 'top'; ctx.fillStyle = rgba(r, g, b, a); ctx.fillText(str(p, len), x, y - size * 0.06); },
    measure(p, len, size) { ctx.font = font(size); return Math.round(ctx.measureText(str(p, len)).width); },
    keyDown: k => (down.has(k) ? 1 : 0),
    keyPressed: k => (pressed.has(k) ? 1 : 0),
    time: () => (performance.now() - t0) / 1000,
    frameTime: () => frameDt,
    loadTex(p, len) {
      const img = images.get(str(p, len));
      if (!img) return 0;
      texList.push(img);
      return texList.length - 1;
    },
    texW: id => texList[id].naturalWidth,
    texH: id => texList[id].naturalHeight,
    drawTex(id, sx, sy, sw, sh, dx, dy, dw, dh, a) {
      const img = texList[id]; if (!img) return;
      ctx.save(); ctx.globalAlpha = a / 255;
      if (sw < 0) { ctx.translate(dx + dw, dy); ctx.scale(-1, 1); ctx.drawImage(img, sx + sw, sy, -sw, sh, 0, 0, dw, dh); }
      else ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      ctx.restore();
    },
  };

  // WASI minimal : pas de fichiers (la sauvegarde est simplement ignorée), une horloge, la console
  const EBADF = 8;
  const wasi = {
    clock_time_get(id, prec, out) { new DataView(mem.buffer).setBigUint64(out, BigInt(Date.now()) * 1000000n, true); return 0; },
    fd_write(fd, iovs, n, written) {
      const dv = new DataView(mem.buffer); let total = 0;
      for (let i = 0; i < n; i++) total += dv.getUint32(iovs + i * 8 + 4, true);
      dv.setUint32(written, total, true); return 0;
    },
    fd_prestat_get: () => EBADF, fd_prestat_dir_name: () => EBADF, path_open: () => 44,
    fd_read: () => EBADF, fd_seek: () => EBADF, fd_close: () => 0, fd_fdstat_get: () => EBADF,
    fd_fdstat_set_flags: () => EBADF, proc_exit() {},
  };

  const { instance } = await WebAssembly.instantiateStreaming(fetch(new URL('game.wasm', BASE)), { rl, wasi_snapshot_preview1: wasi })
    .catch(async () => WebAssembly.instantiate(await (await fetch(new URL('game.wasm', BASE))).arrayBuffer(), { rl, wasi_snapshot_preview1: wasi }));
  mem = instance.exports.memory;
  instance.exports._initialize?.();
  instance.exports.web_init();

  // Clavier : le jeu prend les touches seulement quand il est à l'écran,
  // sans avoir à cliquer dessus. Flèches et espace ne font alors plus défiler la page.
  addEventListener('keydown', e => {
    if (!isActive()) return;
    const k = KEYS[e.key];
    if (k === undefined || e.target.closest?.('input, textarea, select')) return;
    e.preventDefault();
    if (!down.has(k)) pressed.add(k);
    down.add(k);
  });
  addEventListener('keyup', e => { const k = KEYS[e.key]; if (k !== undefined) down.delete(k); });
  addEventListener('blur', () => down.clear());

  let last = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    frameDt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    if (!isActive()) { down.clear(); return; }
    ctx.clearRect(0, 0, W, H);
    instance.exports.web_frame();
    pressed = new Set();
  }
  requestAnimationFrame(loop);

  return {
    press(k) { pressed.add(k); },
    hold(k, on) { if (on) { if (!down.has(k)) pressed.add(k); down.add(k); } else down.delete(k); },
  };
}
