/* MacBook Pro — концепт-презентация
   Three.js (процедурная 3D-модель) + GSAP ScrollTrigger + Lenis
   © 2026 Liksier — https://github.com/Liksier
   Все права защищены. Копирование и публикация без разрешения автора запрещены (см. LICENSE). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';

const { gsap, ScrollTrigger } = window;
window.__mbReady = !!(gsap && ScrollTrigger); // скрипт запустился — прелоадер снимет сам (см. страховку в index.html)
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true }); // не пересчитывать при скрытии адресной строки на телефоне

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const isMobile = () => innerWidth <= 820 || innerWidth / innerHeight < 0.8;

// всегда стартуем с начала — интро и анимации секций рассчитаны на это
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

/* ------------------------------------------------------------------ */
/* Покрытия корпуса                                                    */
/* ------------------------------------------------------------------ */
const FINISHES = [
  { name: 'Серебристый',        hex: '#e3e4e6', metal: 1.0,  rough: 0.30, glow: '#cfd6de' },
  { name: 'Космический чёрный', hex: '#3a3b3f', metal: 0.9,  rough: 0.42, glow: '#6d7686' },
  { name: 'Ледяной',            hex: '#a9cfe6', metal: 1.0,  rough: 0.28, glow: '#8fd3ff' },
  { name: 'Полночь',            hex: '#2c3a52', metal: 0.95, rough: 0.34, glow: '#4d7dff' },
];
let finishIdx = 0;

/* ------------------------------------------------------------------ */
/* Плавный скролл                                                     */
/* ------------------------------------------------------------------ */
let lenis = null;
if (!REDUCE && window.Lenis) {
  lenis = new window.Lenis({ duration: 1.2, smoothWheel: true, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToTop = () => (lenis ? lenis.scrollTo(0, { duration: 2.2 }) : scrollTo({ top: 0, behavior: REDUCE ? 'auto' : 'smooth' }));

/* ------------------------------------------------------------------ */
/* DOM: разбиение на слова, фон, ленты, счётчики                      */
/* ------------------------------------------------------------------ */
function splitWords(el) {
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.className = 'wi'; i.textContent = part;
          w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
}
document.querySelectorAll('[data-split]').forEach(splitWords);

// фоновые строки мелкого текста (как в референсе)
(() => {
  const words = ['PROLED XDR', 'M5 MAX', 'TOUCH', 'THUNDERBOLT 5', '24 ЧАСА', 'WI-FI 7', 'DYNAMIC ISLAND', '128 ГБ', '614 ГБ/С', 'MACOS 27', 'MAGSAFE 3', '2000 НИТ', '120 ГЦ', 'NANO-TEXTURE'];
  const box = document.querySelector('.bgtext');
  const rows = Math.ceil(innerHeight * 1.2 / 22);
  let html = '';
  for (let r = 0; r < rows; r++) {
    let line = '';
    for (let k = 0; k < 24; k++) line += words[(r * 5 + k * 3) % words.length] + ' · ';
    html += `<div>${line}${line}</div>`;
  }
  box.innerHTML = html;
})();

const fmt = (v, dec) => v.toLocaleString('ru-RU', { minimumFractionDigits: dec, maximumFractionDigits: dec });
const counters = [...document.querySelectorAll('[data-count]')];
counters.forEach(el => { el.textContent = fmt(0, +(el.dataset.dec || 0)); });
function runCount(el) {
  const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), o = { v: 0 };
  gsap.killTweensOf(el._o || {});
  el._o = o;
  gsap.to(o, { v: to, duration: REDUCE ? 0.01 : 2.2, ease: 'power3.out', onUpdate: () => { el.textContent = fmt(o.v, dec); } });
}

/* ------------------------------------------------------------------ */
/* Прелоадер и интро                                                   */
/* ------------------------------------------------------------------ */
document.body.classList.add('loading');
const ld = { v: 0 };
const ldNum = document.getElementById('ldNum');
let introStarted = false;
let gl = null; // ссылка на 3D-сцену (если WebGL доступен)

function startIntro() {
  if (introStarted) return; introStarted = true;
  const tl = gsap.timeline();
  tl.to(ld, { v: 100, duration: REDUCE ? 0.1 : 1.1, ease: 'power2.inOut', onUpdate: () => { ldNum.textContent = Math.round(ld.v); } })
    .to('.loader', { yPercent: -100, duration: REDUCE ? 0.1 : 1.0, ease: 'expo.inOut', onComplete: () => {
      document.querySelector('.loader').remove();
      document.body.classList.remove('loading');
      lenis && lenis.start();
    } })
    .add(() => gl && gl.intro(), '-=0.55')
    .from('.hero .wi', { yPercent: 115, duration: 1.3, ease: 'expo.out', stagger: 0.06 }, '-=0.35')
    .from('.hero [data-fade]', { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.12 }, '<0.3');
}
lenis && lenis.stop();

/* ------------------------------------------------------------------ */
/* Анимации секций при скролле                                         */
/* ------------------------------------------------------------------ */
const sections = [...document.querySelectorAll('[data-kf]')];
const secIdx = document.getElementById('secIdx');
const secName = document.getElementById('secName');

sections.forEach((sec, i) => {
  // индикатор текущей секции
  ScrollTrigger.create({
    trigger: sec, start: 'top 50%', end: 'bottom 50%',
    onToggle: s => { if (s.isActive) { secIdx.textContent = String(i).padStart(2, '0'); secName.textContent = sec.dataset.name; } },
  });
  if (i === 0) return; // hero анимируется в интро

  const words = sec.querySelectorAll('.wi');
  const fades = sec.querySelectorAll('[data-fade]');
  const tl = gsap.timeline({ paused: true });
  tl.from(words, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.05 })
    .from(fades, { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.2);

  const traces = sec.querySelectorAll('.traces path');
  if (traces.length) tl.to(traces, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.12 }, 0.3);
  const rows = sec.querySelectorAll('.specs .row');
  if (rows.length) {
    tl.fromTo(rows, { '--l': 0 }, { '--l': 1, duration: 0.9, ease: 'power3.inOut', stagger: 0.07 }, 0.25)
      .from(sec.querySelectorAll('.specs dt, .specs dd'), { yPercent: 110, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.035 }, 0.4);
  }
  const ruler = sec.querySelector('.ruler i');
  if (ruler) tl.to(ruler, { scaleX: 1, duration: 1.4, ease: 'power3.inOut' }, 0.5);
  const bat = sec.querySelector('#batFill');
  if (bat) tl.to(bat, { scaleX: 1, duration: 2.2, ease: 'power2.out' }, 0.4);
  const sw = sec.querySelectorAll('.sw');
  if (sw.length) tl.fromTo(sw, { clipPath: 'circle(0% at 22px 50%)' }, { clipPath: 'circle(150% at 22px 50%)', duration: 1, ease: 'power3.out', stagger: 0.1 }, 0.4);

  const cs = sec.querySelectorAll('[data-count]');
  ScrollTrigger.create({
    trigger: sec, start: 'top 62%', end: 'bottom top',
    onEnter: () => {
      tl.play();
      cs.forEach(runCount);
      sec.querySelectorAll('.h-glitch').forEach(h => { h.classList.remove('glitching'); void h.offsetWidth; h.classList.add('glitching'); });
    },
    onLeaveBack: () => { tl.reverse(); },
    onEnterBack: () => { if (tl.reversed() || tl.progress() < 1) tl.play(); },
  });
});

// карточка Telegram на ПК закреплена в углу экрана и показывается только на финале
ScrollTrigger.create({
  trigger: '.final', start: 'top 45%',
  onEnter: () => document.body.classList.add('at-final'),
  onLeaveBack: () => document.body.classList.remove('at-final'),
});

// бегущие ленты, привязанные к скроллу
document.querySelectorAll('.band').forEach(b => {
  const rev = b.classList.contains('rev');
  gsap.fromTo(b.querySelector('.band-track'), { xPercent: rev ? -40 : 0 }, {
    xPercent: rev ? 0 : -40, ease: 'none',
    scrollTrigger: { trigger: b, start: 'top bottom', end: 'bottom top', scrub: true },
  });
});

// прогресс-бар
gsap.to('#progBar', { scaleY: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

// кнопка «в начало»
document.getElementById('toTop').addEventListener('click', e => { e.preventDefault(); scrollToTop(); });
document.querySelector('.brand').addEventListener('click', e => { e.preventDefault(); scrollToTop(); });

/* ------------------------------------------------------------------ */
/* QR-код Telegram (@HUPENZ → https://t.me/HUPENZ)                     */
/* матрица 29×29, коррекция ошибок H; каждая строка — 29 бит в base36  */
/* ------------------------------------------------------------------ */
(() => {
  const box = document.getElementById('tgQr');
  if (!box) return;
  const ROWS = ['8tni4f', '4icp4x', '6geh5p', '6gdvfh', '6hf2al', '4iny2p', '8tz2pr', '1124g', '1ss4b4', '87phrp', '7k7ura', '50ebe9', '3kp7l7', '3syw6k', '6lmfqz',
    '7xq3mh', '62rgvf', 'l4leo', '4o0nzs', '1adnf3', '3bisj5', '174ez', '8ubkno', '4ir3mb', '6gqnlo', '6h2oly', '6hfmll', '4igoyi', '8tmrmu'];
  const n = 29, q = 2, S = n + 2 * q, c = (n - 1) / 2, LR = 3.4;
  const inFinder = (r, k) => (r < 7 && k < 7) || (r < 7 && k >= n - 7) || (r >= n - 7 && k < 7);
  let mods = '';
  ROWS.forEach((v, r) => {
    const bits = parseInt(v, 36).toString(2).padStart(n, '0');
    for (let k = 0; k < n; k++) {
      if (bits[k] !== '1' || inFinder(r, k) || Math.hypot(r - c, k - c) < LR + 0.6) continue;
      mods += `<rect x="${k + q + 0.03}" y="${r + q + 0.03}" width=".94" height=".94" rx=".3"/>`;
    }
  });
  const finder = (x, y) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="1.9" fill="none" stroke="currentColor"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx=".9"/>`;
  const m = c + q + 0.5;
  box.innerHTML = `<svg class="tg-qr" viewBox="0 0 ${S} ${S}" role="img" aria-label="QR-код: Telegram @HUPENZ" fill="currentColor">`
    + finder(q, q) + finder(q + n - 7, q) + finder(q, q + n - 7) + mods
    + `<circle class="qr-logo" cx="${m}" cy="${m}" r="${LR}"/>`
    + `<path class="qr-plane" transform="translate(${m - 2.1} ${m - 1.8}) scale(.175)" d="M1.1 10.1 21.4 2.3c.9-.3 1.7.2 1.4 1.6l-3.5 16.4c-.2 1.2-.9 1.5-1.9.9l-5.2-3.8-2.5 2.4c-.3.3-.5.5-1 .5l.4-5.3 9.6-8.7c.4-.4-.1-.6-.6-.2L6.2 13.6 1.1 12c-1.1-.3-1.1-1.1.2-1.6z"/></svg>`;
})();

/* ------------------------------------------------------------------ */
/* Смена покрытия (DOM-часть)                                          */
/* ------------------------------------------------------------------ */
const tintfx = document.querySelector('.tintfx');
const pointer = { x: innerWidth / 2, y: innerHeight / 2 };

function setFinish(i, fromPointer = false) {
  finishIdx = (i + FINISHES.length) % FINISHES.length;
  const f = FINISHES[finishIdx];
  document.documentElement.style.setProperty('--tint', f.glow);
  document.getElementById('finishName').textContent = f.name;
  const big = document.getElementById('finishBig');
  gsap.fromTo(big, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', onStart: () => { big.textContent = f.name; } });
  document.querySelectorAll('.sw').forEach(b => b.classList.toggle('on', +b.dataset.i === finishIdx));
  // «раскрытие» цвета кругом от курсора
  const fx = fromPointer ? pointer.x : innerWidth / 2, fy = fromPointer ? pointer.y : innerHeight / 2;
  tintfx.style.setProperty('--fx', fx + 'px'); tintfx.style.setProperty('--fy', fy + 'px');
  if (!REDUCE) gsap.fromTo(tintfx, { opacity: 0.32 }, { opacity: 0, duration: 1.4, ease: 'power2.out' });
  // на телефоне плашка под макбуком на секунду показывает новый цвет
  const tt = document.getElementById('tapText');
  if (tt) {
    tt.textContent = f.name; tt.parentElement.classList.add('flash');
    clearTimeout(tt._t);
    tt._t = setTimeout(() => { tt.textContent = tt.dataset.hint; tt.parentElement.classList.remove('flash'); }, 1500);
  }
  gl && gl.setFinish(f);
}
document.querySelectorAll('.sw').forEach(b => b.addEventListener('click', () => setFinish(+b.dataset.i)));
document.querySelector('.sw[data-i="0"]').classList.add('on');

/* ------------------------------------------------------------------ */
/* 3D                                                                  */
/* ------------------------------------------------------------------ */
function initGL() {
  const canvas = document.getElementById('gl');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.documentElement.classList.add('no-gl');
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, TOUCH ? 1.75 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(3, 5, 4); scene.add(key);
  const rim1 = new THREE.PointLight(0x8fd3ff, 40, 0, 2); rim1.position.set(-3.5, 1.5, -3); scene.add(rim1);
  const rim2 = new THREE.PointLight(0xbfd8ff, 22, 0, 2); rim2.position.set(3.5, -1, -2.5); scene.add(rim2);

  /* ---------- материалы ---------- */
  const metal = new THREE.MeshPhysicalMaterial({ color: FINISHES[0].hex, metalness: 1, roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.35 });
  const padMat = new THREE.MeshPhysicalMaterial({ color: FINISHES[0].hex, metalness: 1, roughness: 0.16, clearcoat: 0.6 });
  const metalMats = [metal, padMat];
  const wellMat = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, metalness: 0.3, roughness: 0.7 });
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x111214, metalness: 0.15, roughness: 0.5 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, metalness: 0.8, roughness: 0.4 });
  const portMat = new THREE.MeshStandardMaterial({ color: 0x030303, metalness: 0, roughness: 0.9 });
  const bezelMat = new THREE.MeshPhysicalMaterial({ color: 0x020203, metalness: 0, roughness: 0.08, clearcoat: 1 });

  /* ---------- текстура экрана ---------- */
  const sc = document.createElement('canvas'); sc.width = 1480; sc.height = 1000;
  const screenTex = new THREE.CanvasTexture(sc);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });

  function pill(x, X, Y, w, h, r) {
    x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r);
    x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
  }
  function drawScreen() {
    const x = sc.getContext('2d'), W = sc.width, H = sc.height;
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#03050a'); g.addColorStop(1, '#0a0f19');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    [[0.22, 0.72, 0.55, 'rgba(143,211,255,.55)'], [0.78, 0.32, 0.5, 'rgba(70,110,255,.42)'], [0.55, 0.85, 0.38, 'rgba(225,232,240,.28)']]
      .forEach(([px, py, r, col]) => {
        const rg = x.createRadialGradient(px * W, py * H, 0, px * W, py * H, r * W);
        rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
      });
    x.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      x.beginPath(); x.moveTo(-60, H * (0.6 + i * 0.01));
      x.bezierCurveTo(W * 0.3, H * (0.15 + i * 0.018), W * 0.62, H * (1.05 - i * 0.012), W + 60, H * (0.3 + i * 0.009));
      x.strokeStyle = `rgba(205,232,255,${0.03 + i * 0.006})`; x.stroke();
    }
    x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(0, 0, W, 46);
    x.fillStyle = '#000'; pill(x, W / 2 - 120, 6, 240, 40, 20); x.fill();
    x.textAlign = 'center';
    x.fillStyle = 'rgba(238,243,248,.94)';
    x.font = 'italic 300 170px "Cormorant Garamond", Georgia, serif';
    x.fillText('M5 Max', W / 2, H * 0.5);
    x.fillStyle = 'rgba(143,211,255,.9)';
    x.font = '400 26px "JetBrains Mono", monospace';
    x.fillText('P R O L E D   X D R   ·   T O U C H', W / 2, H * 0.6);
    x.fillStyle = 'rgba(255,255,255,.12)'; pill(x, W / 2 - 300, H - 96, 600, 74, 22); x.fill();
    const dock = ['#8fd3ff', '#e3e4e6', '#4d7dff', '#a9cfe6', '#6d7686', '#ffffff', '#3a6bd6', '#cfd6de'];
    dock.forEach((c, k) => { x.fillStyle = c; x.globalAlpha = 0.85; pill(x, W / 2 - 270 + k * 68, H - 84, 50, 50, 13); x.fill(); });
    x.globalAlpha = 1;
    screenTex.needsUpdate = true;
  }
  drawScreen();
  document.fonts && document.fonts.load('italic 300 170px "Cormorant Garamond"').then(drawScreen).catch(() => {});

  /* ---------- геометрия ноутбука ---------- */
  const W = 3.12, D = 2.2;
  function rr(w, h, r, y0) {
    const s = new THREE.Shape(), x = -w / 2, y = y0 === undefined ? -h / 2 : y0;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  const laptop = new THREE.Group();   // управляется скроллом
  const model = new THREE.Group();    // смещение центра модели
  laptop.add(model); scene.add(laptop);

  // корпус
  const baseGeo = new THREE.ExtrudeGeometry(rr(W, D, 0.14), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 5, curveSegments: 28 });
  baseGeo.rotateX(-Math.PI / 2); baseGeo.computeBoundingBox();
  baseGeo.translate(0, -baseGeo.boundingBox.min.y, 0); baseGeo.computeBoundingBox();
  const topY = baseGeo.boundingBox.max.y;
  const base = new THREE.Mesh(baseGeo, metal); model.add(base);

  // клавиатурная ниша
  const wellGeo = new THREE.ShapeGeometry(rr(W * 0.87, 0.97, 0.05), 12); wellGeo.rotateX(-Math.PI / 2);
  const well = new THREE.Mesh(wellGeo, wellMat); well.position.set(0, topY + 0.001, -0.47); model.add(well);

  // клавиши
  const ROWS = [
    { u: Array(14).fill(1), h: 0.075 },
    { u: Array(14).fill(1), h: 0.135 },
    { u: [1.5, ...Array(11).fill(1), 1.5], h: 0.135 },
    { u: [1.8, ...Array(10).fill(1), 2.2], h: 0.135 },
    { u: [2.3, ...Array(9).fill(1), 2.7], h: 0.135 },
    { u: [1, 1, 1, 1.3, 5.4, 1.3, 1, 1, 1], h: 0.135 },
  ];
  const keyCount = ROWS.reduce((a, r) => a + r.u.length, 0);
  const keys = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), keyMat, keyCount);
  const pitch = 0.19, gap = 0.028, m4 = new THREE.Matrix4();
  let k = 0, zc = -0.93;
  ROWS.forEach(row => {
    const z = zc + row.h / 2;
    let cx = -14 * pitch / 2;
    row.u.forEach(u => {
      const w = u * pitch;
      m4.compose(new THREE.Vector3(cx + w / 2, topY + 0.005, z), new THREE.Quaternion(), new THREE.Vector3(w - gap, 0.01, row.h));
      keys.setMatrixAt(k++, m4); cx += w;
    });
    zc += row.h + 0.022;
  });
  model.add(keys);

  // трекпад
  const padGeo = new THREE.ShapeGeometry(rr(1.36, 0.8, 0.05), 12); padGeo.rotateX(-Math.PI / 2);
  const pad = new THREE.Mesh(padGeo, padMat); pad.position.set(0, topY + 0.0012, 0.56); model.add(pad);

  // шарнир
  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, W * 0.78, 24), darkMetal);
  hinge.rotation.z = Math.PI / 2; hinge.position.set(0, topY + 0.004, -D / 2 + 0.012); model.add(hinge);

  // порты по бокам
  const portGeo = new THREE.BoxGeometry(1, 1, 1);
  const addPort = (side, z, len, h) => {
    const p = new THREE.Mesh(portGeo, portMat);
    p.scale.set(0.012, h, len); p.position.set(side * (W / 2 + 0.014), topY * 0.5, z); model.add(p);
  };
  addPort(-1, -0.78, 0.15, 0.028); addPort(-1, -0.52, 0.09, 0.026); addPort(-1, -0.36, 0.09, 0.026); addPort(-1, 0.62, 0.035, 0.035);
  addPort(1, -0.52, 0.2, 0.014); addPort(1, -0.2, 0.13, 0.034); addPort(1, 0.1, 0.09, 0.026);

  // крышка
  const lid = new THREE.Group(); lid.position.set(0, topY, -D / 2); model.add(lid);
  const lidGeo = new THREE.ExtrudeGeometry(rr(W, D, 0.14, 0), { depth: 0.042, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.016, bevelSegments: 5, curveSegments: 28 });
  lidGeo.rotateX(Math.PI / 2); lidGeo.computeBoundingBox();
  lidGeo.translate(0, 0.014 - lidGeo.boundingBox.min.y, 0);
  const lidShell = new THREE.Mesh(lidGeo, metal); lid.add(lidShell);
  const bezelGeo = new THREE.PlaneGeometry(W - 0.01, D - 0.01); bezelGeo.rotateX(Math.PI / 2);
  const bezel = new THREE.Mesh(bezelGeo, bezelMat); bezel.position.set(0, 0.0125, D / 2); lid.add(bezel);
  const dispGeo = new THREE.PlaneGeometry(W - 0.16, D - 0.2); dispGeo.rotateX(Math.PI / 2);
  const display = new THREE.Mesh(dispGeo, screenMat); display.position.set(0, 0.0118, D / 2 + 0.02); lid.add(display);

  model.position.set(0, -0.06, 0.05);
  const pickables = [base, lidShell, bezel, display, pad, keys];

  /* ---------- кольца-орбиты (из референса) ---------- */
  const rings = new THREE.Group(); scene.add(rings);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x8fd3ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const satMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const ringDefs = [{ r: 2.55, rx: 1.25, rz: 0.25, sp: 0.25 }, { r: 2.9, rx: 1.42, rz: -0.35, sp: -0.18 }];
  const ringObjs = ringDefs.map(d => {
    const g = new THREE.Group(); g.rotation.set(d.rx, 0, d.rz);
    const t = new THREE.Mesh(new THREE.TorusGeometry(d.r, 0.0055, 6, 260), ringMat); g.add(t);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 16), satMat); g.add(s);
    rings.add(g); return { g, s, d };
  });

  /* ---------- частицы для сборки (интро) ---------- */
  laptop.updateMatrixWorld(true);
  const N = TOUCH ? 4500 : 9000;
  const targets = new Float32Array(N * 3), starts = new Float32Array(N * 3), rnd = new Float32Array(N);
  const tmp = new THREE.Vector3();
  const srcs = [[base, 0.55], [lidShell, 0.45]];
  let off = 0;
  srcs.forEach(([mesh, share], si) => {
    const sampler = new MeshSurfaceSampler(mesh).build();
    const cnt = si === srcs.length - 1 ? N - off : Math.floor(N * share);
    for (let i = 0; i < cnt; i++) {
      sampler.sample(tmp); tmp.applyMatrix4(mesh.matrixWorld);
      const j = off + i;
      targets.set([tmp.x, tmp.y, tmp.z], j * 3);
      const dir = new THREE.Vector3().randomDirection().multiplyScalar(3.5 + Math.random() * 6);
      starts.set([dir.x, dir.y * 0.7, dir.z], j * 3);
      rnd[j] = Math.random();
    }
    off += cnt;
  });
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(targets, 3));
  pGeo.setAttribute('aStart', new THREE.BufferAttribute(starts, 3));
  pGeo.setAttribute('aR', new THREE.BufferAttribute(rnd, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uP: { value: 0 }, uT: { value: 0 }, uO: { value: 1 }, uSize: { value: 34 }, uPR: { value: renderer.getPixelRatio() },
      uC1: { value: new THREE.Color('#ffffff') }, uC2: { value: new THREE.Color('#8fd3ff') } },
    vertexShader: `
      uniform float uP, uT, uSize, uPR; attribute vec3 aStart; attribute float aR; varying float vA;
      void main(){
        float t = clamp(uP*1.6 - aR*0.6, 0., 1.);
        t = t < .5 ? 4.*t*t*t : 1. - pow(-2.*t + 2., 3.) / 2.;
        vec3 p = mix(aStart, position, t);
        float sw = 1. - t;
        p.x += sin(uT*1.3 + aR*20.) * .3 * sw;
        p.y += cos(uT*1.1 + aR*17.) * .3 * sw;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPR * (.5 + aR) / -mv.z;
        vA = .35 + .65 * t;
      }`,
    fragmentShader: `
      uniform float uO; uniform vec3 uC1, uC2; varying float vA;
      void main(){
        float d = length(gl_PointCoord - .5); if (d > .5) discard;
        float a = smoothstep(.5, 0., d);
        gl_FragColor = vec4(mix(uC2, uC1, a), a * vA * uO);
      }`,
  });
  const points = new THREE.Points(pGeo, pMat);
  points.frustumCulled = false; // стартовые позиции далеко за пределами bounding sphere
  laptop.add(points);

  // во время интро корпус прозрачный
  const fadeMats = [metal, padMat, wellMat, keyMat, darkMetal, portMat, bezelMat, screenMat];
  const setFade = v => fadeMats.forEach(m => {
    const tr = v < 1;
    if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
    m.opacity = v;
  });
  setFade(REDUCE ? 1 : 0);
  if (REDUCE) points.visible = false;

  /* ---------- ключевые кадры по секциям ---------- */
  // x,y — доли ширины/высоты экрана; lid 0..1 — раскрытие крышки; scr — яркость экрана
  const KF_D = {
    hero:    { x: 0,     y: -0.07, rx: 0.62, ry: -0.55, rz: 0,     lid: 0,    s: 0.88, rings: 1,    scr: 0 },
    open:    { x: 0.2,   y: -0.03, rx: 0.16, ry: -0.42, rz: 0,     lid: 1,    s: 1.05, rings: 0,    scr: 1 },
    display: { x: 0.2,   y: -0.02, rx: 0.06, ry: -0.16, rz: 0,     lid: 1,    s: 1.35, rings: 0,    scr: 1 },
    chip:    { x: -0.2,  y: -0.02, rx: 0.42, ry: 0.75,  rz: -0.05, lid: 0.62, s: 0.95, rings: 0,    scr: 0.6 },
    colors:  { x: 0,     y: 0.19,  rx: 0.22, ry: -0.62, rz: 0,     lid: 1,    s: 0.72, rings: 0.35, scr: 1 },
    thin:    { x: 0.13,  y: -0.02, rx: 0.05, ry: -1.5708, rz: 0,   lid: 0,    s: 1.4,  rings: 0,    scr: 0 },
    battery: { x: -0.19, y: -0.02, rx: 0.18, ry: 0.5,   rz: 0,     lid: 1,    s: 0.95, rings: 0,    scr: 1 },
    ports:   { x: 0.17,  y: -0.02, rx: 0.14, ry: 1.3,   rz: 0,     lid: 0.8,  s: 1.2,  rings: 0,    scr: 0.8 },
    final:   { x: 0,     y: -0.19, rx: 0.24, ry: 0,     rz: 0,     lid: 1,    s: 0.55, rings: 1,    scr: 1 },
  };
  const KF_M = {};
  Object.entries(KF_D).forEach(([n, v]) => {
    KF_M[n] = { ...v, x: 0, y: n === 'hero' ? -0.04 : n === 'final' ? -0.05 : 0.2, s: n === 'final' ? 0.85 : v.s * (n === 'display' || n === 'thin' ? 0.85 : 0.95) };
  });
  let mob = isMobile();
  const S = { ...(mob ? KF_M : KF_D).hero };
  let kfTriggers = [];
  // Финал: вписываем макбук в пустой блок .lap-slot между заголовком и ценами.
  // Константы измерены на открытой модели (rx .24): высота рамки ≈ 0.55·s, а точка
  // опоры (корпус) ниже центра рамки на ≈ 0.18·s (в долях высоты экрана при fit = 1).
  const slot = document.querySelector('.lap-slot');
  const fitNow = () => {
    const vwW = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z * (innerWidth / innerHeight);
    return mob ? Math.min(1, vwW / 4.4) : Math.min(1, vwW / 8.2);
  };
  function fitFinalToSlot(KF) {
    if (!slot) return;
    const r = slot.getBoundingClientRect();
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    const top = r.top + scrollY - maxScroll;                 // где блок окажется в конце прокрутки
    const hF = r.height / innerHeight, cF = (top + r.height / 2) / innerHeight;
    const fit = fitNow();
    const s = Math.max(0.3, Math.min(1.1, hF / 0.55 / fit));
    KF.final = { ...KF.final, x: 0, s, y: 0.5 - (cF + 0.18 * s * fit) };
  }

  function buildKF() {
    kfTriggers.forEach(t => { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); });
    kfTriggers = [];
    const KF = mob ? KF_M : KF_D;
    fitFinalToSlot(KF);
    sections.forEach((sec, i) => {
      if (i === 0) return;
      const a = KF[sections[i - 1].dataset.kf], b = KF[sec.dataset.kf];
      kfTriggers.push(gsap.fromTo(S, { ...a }, {
        ...b, ease: 'power1.inOut', immediateRender: false,
        scrollTrigger: { trigger: sec, start: 'top bottom', end: mob ? 'top 15%' : 'top 25%', scrub: 1.2 },
      }));
    });
    ScrollTrigger.refresh();
    // привести состояние к текущей позиции скролла
    kfTriggers.forEach(t => t.scrollTrigger && t.scrollTrigger.progress > 0 && t.progress(t.scrollTrigger.progress));
  }
  buildKF();

  /* ---------- наведение / касание ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let hovering = false, lastSwap = 0, needPick = false, introDone = REDUCE;
  const cursor = document.querySelector('.cursor');
  const hitLaptop = (cx, cy) => {
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObjects(pickables, false).length > 0;
  };
  addEventListener('pointermove', e => {
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (e.pointerType === 'mouse') {
      mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1;
      needPick = true; gsap.set(cursor, { x: e.clientX, y: e.clientY });
    }
  }, { passive: true });
  // при скролле модель уезжает из-под неподвижного курсора — сбрасываем подсветку
  addEventListener('scroll', () => { if (hovering) { hovering = false; document.body.classList.remove('hov'); } }, { passive: true });

  /* ---------- вращение пальцем (сенсорные экраны) ---------- */
  // горизонтальный свайп по макбуку крутит его; вертикальный — листает страницу (touch-action: pan-y)
  const R = { v: 0 };                 // доп. поворот от пользователя
  const drag = { on: false, x0: 0, r0: 0, lastX: 0, last: 0, moved: 0 };
  let spinVel = 0, lastDragEnd = -1e9, suppressClick = -1e9;
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !introDone || !hitLaptop(e.clientX, e.clientY)) return;
    gsap.killTweensOf(R);
    Object.assign(drag, { on: true, x0: e.clientX, lastX: e.clientX, r0: R.v, last: performance.now(), moved: 0 });
    spinVel = 0;
  }, { passive: true });
  addEventListener('pointermove', e => {
    if (!drag.on || e.pointerType === 'mouse') return;
    const now = performance.now(), k = Math.PI * 1.6 / innerWidth;
    drag.moved = Math.max(drag.moved, Math.abs(e.clientX - drag.x0));
    R.v = drag.r0 + (e.clientX - drag.x0) * k;
    spinVel = (e.clientX - drag.lastX) * k * 16 / Math.max(8, now - drag.last); // рад/кадр
    drag.lastX = e.clientX; drag.last = now;
  }, { passive: true });
  const endDrag = () => {
    if (!drag.on) return;
    drag.on = false; lastDragEnd = performance.now();
    if (drag.moved > 10) suppressClick = lastDragEnd;
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  addEventListener('click', e => {
    if (!introDone || e.target.closest('a,button')) return;
    if (performance.now() - suppressClick < 450) return; // это был свайп, а не тап
    pointer.x = e.clientX; pointer.y = e.clientY;
    if (hitLaptop(e.clientX, e.clientY)) { lastSwap = performance.now(); setFinish(finishIdx + 1, true); }
  });

  /* ---------- API для DOM ---------- */
  function applyFinish(f) {
    const c = new THREE.Color(f.hex);
    metalMats.forEach(m => {
      gsap.to(m.color, { r: c.r, g: c.g, b: c.b, duration: 0.9, ease: 'power2.out' });
      gsap.to(m, { metalness: f.metal, roughness: m === padMat ? f.rough * 0.55 : f.rough, duration: 0.9 });
    });
    const gcol = new THREE.Color(f.glow);
    gsap.to(rim1.color, { r: gcol.r, g: gcol.g, b: gcol.b, duration: 0.9 });
  }
  function intro() {
    if (REDUCE) return;
    const o = { f: 0 };
    gsap.timeline()
      .to(pMat.uniforms.uP, { value: 1, duration: 2.6, ease: 'power2.inOut' })
      .to(o, { f: 1, duration: 0.9, ease: 'power2.out', onUpdate: () => setFade(o.f) }, '-=0.6')
      .to(pMat.uniforms.uO, { value: 0, duration: 0.9 }, '<')
      .add(() => {
        points.visible = false; setFade(1); introDone = true;
        // на телефоне один демонстрационный оборот — видно, что макбук можно крутить
        if (TOUCH) {
          lastDragEnd = performance.now() + 3200;
          gsap.fromTo(R, { v: 0 }, { v: Math.PI * 2, duration: 2.4, delay: 0.4, ease: 'power3.inOut', onComplete: () => { R.v = 0; } });
        }
      });
  }

  /* ---------- ресайз ---------- */
  let rzT, lastW = innerWidth, lastH = innerHeight;
  addEventListener('resize', () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    pMat.uniforms.uPR.value = renderer.getPixelRatio();
    clearTimeout(rzT);
    // пересобираем ключевые кадры: меняется и раскладка, и место под макбук в финале.
    // На телефоне адресная строка дёргает высоту на ~60–100 px — это не повод пересобирать.
    rzT = setTimeout(() => {
      if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 120) return;
      lastW = innerWidth; lastH = innerHeight; mob = isMobile(); buildKF();
    }, 250);
  });

  /* ---------- телефон: подсказка под макбуком + текст растворяется, не перекрывая его ---------- */
  const box = new THREE.Box3(), cv = new THREE.Vector3();
  const tapHint = document.querySelector('.tap-hint');
  const maskEls = [...document.querySelectorAll('.sec:not(.hero):not(.final) .content')];
  let maskOn = false;
  function updateMobileLayout() {
    if (!mob) {
      if (maskOn) { maskEls.forEach(el => el.style.removeProperty('--m')); tapHint.style.opacity = 0; maskOn = false; }
      return;
    }
    maskOn = true;
    box.setFromObject(model);
    let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < 8; i++) {
      cv.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
      const x = (cv.x + 1) / 2 * innerWidth, y = (1 - cv.y) / 2 * innerHeight;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y > maxY) maxY = y;
    }
    // нижний край макбука на экране (не ниже середины, чтобы текст не пропадал целиком)
    const bottom = Math.min(maxY, innerHeight * 0.5);
    const cx = Math.min(innerWidth - 110, Math.max(110, (minX + maxX) / 2));
    tapHint.style.transform = `translate(${cx}px, ${maxY + 4}px) translateX(-50%)`;
    tapHint.style.opacity = introDone && maxY > 40 && maxY < innerHeight * 0.78 ? 1 : 0;
    const edge = bottom + 44; // текст начинает проявляться ниже плашки
    maskEls.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      el.style.setProperty('--m', (edge - r.top) + 'px');
    });
  }

  /* ---------- рендер-цикл ---------- */
  const clock = new THREE.Clock();
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    const vh = 2 * tanHalf * camera.position.z, vw = vh * camera.aspect;
    // на узких/квадратных экранах уменьшаем модель, чтобы не наезжала на текст
    const fit = mob ? Math.min(1, vw / 4.4) : Math.min(1, vw / 8.2);
    mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;

    // инерция после свайпа, затем плавный возврат в позу секции
    if (!drag.on && !gsap.isTweening(R)) {
      if (Math.abs(spinVel) > 0.0008) { R.v += spinVel; spinVel *= 0.94; }
      else if (performance.now() - lastDragEnd > 3500 && R.v !== 0) {
        R.v = Math.atan2(Math.sin(R.v), Math.cos(R.v));
        R.v += -R.v * 0.04;
        if (Math.abs(R.v) < 0.001) R.v = 0;
      }
    }

    laptop.position.set(S.x * vw, S.y * vh + Math.sin(t * 0.9) * 0.04, 0);
    laptop.rotation.set(S.rx + mouse.y * 0.06, S.ry + R.v + mouse.x * 0.14 + Math.sin(t * 0.35) * 0.06, S.rz);
    laptop.scale.setScalar(S.s * fit);
    lid.rotation.x = -S.lid * 1.85;
    screenMat.color.setScalar(0.12 + 0.88 * S.scr);

    rings.position.copy(laptop.position);
    rings.scale.setScalar(S.s * fit);
    ringMat.opacity = 0.55 * S.rings; satMat.opacity = S.rings;
    rings.visible = S.rings > 0.01;
    ringObjs.forEach(({ g, s, d }, i) => {
      const a = t * d.sp + i * 2;
      s.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0);
      g.rotation.y = Math.sin(t * 0.2 + i) * 0.15;
    });
    pMat.uniforms.uT.value = t;

    if (needPick && introDone) {
      needPick = false;
      const hit = hitLaptop(pointer.x, pointer.y);
      const now = performance.now();
      if (hit && !hovering && now - lastSwap > 700) { lastSwap = now; setFinish(finishIdx + 1, true); }
      hovering = hit;
      document.body.classList.toggle('hov', hit);
    }
    renderer.render(scene, camera);
    updateMobileLayout();
  });

  return { intro, setFinish: applyFinish, rebuild: buildKF };
}

try { gl = initGL(); } catch (e) { console.error(e); document.documentElement.classList.add('no-gl'); gl = null; }

/* старт после загрузки шрифтов (не дольше 2.5 с) */
Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 2500))])
  .then(() => { gl ? gl.rebuild() : ScrollTrigger.refresh(); startIntro(); });
