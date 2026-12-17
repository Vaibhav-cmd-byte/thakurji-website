import * as THREE from './three.module.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { SHOP, PRODUCTS, BAINA } from './content.js';
import { saveOrder } from './live.js';

const IMG = 'img/';
const UA = navigator.userAgent;
const IOS = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS reports as Mac
const TOUCH = matchMedia('(pointer: coarse)').matches || IOS || /Android/i.test(UA);
const MOBILE = TOUCH || matchMedia('(max-width: 820px)').matches;
// budget phones/tablets: few cores or little RAM → lighter rendering from the start
const LOW = (navigator.deviceMemory || 4) <= 3 || (navigator.hardwareConcurrency || 4) <= 4;
const DPR_MAX = LOW ? 1.25 : MOBILE ? 1.6 : 2;
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const rupee = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

/* ═════════════ renderer ═════════════ */
const canvas = $('#scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !(MOBILE && devicePixelRatio >= 2.5), powerPreference: 'high-performance', stencil: false });
} catch (e) { $('#nogl').style.display = 'flex'; $('#loader').classList.add('done'); throw e; }
let dpr = Math.min(devicePixelRatio, DPR_MAX); renderer.setPixelRatio(dpr);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = !LOW;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
scene.fog = new THREE.Fog(0xf2d9bb, 30, 80);

const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 200);

const manager = new THREE.LoadingManager();
const texLoader = new THREE.TextureLoader(manager);
manager.onProgress = (_u, l, t) => { $('#lbar').style.width = Math.round((l / t) * 100) + '%'; };

/* ═════════════ texture helpers ═════════════ */
const maxAniso = renderer.capabilities.getMaxAnisotropy();
function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, maxAniso);
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function rnd(seed) { let s = Math.abs(Math.floor(seed)) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function noise(g, w, h, amt, seed = 7, dot = 1) {
  const r = rnd(seed); const img = g.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4 * dot) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
const plasterTex = (hex, seed) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = hex; g.fillRect(0, 0, w, h); noise(g, w, h, 26, seed);
  const r = rnd(seed + 3); g.globalAlpha = 0.06;
  for (let i = 0; i < 40; i++) { g.fillStyle = r() > 0.5 ? '#000' : '#fff'; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 30, 0, 7); g.fill(); }
}, { repeat: [2, 2] });
const grainTex = (amt = 90, seed = 5) => canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noise(g, w, h, amt, seed); }, { srgb: false, repeat: [3, 3] });
const woodTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#7b4a26'; g.fillRect(0, 0, w, h); const r = rnd(11);
  for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${40 + r() * 40},${20 + r() * 20},10,${0.08 + r() * 0.14})`; g.fillRect(0, y + Math.sin(y * 0.05) * 2, w, 1 + r() * 2); }
  noise(g, w, h, 14, 12);
}, { repeat: [1, 1] });
const floorTex = canvasTex(512, 512, (g, w, h) => {
  const s = w / 4;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = 228 + ((x + y) % 2) * 6; g.fillStyle = `rgb(${v},${v - 10},${v - 30})`; g.fillRect(x * s, y * s, s, s);
  }
  noise(g, w, h, 12, 21);
  g.strokeStyle = 'rgba(120,95,60,.55)'; g.lineWidth = 3;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
}, { repeat: [4, 4] });
const dadoTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#f4f1e8'; g.fillRect(0, 0, w, h); noise(g, w, h, 6, 31);
  g.strokeStyle = 'rgba(150,140,120,.5)'; g.lineWidth = 2; const s = 64;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
  g.fillStyle = '#243F2C'; g.fillRect(0, 0, w, 10); g.fillStyle = '#BE9A4E'; g.fillRect(0, 10, w, 4);
}, { repeat: [10, 1] });
const roadTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4b4a48'; g.fillRect(0, 0, w, h); noise(g, w, h, 40, 41); }, { repeat: [16, 6] });
const pathTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b9ad98'; g.fillRect(0, 0, w, h); noise(g, w, h, 22, 51);
  g.strokeStyle = 'rgba(80,70,55,.45)'; g.lineWidth = 2;
  for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
}, { repeat: [40, 1.2] });
const honeyTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#e2ad5c'; g.fillRect(0, 0, w, h); const r = rnd(61);
  for (let i = 0; i < 520; i++) { g.fillStyle = `rgba(120,60,10,${0.2 + r() * 0.35})`; g.beginPath(); g.ellipse(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4, r() * 3, 0, 7); g.fill(); }
});

/* ═════════════ materials ═════════════ */
const M = {
  plaster: new THREE.MeshStandardMaterial({ map: plasterTex('#efe2c6', 1), roughness: 0.95 }),
  plasterIn: new THREE.MeshStandardMaterial({ map: plasterTex('#eedfc2', 2), roughness: 0.95 }),
  pink: new THREE.MeshStandardMaterial({ map: plasterTex('#e3b3a4', 3), roughness: 0.95 }),
  blue: new THREE.MeshStandardMaterial({ map: plasterTex('#a9c3d2', 4), roughness: 0.95 }),
  green: new THREE.MeshStandardMaterial({ color: 0x243f2c, roughness: 0.6 }),
  greenPaint: new THREE.MeshStandardMaterial({ color: 0x2e5a3c, roughness: 0.55, metalness: 0.15 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xc9a457, roughness: 0.28, metalness: 0.9 }),
  maroon: new THREE.MeshStandardMaterial({ color: 0x5a1327, roughness: 0.55 }),
  wood: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.22, metalness: 1 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x2a2725, roughness: 0.45, metalness: 0.85 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xeaf6f2, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false }),
  darkGlass: new THREE.MeshStandardMaterial({ color: 0x1d2a2c, roughness: 0.1, metalness: 0.6 }),
  floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.32 }),
  dado: new THREE.MeshStandardMaterial({ map: dadoTex, roughness: 0.25 }),
  road: new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.92 }),
  path: new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.85 }),
  grey: new THREE.MeshStandardMaterial({ color: 0x8b8d8f, roughness: 0.5, metalness: 0.5 }),
  black: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.6 }),
  white: new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.5 }),
  tube: new THREE.MeshBasicMaterial({ color: 0xfff6e2 }),
  red: new THREE.MeshStandardMaterial({ color: 0xb3241c, roughness: 0.35, metalness: 0.3 }),
};

/* ═════════════ geometry helpers ═════════════ */
function box(w, h, d, mat, x, y, z, parent = scene, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m;
}
function plane(w, h, mat, x, y, z, ry = 0, parent = scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; parent.add(m); return m;
}
function cyl(rt, rb, h, mat, x, y, z, seg = 16, parent = scene) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
const basicTex = (t) => new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });

/* ═════════════ signs (drawn as images, fonts loaded first) ═════════════ */
function signTex(w, h, bg, lines, { border = '#BE9A4E', logo } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = h * 0.04; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
    if (logo) { const s = h * 0.72; g.save(); g.beginPath(); g.arc(h * 0.6, h / 2, s / 2, 0, 7); g.clip(); g.drawImage(logo, h * 0.6 - s / 2, h / 2 - s / 2, s, s); g.restore();
      g.strokeStyle = border; g.lineWidth = h * 0.025; g.beginPath(); g.arc(h * 0.6, h / 2, s / 2, 0, 7); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const cx = logo ? (w + h * 1.1) / 2 : w / 2;
    for (const L of lines) { g.fillStyle = L.c; g.font = L.f; if (L.ls) g.letterSpacing = L.ls; g.fillText(L.t, L.x ?? cx, L.y * h); g.letterSpacing = '0px'; }
  });
}

/* ═════════════ the world ═════════════ */
const animated = []; // functions(t, dt, p)
const W = {};

function sky() {
  scene.background = canvasTex(16, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#7fb0d9'); gr.addColorStop(0.55, '#cfe0e6'); gr.addColorStop(0.8, '#f7dcb4'); gr.addColorStop(1, '#f3c99a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

function lights() {
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x7d6c58, 0.85));
  const sun = new THREE.DirectionalLight(0xffd9a8, 2.6);
  sun.position.set(-9, 13, 12); sun.target.position.set(0, 0, -2);
  sun.castShadow = !LOW; sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -10, near: 1, far: 50 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  // interior warm lights (no shadows: cheap)
  for (const [x, z] of [[-2, -2.2], [1.6, -2.4], [-1.5, -6], [2, -6.2]]) {
    const l = new THREE.PointLight(0xffe4b8, 7, 7.5, 1.6); l.position.set(x, 3.0, z); scene.add(l);
  }
  const fire = new THREE.PointLight(0xff8a2a, 2.2, 2.6, 2); fire.position.set(3.0, 0.75, -6.3); scene.add(fire);
  animated.push((t) => { fire.intensity = 2 + Math.sin(t * 13) * 0.35 + Math.sin(t * 7.3) * 0.25; });
}

function street() {
  const road = plane(90, 34, M.road, 0, -0.15, 19); road.rotation.x = -Math.PI / 2;
  box(90, 0.15, 2.6, M.path, 0, -0.075, 1.3, scene, false);
  box(90, 0.16, 0.2, M.grey, 0, -0.07, 2.6, scene, false);
  // road markings
  for (let i = -9; i <= 9; i++) { const m = plane(2.2, 0.14, M.white, i * 4.5, -0.145, 13); m.rotation.x = -Math.PI / 2; }
}

function facade(logoImg) {
  const g = new THREE.Group(); scene.add(g);
  const z = -0.15; // wall centre (thickness .3)
  box(2.4, 3.0, 0.3, M.plaster, -2.8, 1.5, z, g);
  box(2.4, 3.0, 0.3, M.plaster, 2.8, 1.5, z, g);
  box(8, 4.4, 0.3, M.plaster, 0, 5.2, z, g);
  box(8.3, 0.18, 0.5, M.plaster, 0, 7.45, 0, g); // parapet
  box(8.4, 0.12, 0.7, M.plaster, 0, 4.25, 0.25, g); // chajja
  // pillars edging
  box(0.25, 3.0, 0.12, M.gold, -1.72, 1.5, 0.06, g); box(0.25, 3.0, 0.12, M.gold, 1.72, 1.5, 0.06, g);
  // signboard
  const sign = signTex(1600, 240, '#243F2C', [
    { t: SHOP.hindi, f: '700 104px "Tiro Devanagari Hindi", serif', c: '#E4CA84', y: 0.42 },
    { t: 'T H A K U R   J I   S W E E T S   ·   B I R H A N A   R O A D', f: '700 30px Manrope, sans-serif', c: '#F6ECD9', y: 0.8 },
  ], { logo: logoImg });
  box(6.6, 0.98, 0.14, M.gold, 0, 3.6, 0.1, g);
  plane(6.4, 0.9, basicTex(sign), 0, 3.6, 0.18, 0, g);
  // shutter housing
  const roll = cyl(0.16, 0.16, 3.5, M.grey, 0, 3.07, -0.05, 18, g); roll.rotation.z = Math.PI / 2;
  // upper windows with green shutters
  for (const x of [-2.6, 0, 2.6]) {
    box(1.3, 1.5, 0.05, M.darkGlass, x, 5.3, 0.02, g);
    box(1.5, 0.1, 0.25, M.plaster, x, 4.5, 0.1, g);
    box(1.5, 0.12, 0.2, M.plaster, x, 6.12, 0.08, g);
    for (const s of [-1, 1]) { const sh = box(0.62, 1.5, 0.05, M.greenPaint, x + s * 0.98, 5.3, 0.25, g); sh.rotation.y = s * 0.5; }
    for (let i = -2; i <= 2; i++) box(0.03, 1.4, 0.03, M.iron, x + i * 0.25, 5.3, 0.08, g, false);
  }
  const ac = box(0.9, 0.6, 0.6, M.white, 3.2, 6.6, 0.35, g); ac.material = M.white;
  // toran (marigold string) under the sign
  toran(-1.6, 1.6, 2.92, 0.12, g);
  // sandwich board
  const menu = signTex(256, 360, '#1d1d1b', [
    { t: 'आज का', f: '40px "Tiro Devanagari Hindi"', c: '#E4CA84', y: 0.14 },
    { t: 'SPECIAL', f: '700 34px Manrope', c: '#F6ECD9', y: 0.27 },
    { t: 'Imarti', f: 'italic 600 58px "Cormorant Garamond"', c: '#fff', y: 0.48 },
    { t: '+ Rabri', f: 'italic 600 58px "Cormorant Garamond"', c: '#fff', y: 0.63 },
    { t: 'Pure desi ghee', f: '600 22px Manrope', c: '#E4CA84', y: 0.85 },
  ], { border: '#BE9A4E' });
  const board = new THREE.Group(); board.position.set(2.4, 0, 1.3); board.rotation.y = -0.35; g.add(board);
  const bm = [M.wood, M.wood, M.wood, M.wood, basicTex(menu), M.wood];
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.03), bm); b1.position.set(0, 0.45, 0.12); b1.rotation.x = -0.18; b1.castShadow = true; board.add(b1);
  const b2 = b1.clone(); b2.position.z = -0.12; b2.rotation.x = 0.18; b2.rotation.y = Math.PI; board.add(b2);
  // potted plant
  cyl(0.18, 0.13, 0.35, M.maroon, -2.3, 0.18, 0.55, 16, g);
  const leaf = new THREE.MeshStandardMaterial({ color: 0x3f7a35, roughness: 0.8 });
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), leaf); l.position.set(-2.3 + Math.sin(i) * 0.12, 0.45 + (i % 3) * 0.1, 0.55 + Math.cos(i) * 0.1); l.castShadow = true; g.add(l); }
}

function toran(x0, x1, y, sag, parent, z = 0.05) {
  const marigold = new THREE.MeshStandardMaterial({ color: 0xf29a16, roughness: 0.9, bumpMap: grainTex(140, 71), bumpScale: 2 });
  const marigold2 = new THREE.MeshStandardMaterial({ color: 0xf7c21c, roughness: 0.9, bumpMap: grainTex(140, 72), bumpScale: 2 });
  const leafM = new THREE.MeshStandardMaterial({ color: 0x2f6b2a, roughness: 0.7, side: THREE.DoubleSide });
  const n = Math.round((x1 - x0) / 0.075);
  const geo = new THREE.IcosahedronGeometry(0.04, 1);
  const g = new THREE.Group(); parent.add(g);
  const inst = [new THREE.InstancedMesh(geo, marigold, n), new THREE.InstancedMesh(geo, marigold2, n)];
  const mat = new THREE.Matrix4(); const cnt = [0, 0];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1); const x = x0 + (x1 - x0) * t; const yy = y - Math.sin(t * Math.PI) * sag;
    const k = i % 2; mat.makeTranslation(x, yy, z); inst[k].setMatrixAt(cnt[k]++, mat);
  }
  inst.forEach((m, k) => { m.count = cnt[k]; m.castShadow = true; g.add(m); });
  // hanging strands
  const lg = new THREE.ConeGeometry(0.035, 0.16, 4);
  for (let i = 1; i < 8; i++) {
    const t = i / 8; const x = x0 + (x1 - x0) * t; const yy = y - Math.sin(t * Math.PI) * sag;
    const strand = new THREE.Group(); strand.position.set(x, yy, z); g.add(strand);
    for (let j = 1; j <= 4; j++) { const f = new THREE.Mesh(geo, j % 2 ? marigold : marigold2); f.position.y = -j * 0.075; strand.add(f); }
    const lf = new THREE.Mesh(lg, leafM); lf.position.y = -0.38; lf.rotation.x = Math.PI; strand.add(lf);
    const ph = i * 1.3; animated.push((tt) => { if (!REDUCE) strand.rotation.z = Math.sin(tt * 1.4 + ph) * 0.06; });
  }
}

function neighbours() {
  // left: general store (pink), shutter half down
  const L = new THREE.Group(); scene.add(L);
  box(8, 6.2, 1, M.pink, -8.05, 3.1, -0.5, L);
  box(5.6, 2.6, 0.05, M.darkGlass, -8, 1.3, 0.01, L);
  for (let i = 0; i < 12; i++) box(5.6, 0.08, 0.04, M.grey, -8, 1.6 + i * 0.085, 0.05, L, false);
  const s1 = signTex(1200, 200, '#e9c43b', [
    { t: 'गुप्ता जनरल स्टोर', f: '700 92px "Tiro Devanagari Hindi"', c: '#8a1f15', y: 0.45 },
    { t: 'GUPTA GENERAL STORE', f: '800 28px Manrope', c: '#5a1a10', y: 0.83 },
  ], { border: '#8a1f15' });
  plane(5.8, 0.95, basicTex(s1), -8, 3.25, 0.06, 0, L);
  for (const x of [-10.2, -8, -5.8]) { box(1.1, 1.3, 0.05, M.darkGlass, x, 4.9, 0.01, L); box(1.3, 0.08, 0.2, M.pink, x, 4.2, 0.1, L); }
  // right: cloth store (blue), taller
  const R = new THREE.Group(); scene.add(R);
  box(8, 7.6, 1, M.blue, 8.05, 3.8, -0.5, R);
  box(5.4, 2.7, 0.05, M.grey, 8, 1.35, 0.02, R);
  for (let i = 0; i < 30; i++) box(5.4, 0.04, 0.03, M.iron, 8, 0.05 + i * 0.09, 0.06, R, false);
  const s2 = signTex(1200, 200, '#f6f2ea', [
    { t: 'राज वस्त्र भंडार', f: '700 92px "Tiro Devanagari Hindi"', c: '#b3241c', y: 0.45 },
    { t: 'RAJ VASTRA BHANDAR · SAREES', f: '800 28px Manrope', c: '#1c3b6e', y: 0.83 },
  ], { border: '#b3241c' });
  plane(5.8, 0.95, basicTex(s2), 8, 3.3, 0.06, 0, R);
  for (const x of [6, 8, 10]) for (const y of [5, 6.6]) { box(1.0, 1.1, 0.05, M.darkGlass, x, y, 0.01, R); for (let i = -1; i <= 1; i++) box(0.03, 1.0, 0.03, M.iron, x + i * 0.3, y, 0.06, R, false); }
  // poles and sagging wires
  const poleM = new THREE.MeshStandardMaterial({ color: 0x6d6a65, roughness: 0.8 });
  const p1 = cyl(0.09, 0.12, 8.5, poleM, -5.2, 4.25, 2.3); const p2 = cyl(0.09, 0.12, 8.5, poleM, 6.2, 4.25, 2.3);
  box(1.4, 0.08, 0.08, poleM, -5.2, 8, 2.3); box(1.4, 0.08, 0.08, poleM, 6.2, 8, 2.3);
  const wireM = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
  const wire = (a, b, sag) => {
    const mid = a.clone().lerp(b, 0.5); mid.y -= sag;
    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.012, 4), wireM));
  };
  for (const dx of [-0.6, 0, 0.6]) wire(new THREE.Vector3(-5.2 + dx, 8, 2.3), new THREE.Vector3(6.2 + dx, 8, 2.3), 0.9 + dx * 0.2);
  wire(new THREE.Vector3(-5.2, 7.6, 2.3), new THREE.Vector3(-1, 6.9, 0.05), 0.4);
  wire(new THREE.Vector3(6.2, 7.6, 2.3), new THREE.Vector3(3.3, 6.5, 0.3), 0.3);
  wire(new THREE.Vector3(-5.2, 7.2, 2.3), new THREE.Vector3(-30, 7.2, 2.3), 1.2);
  wire(new THREE.Vector3(6.2, 7.2, 2.3), new THREE.Vector3(30, 7.2, 2.3), 1.2);
  // far buildings to close the street
  const far = [[-20, 7, '#d9c7a0'], [-28, 9, '#c9a9a0'], [20, 8, '#b9c9b0'], [28, 6.5, '#e0c290']];
  for (const [x, h, c] of far) box(8, h, 1, new THREE.MeshStandardMaterial({ map: plasterTex(c, x | 0), roughness: 0.95 }), x, h / 2, -0.5, scene);
  // bicycle-ish: parked scooter silhouette replaced by a simple cart
  const cart = new THREE.Group(); cart.position.set(-5.8, 0, 1.2); scene.add(cart);
  box(1.4, 0.08, 0.7, M.wood, 0, 0.7, 0, cart);
  for (const s of [-0.5, 0.5]) { const w = cyl(0.3, 0.3, 0.05, M.iron, s, 0.3, 0.38, 20, cart); w.rotation.x = Math.PI / 2; const w2 = w.clone(); w2.position.z = -0.38; cart.add(w2); }
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: [0xf2b51d, 0x7ab32e, 0xd8402a][i % 3], roughness: 0.6 })); f.position.set(-0.45 + (i % 3) * 0.4, 0.84, -0.15 + Math.floor(i / 3) * 0.3); f.castShadow = true; cart.add(f); }
}

function shutter(logoImg) {
  const g = new THREE.Group(); g.position.set(0, 0, -0.14); scene.add(g);
  const slatGeo = new THREE.BoxGeometry(3.3, 0.09, 0.035);
  const n = 34; const im = new THREE.InstancedMesh(slatGeo, M.greenPaint, n); const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m4.makeTranslation(0, 0.045 + i * 0.088, (i % 2) * 0.012); im.setMatrixAt(i, m4); }
  im.castShadow = true; im.receiveShadow = true; g.add(im);
  const art = signTex(700, 640, 'rgba(0,0,0,0)', [
    { t: SHOP.hindi, f: '700 92px "Tiro Devanagari Hindi"', c: '#E4CA84', y: 0.74 },
    { t: 'OPEN 8:30 AM – 10:30 PM', f: '800 30px Manrope', c: '#F6ECD9', y: 0.9 },
  ], { border: null });
  const artCtx = art.image.getContext('2d');
  if (logoImg) { artCtx.save(); artCtx.beginPath(); artCtx.arc(350, 230, 170, 0, 7); artCtx.clip(); artCtx.drawImage(logoImg, 180, 60, 340, 340); artCtx.restore();
    artCtx.strokeStyle = '#BE9A4E'; artCtx.lineWidth = 12; artCtx.beginPath(); artCtx.arc(350, 230, 170, 0, 7); artCtx.stroke(); art.needsUpdate = true; }
  const p = plane(2.0, 1.83, new THREE.MeshStandardMaterial({ map: art, transparent: true, roughness: 0.6 }), 0, 1.55, 0.04, 0, g);
  g.add(box(3.3, 0.1, 0.06, M.iron, 0, 0.05, 0.02, g, true));
  W.shutter = g;
}

function interior() {
  const g = new THREE.Group(); scene.add(g);
  const fl = plane(8, 7.8, M.floor, 0, 0.003, -4.1, 0, g); fl.rotation.x = -Math.PI / 2;
  box(0.3, 3.4, 7.8, M.plasterIn, -4.15, 1.7, -4.1, g); box(0.3, 3.4, 7.8, M.plasterIn, 4.15, 1.7, -4.1, g);
  box(8.6, 3.4, 0.3, M.plasterIn, 0, 1.7, -8.15, g);
  const ceil = box(8.6, 0.2, 8.1, M.plasterIn, 0, 3.5, -4.1, g); ceil.castShadow = true;
  // dado tiles
  plane(7.8, 1.1, M.dado, -3.99, 0.55, -4.1, Math.PI / 2, g);
  plane(7.8, 1.1, M.dado, 3.99, 0.55, -4.1, -Math.PI / 2, g);
  plane(8, 1.1, M.dado, 0, 0.55, -7.99, 0, g);
  // tube lights
  for (const [x, z, ry] of [[-3.98, -2.5, Math.PI / 2], [-3.98, -6, Math.PI / 2], [3.98, -3, -Math.PI / 2], [0, -7.98, 0]]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.05), M.tube); t.position.set(x, 2.9, z); t.rotation.y = ry; g.add(t);
  }
  // fans
  for (const [x, z] of [[-1.5, -2.4], [1.6, -5.4]]) {
    const f = new THREE.Group(); f.position.set(x, 3.4, z); g.add(f);
    cyl(0.015, 0.015, 0.35, M.white, 0, -0.17, 0, 6, f);
    const hub = cyl(0.12, 0.1, 0.1, M.white, 0, -0.38, 0, 16, f);
    const blades = new THREE.Group(); blades.position.y = -0.38; f.add(blades);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.012, 0.12), M.white); b.position.x = 0.38; const piv = new THREE.Group(); piv.rotation.y = i * Math.PI * 2 / 3; piv.add(b); blades.add(piv); b.castShadow = true; }
    animated.push((t, dt) => { if (!REDUCE) blades.rotation.y += dt * 4.2; });
  }
  // inside toran on the back of the doorway
  toran(-1.6, 1.6, 2.92, 0.14, g, -0.36);
  // calendar + clock + mandir shelf
  const cal = signTex(300, 420, '#fffaf0', [
    { t: 'दिसंबर 2026', f: '700 40px "Tiro Devanagari Hindi"', c: '#b3241c', y: 0.42 },
    { t: 'THAKUR JI SWEETS', f: '800 20px Manrope', c: '#243F2C', y: 0.94 },
  ], { border: '#b3241c' });
  const cctx = cal.image.getContext('2d'); cctx.fillStyle = '#f2a516'; cctx.fillRect(40, 40, 220, 110); cctx.fillStyle = '#fff'; cctx.font = '700 64px "Cormorant Garamond"'; cctx.textAlign = 'center'; cctx.fillText('ॐ', 150, 118);
  cctx.fillStyle = '#333'; cctx.font = '600 18px Manrope'; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const d = r * 7 + c - 1; if (d > 0 && d <= 31) cctx.fillText(d, 50 + c * 33, 225 + r * 30); }
  cal.needsUpdate = true;
  plane(0.45, 0.63, basicTex(cal), 3.98, 2.1, -1.6, -Math.PI / 2, g);
  const clockT = canvasTex(256, 256, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.lineWidth = 14; c.strokeStyle = '#5A1327'; c.stroke(); c.fillStyle = '#222';
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.fillRect(128 + Math.sin(a) * 95 - 3, 128 - Math.cos(a) * 95 - 3, 6, 6); }
    c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 60); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(128, 128); c.lineTo(180, 150); c.stroke(); });
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), basicTex(clockT)); clk.position.set(-1.2, 2.75, -7.99); g.add(clk);
  // mandir shelf (simple)
  box(0.8, 0.05, 0.3, M.wood, -3.0, 2.45, -7.85, g);
  box(0.42, 0.5, 0.22, M.gold, -3.0, 2.72, -7.86, g);
  const arch = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 4), M.gold); arch.position.set(-3.0, 3.1, -7.86); arch.rotation.y = Math.PI / 4; g.add(arch);
  const diya = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb340 })); diya.position.set(-2.75, 2.52, -7.75); g.add(diya);
  const dl = new THREE.PointLight(0xffa040, 0.8, 1.5, 2); dl.position.copy(diya.position); g.add(dl);
  animated.push((t) => { dl.intensity = 0.7 + Math.sin(t * 17) * 0.15; diya.scale.y = 1 + Math.sin(t * 21) * 0.2; });
  W.interior = g;
}

function shelves() {
  const g = new THREE.Group(); scene.add(g);
  // back wall unit x -3.8..1.8
  const x0 = -3.8, x1 = 1.8, zb = -7.75;
  box(x1 - x0, 2.7, 0.06, M.wood, (x0 + x1) / 2, 1.45, zb - 0.22, g);
  for (const y of [0.15, 0.75, 1.3, 1.85, 2.4, 2.8]) box(x1 - x0, 0.05, 0.5, M.wood, (x0 + x1) / 2, y, zb, g);
  for (const x of [x0, -1.9, 0, x1]) box(0.06, 2.7, 0.5, M.wood, x, 1.45, zb, g);
  // gift boxes (instanced)
  const geo = new THREE.BoxGeometry(0.34, 0.12, 0.26); const mat = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.15 });
  const cols = [0x5a1327, 0x243f2c, 0xc9a457, 0xf2e6cc, 0x7a1d2e];
  const N = 120; const im = new THREE.InstancedMesh(geo, mat, N); const m4 = new THREE.Matrix4(); const c = new THREE.Color(); let k = 0;
  const r = rnd(91);
  for (const y of [0.78, 1.33, 1.88]) for (let x = x0 + 0.25; x < x1 - 0.2 && k < N; x += 0.4) {
    if (y === 1.88 && x > -1.9 && x < 0) continue; // leave space for jars
    const stack = 1 + Math.floor(r() * 3);
    for (let s = 0; s < stack && k < N; s++) { m4.makeRotationY((r() - 0.5) * 0.12); m4.setPosition(x, y + 0.085 + s * 0.125, zb + 0.02); im.setMatrixAt(k, m4); im.setColorAt(k, c.setHex(cols[Math.floor(r() * cols.length)])); k++; }
  }
  im.count = k; im.castShadow = true; im.receiveShadow = true; g.add(im);
  // gold ribbon bands on boxes
  // jars of namkeen
  const jarG = new THREE.CylinderGeometry(0.11, 0.11, 0.3, 16); const fillG = new THREE.CylinderGeometry(0.1, 0.1, 0.22, 12);
  const jm = M.glass.clone(); jm.opacity = 0.22;
  const fillCols = [0xd8902a, 0xe9c35a, 0xb4532a, 0xe7d9a8, 0x8a5a2b];
  const jars = new THREE.InstancedMesh(jarG, jm, 24); const fills = new THREE.InstancedMesh(fillG, new THREE.MeshStandardMaterial({ roughness: 0.9, bumpMap: grainTex(160, 93), bumpScale: 3 }), 24);
  let j = 0;
  for (const y of [1.88, 2.43]) for (let x = (y === 1.88 ? -1.75 : x0 + 0.2); x < (y === 1.88 ? -0.15 : x1 - 0.1) && j < 24; x += 0.27) {
    m4.makeTranslation(x, y + 0.17, zb + 0.05); jars.setMatrixAt(j, m4);
    m4.makeTranslation(x, y + 0.135, zb + 0.05); fills.setMatrixAt(j, m4); fills.setColorAt(j, c.setHex(fillCols[j % fillCols.length])); j++;
  }
  jars.count = fills.count = j; g.add(fills, jars);
  // lids
  const lids = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.112, 0.112, 0.04, 16), M.maroon, j);
  for (let i = 0; i < j; i++) { jars.getMatrixAt(i, m4); const v = new THREE.Vector3().setFromMatrixPosition(m4); m4.makeTranslation(v.x, v.y + 0.17, v.z); lids.setMatrixAt(i, m4); }
  g.add(lids);
  // brand plaque above shelves
  const plaque = signTex(900, 160, '#243F2C', [{ t: 'Pure Desi Ghee · Pure Taste · Divine Blessing', f: 'italic 600 52px "Cormorant Garamond"', c: '#E4CA84', y: 0.52 }]);
  plane(3.6, 0.64, basicTex(plaque), -1.0, 3.15, -7.97, 0, g);
}

/* ───── sweets ───── */
const T = {
  motichoor: new THREE.MeshStandardMaterial({ color: 0xe8781a, roughness: 0.85, bumpMap: grainTex(180, 101), bumpScale: 4 }),
  besan: new THREE.MeshStandardMaterial({ color: 0xc4852c, roughness: 0.75, bumpMap: grainTex(120, 102), bumpScale: 3 }),
  dry: new THREE.MeshStandardMaterial({ color: 0x8e5b31, roughness: 0.7, bumpMap: grainTex(200, 103), bumpScale: 5 }),
  silver: new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.25, metalness: 1 }),
  jalebi: new THREE.MeshPhysicalMaterial({ color: 0xec7a1c, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 }),
  pista: new THREE.MeshStandardMaterial({ color: 0x9cbf5a, roughness: 0.7 }),
  kesar: new THREE.MeshStandardMaterial({ color: 0xf0a43a, roughness: 0.7 }),
  cream: new THREE.MeshStandardMaterial({ color: 0xf3e7cb, roughness: 0.75 }),
  almond: new THREE.MeshStandardMaterial({ color: 0xb87a45, roughness: 0.6 }),
  choco: new THREE.MeshStandardMaterial({ color: 0x4a2516, roughness: 0.35, metalness: 0.35 }),
  foil: new THREE.MeshStandardMaterial({ color: 0xd6b25e, roughness: 0.25, metalness: 0.95 }),
  ghewar: new THREE.MeshStandardMaterial({ map: honeyTex, roughness: 0.7, bumpMap: honeyTex, bumpScale: 6 }),
  rabri: new THREE.MeshStandardMaterial({ color: 0xf4e1b4, roughness: 0.55 }),
  whiteChoco: new THREE.MeshStandardMaterial({ color: 0xf1e9d6, roughness: 0.5, bumpMap: grainTex(255, 109), bumpScale: 9 }),
  darkChoco: new THREE.MeshPhysicalMaterial({ color: 0x3a1f12, roughness: 0.4, clearcoat: 0.5, bumpMap: grainTex(255, 110), bumpScale: 9 }),
  kesarPeda: new THREE.MeshStandardMaterial({ color: 0xe9a94a, roughness: 0.75, bumpMap: grainTex(90, 108), bumpScale: 2 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb07f22, roughness: 0.45, metalness: 0.85 }),
  kaju: new THREE.MeshStandardMaterial({ color: 0xeedfc2, roughness: 0.4, metalness: 0.25 }),
  peda: new THREE.MeshStandardMaterial({ color: 0xc99257, roughness: 0.7 }),
  rose: new THREE.MeshStandardMaterial({ color: 0xe58fa4, roughness: 0.6 }),
  cashew: new THREE.MeshStandardMaterial({ color: 0xe7cfa0, roughness: 0.6 }),
  dryBarfi: new THREE.MeshStandardMaterial({ color: 0x9a6a40, roughness: 0.6, bumpMap: grainTex(200, 104), bumpScale: 4 }),
  jamun: new THREE.MeshPhysicalMaterial({ color: 0x4a1d0e, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 }),
  chhena: new THREE.MeshPhysicalMaterial({ color: 0xfaf6ea, roughness: 0.5, clearcoat: 0.6, bumpMap: grainTex(60, 105), bumpScale: 1.5 }),
  rajbhog: new THREE.MeshPhysicalMaterial({ color: 0xf2c14e, roughness: 0.45, clearcoat: 0.7 }),
  syrup: new THREE.MeshPhysicalMaterial({ color: 0xd99a3a, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 }),
  clearSyrup: new THREE.MeshPhysicalMaterial({ color: 0xf3ead0, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.6 }),
  malai: new THREE.MeshStandardMaterial({ color: 0xf5dca0, roughness: 0.4 }),
  sabji: new THREE.MeshStandardMaterial({ color: 0xb8651f, roughness: 0.6, bumpMap: grainTex(180, 106), bumpScale: 4 }),
  kachaudi: new THREE.MeshStandardMaterial({ color: 0xcf9446, roughness: 0.55, bumpMap: grainTex(160, 107), bumpScale: 3 }),
};
function jalebiGeo(seed) {
  const r = rnd(seed); const pts = []; const turns = 2.2 + r() * 0.6; const n = 70;
  for (let i = 0; i < n; i++) { const t = i / (n - 1); const a = t * turns * Math.PI * 2; const rr = 0.008 + t * 0.042; pts.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(t * 9) * 0.003, Math.sin(a) * rr)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.0065, 6);
}
function instances(geo, mat, positions, parent, rot = true) {
  const im = new THREE.InstancedMesh(geo, mat, positions.length); const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler(); const r = rnd(positions.length * 7 + 3);
  positions.forEach((p, i) => { if (rot) e.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3); else e.set(0, 0, 0); q.setFromEuler(e); m4.compose(p, q, new THREE.Vector3(1, 1, 1)); im.setMatrixAt(i, m4); });
  im.castShadow = true; im.receiveShadow = true; parent.add(im); return im;
}
function pyramid(rad, w, d, layers) {
  const out = []; const s = rad * 2.02;
  for (let L = 0; L < layers; L++) { const nx = Math.floor(w / s) - L, nz = Math.floor(d / s) - L; if (nx < 1 || nz < 1) break;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) out.push(new THREE.Vector3((i - (nx - 1) / 2) * s, rad + L * rad * 1.45, (k - (nz - 1) / 2) * s)); }
  return out;
}
const unitWord = (u) => (u === 'pc' ? 'piece' : u === 'plate' ? 'plate' : u === 'thali' ? 'thali' : 'kg');
const priceRange = (p, fmt) => (p.price2 ? `${fmt(p.price)}–${fmt(p.price2).replace('₹', '')}` : fmt(p.price));
function priceTag(p) {
  const priceTxt = p.price ? `${priceRange(p, (n) => '₹' + n)} / ${unitWord(p.unit)}` : (p.note || 'Price at counter');
  return signTex(320, 180, '#fffaf0', [
    { t: p.hi, f: '700 46px "Tiro Devanagari Hindi"', c: '#5A1327', y: 0.33 },
    { t: p.name.toUpperCase(), f: '800 20px Manrope', c: '#243F2C', y: 0.6 },
    { t: priceTxt, f: '700 30px "Cormorant Garamond"', c: '#C2701E', y: 0.82 },
  ], { border: '#BE9A4E' });
}

// items added from the admin page are not on the 3D trays (fixed tray layout)
const COUNTER = PRODUCTS.filter((p) => p.where === 'counter' && !p.added);
const BOWLS = PRODUCTS.filter((p) => p.where === 'bowls' && !p.added);
const TRAY_X = (i) => -3.0 + i * 0.56;
const BOWL_Z = (j) => -1.0 - j * 0.5, BOWL_X = -3.45;
const TRAY_Z = -3.25, TRAY_Y = 0.8;
function counter() {
  const g = new THREE.Group(); scene.add(g);
  const cx = -0.2, w = 6.2;
  box(w, 0.78, 0.82, M.wood, cx, 0.39, TRAY_Z, g);
  box(w + 0.02, 0.06, 0.84, M.gold, cx, 0.78, TRAY_Z, g);
  box(w, 0.1, 0.02, M.gold, cx, 0.1, TRAY_Z + 0.42, g, false);
  // glass case
  const gl = plane(w, 0.34, M.glass, cx, 0.95, TRAY_Z + 0.41, 0, g); gl.castShadow = false;
  const top = plane(w, 0.82, M.glass, cx, 1.12, TRAY_Z, 0, g); top.rotation.x = -Math.PI / 2;
  for (const x of [cx - w / 2, cx + w / 2]) box(0.03, 0.36, 0.82, M.gold, x, 0.96, TRAY_Z, g);
  box(w, 0.025, 0.025, M.gold, cx, 1.125, TRAY_Z + 0.41, g, false); box(w, 0.025, 0.025, M.gold, cx, 1.125, TRAY_Z - 0.41, g, false);
  // counter lighting strip inside case
  const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.01, 0.02), M.tube); strip.position.set(cx, 1.1, TRAY_Z - 0.35); g.add(strip);
  const caseLight = new THREE.RectAreaLight ? null : null; void caseLight;
  const pl = new THREE.PointLight(0xfff0d0, 0.9, 2.2, 2); pl.position.set(-1.6, 1.05, TRAY_Z); g.add(pl);
  const pl2 = pl.clone(); pl2.position.x = 1.3; g.add(pl2);

  const trayGeo = new THREE.BoxGeometry(0.5, 0.025, 0.52);
  COUNTER.forEach((p, i) => {
    const t = new THREE.Group(); t.position.set(TRAY_X(i), TRAY_Y, TRAY_Z); g.add(t);
    const base = new THREE.Mesh(trayGeo, M.steel); base.position.y = 0.012; base.receiveShadow = true; t.add(base);
    for (const [w2, d2, x2, z2] of [[0.5, 0.012, 0, 0.255], [0.5, 0.012, 0, -0.255], [0.012, 0.52, 0.245, 0], [0.012, 0.52, -0.245, 0]]) { const rim = new THREE.Mesh(new THREE.BoxGeometry(w2, 0.04, d2), M.steel); rim.position.set(x2, 0.03, z2); t.add(rim); }
    const S = new THREE.Group(); S.position.y = 0.025; t.add(S);
    fillTray(p.id, S);
    const tag = plane(0.16, 0.09, basicTex(priceTag(p)), 0.14, 0.08, 0.22, 0, t); tag.rotation.x = -0.6;
  });
  // weighing scale on top
  const sc = new THREE.Group(); sc.position.set(-2.4, 0.9, -4.6); g.add(sc);
  box(0.36, 0.1, 0.3, M.white, 0, 0.05, 0, sc); box(0.3, 0.015, 0.26, M.steel, 0, 0.11, -0.01, sc);
  const disp = signTex(200, 60, '#0b1a0e', [{ t: '0.500 kg', f: '700 40px monospace', c: '#5dff7a', y: 0.55 }], { border: null });
  plane(0.14, 0.04, new THREE.MeshBasicMaterial({ map: disp }), 0, 0.06, 0.151, 0, sc);
  // cash register-ish & bill pad
  box(0.32, 0.18, 0.3, M.black, -2.85, 0.99, -4.6, g); box(0.9, 0.9, 0.5, M.wood, -2.6, 0.45, -4.6, g);
}

function fillTray(id, S) {
  const W2 = 0.44, D2 = 0.46;
  if (id === 'boondi') id = 'motichoor';
  if (id === 'motichoor' || id === 'besan' || id === 'dryfruit') {
    const rad = id === 'motichoor' ? 0.034 : id === 'besan' ? 0.033 : 0.036;
    const geo = new THREE.IcosahedronGeometry(rad, 3);
    const pos = pyramid(rad, W2, D2, 3);
    instances(geo, T[id === 'motichoor' ? 'motichoor' : id === 'besan' ? 'besan' : 'dry'], pos, S);
    if (id === 'motichoor') instances(new THREE.CircleGeometry(0.012, 6), T.silver, pos.filter((_, i) => i % 2 === 0).map((v) => v.clone().setY(v.y + rad * 0.98)), S, false).rotation.x = 0;
    if (id === 'dryfruit') instances(new THREE.SphereGeometry(0.012, 6, 4).scale(1, 0.5, 1.6), T.almond, pos.map((v) => v.clone().add(new THREE.Vector3(0.01, rad * 0.85, 0))), S);
    if (id === 'besan') instances(new THREE.SphereGeometry(0.008, 6, 4), T.pista, pos.map((v) => v.clone().setY(v.y + rad * 0.95)), S, false);
  } else if (id === 'barfi') {
    const pw = 0.07, gap = 0.008, nx = 5, nz = 5; const lay = [[T.pista, 0.012], [T.kesar, 0.012], [T.cream, 0.014]];
    const pos = []; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) pos.push([(i - (nx - 1) / 2) * (pw + gap), (k - (nz - 1) / 2) * (pw + gap)]);
    let y = 0; lay.forEach(([m, h]) => { instances(new THREE.BoxGeometry(pw, h, pw), m, pos.map(([x, z]) => new THREE.Vector3(x, y + h / 2, z)), S, false); y += h; });
    instances(new THREE.SphereGeometry(0.012, 8, 6).scale(1, 0.45, 1.7), T.almond, pos.map(([x, z]) => new THREE.Vector3(x, y + 0.004, z)), S);
  } else if (id === 'jalebi') {
    const geos = [jalebiGeo(3), jalebiGeo(9), jalebiGeo(17)]; const r = rnd(5);
    for (let L = 0; L < 3; L++) { const pos = []; for (let i = 0; i < 12 - L * 3; i++) pos.push(new THREE.Vector3((r() - 0.5) * (W2 - 0.1 - L * 0.1), 0.008 + L * 0.016, (r() - 0.5) * (D2 - 0.1 - L * 0.1)));
      instances(geos[L], T.jalebi, pos, S); }
    instances(new THREE.SphereGeometry(0.006, 5, 4), T.pista, Array.from({ length: 30 }, () => new THREE.Vector3((r() - 0.5) * 0.36, 0.05, (r() - 0.5) * 0.35)), S, false);
  } else if (id === 'chocokaju') {
    const geo = new THREE.IcosahedronGeometry(0.036, 3); const w = [], d = [];
    for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) (i < 2 || (i === 2 && k < 3) ? w : d).push(new THREE.Vector3((i - 2) * 0.085, 0.036, (k - 2) * 0.085));
    instances(geo, T.whiteChoco, w, S); instances(geo, T.darkChoco, d, S);
    instances(new THREE.SphereGeometry(0.006, 5, 4), T.kesar, w.map((v) => v.clone().setY(0.073)), S, false);
  } else if (id === 'peda') {
    const pos = []; for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) pos.push(new THREE.Vector3((i - 2) * 0.085, 0.012, (k - 2) * 0.085));
    instances(new THREE.CylinderGeometry(0.035, 0.037, 0.024, 20), T.kesarPeda, pos, S, false);
    instances(new THREE.SphereGeometry(0.009, 6, 4), T.pista, pos.map((v) => v.clone().setY(0.026)), S, false);
    for (let L = 1; L < 3; L++) instances(new THREE.CylinderGeometry(0.035, 0.037, 0.024, 20), T.kesarPeda, pos.filter((_, i) => i % (L + 3) === 0).map((v) => v.clone().add(new THREE.Vector3(0.04, L * 0.026, 0.03))), S);
  } else if (id === 'kaju') {
    const geo = new THREE.BoxGeometry(0.055, 0.011, 0.055); const pos = [];
    for (let L = 0; L < 3; L++) for (let i = 0; i < 5 - L; i++) for (let k = 0; k < 6 - L; k++) pos.push(new THREE.Vector3((i - (4 - L) / 2) * 0.08, 0.006 + L * 0.012, (k - (5 - L) / 2) * 0.07));
    const im = new THREE.InstancedMesh(geo, T.kaju, pos.length); const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 4, 0));
    pos.forEach((v, i) => { m4.compose(v, q, new THREE.Vector3(1, 1, 1.6)); im.setMatrixAt(i, m4); }); im.castShadow = im.receiveShadow = true; S.add(im);
  } else if (id === 'mix') {
    const r = rnd(77); const kinds = [
      [new THREE.CylinderGeometry(0.03, 0.032, 0.022, 16), T.peda], [new THREE.BoxGeometry(0.055, 0.03, 0.04), T.pista],
      [new THREE.IcosahedronGeometry(0.03, 2), T.motichoor], [new THREE.BoxGeometry(0.05, 0.03, 0.05), T.cream],
      [new THREE.CylinderGeometry(0.02, 0.02, 0.07, 12).rotateZ(Math.PI / 2), T.rose], [new THREE.BoxGeometry(0.05, 0.028, 0.05), T.kesar]];
    kinds.forEach(([geo, mat], k) => { const pos = []; for (let i = 0; i < 6; i++) pos.push(new THREE.Vector3(((i % 3) - 1) * 0.13 + (k % 2) * 0.065 + (r() - 0.5) * 0.02, 0.016 + (k > 3 ? 0.01 : 0), (Math.floor(i / 3) - 0.5) * 0.11 + (Math.floor(k / 2) - 1) * 0.07 * 1.6)); instances(geo, mat, pos, S); });
  } else if (id === 'dfmix') {
    const r = rnd(88); const pick = (n, w) => Array.from({ length: n }, () => new THREE.Vector3((r() - 0.5) * w, 0.012 + r() * 0.03, (r() - 0.5) * 0.4));
    instances(new THREE.TorusGeometry(0.016, 0.008, 6, 10, Math.PI * 1.2), T.cashew, pick(70, 0.4), S);
    instances(new THREE.SphereGeometry(0.014, 8, 6).scale(1, 0.55, 1.7), T.almond, pick(60, 0.4), S);
    instances(new THREE.SphereGeometry(0.01, 6, 5).scale(1, 0.8, 1.5), T.pista, pick(45, 0.4), S);
    instances(new THREE.BoxGeometry(0.06, 0.03, 0.06), T.dryBarfi, pick(10, 0.36).map((v) => v.setY(0.015)), S);
  } else if (id === 'mewa') {
    const geo = new THREE.BoxGeometry(0.06, 0.035, 0.05); const a = [], b = [];
    for (let i = 0; i < 6; i++) for (let k = 0; k < 7; k++) { const v = new THREE.Vector3((i - 2.5) * 0.072, 0.018, (k - 3) * 0.062); (i < 3 ? a : b).push(v); }
    instances(geo, T.choco, a, S); instances(geo, T.foil, b, S);
  } else if (id === 'ghewar') {
    const geo = new THREE.CylinderGeometry(0.097, 0.1, 0.045, 28);
    const pos = [[-0.105, -0.11], [0.105, -0.11], [-0.105, 0.11], [0.105, 0.11]].map(([x, z]) => new THREE.Vector3(x, 0.023, z));
    instances(geo, T.ghewar, pos, S, false);
    instances(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 24), T.rabri, pos.map((v) => v.clone().setY(0.049)), S, false);
    const r = rnd(8); instances(new THREE.SphereGeometry(0.006, 5, 4), T.pista, pos.flatMap((v) => Array.from({ length: 8 }, () => v.clone().add(new THREE.Vector3((r() - 0.5) * 0.1, 0.03, (r() - 0.5) * 0.1)))), S, false);
  }
}

function bowlsCounter() {
  const g = new THREE.Group(); scene.add(g);
  const zc = (BOWL_Z(0) + BOWL_Z(BOWLS.length - 1)) / 2, len = 0.5 * BOWLS.length + 0.2;
  box(0.8, 0.82, len, M.wood, BOWL_X, 0.41, zc, g);
  box(0.84, 0.05, len + 0.04, M.dado, BOWL_X, 0.84, zc, g);
  box(0.02, 0.1, len, M.gold, BOWL_X + 0.41, 0.12, zc, g, false);
  const guard = plane(len, 0.35, M.glass, BOWL_X + 0.42, 1.05, zc, Math.PI / 2, g); guard.rotation.z = 0.25; void guard;
  box(0.025, 0.025, len, M.gold, BOWL_X + 0.44, 1.22, zc, g, false);
  const sign = signTex(700, 140, '#5A1327', [{ t: 'Chashni wali · from the syrup counter', f: 'italic 600 46px "Cormorant Garamond"', c: '#E4CA84', y: 0.52 }]);
  plane(len * 0.9, 0.18, basicTex(sign), BOWL_X + 0.405, 0.6, zc, Math.PI / 2, g);
  const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pts.push(new THREE.Vector2(Math.sin(a) * 0.19 + 0.001, -Math.cos(a) * 0.11)); }
  pts.push(new THREE.Vector2(0.205, 0.005));
  const bowlGeo = new THREE.LatheGeometry(pts, 32); const bowlMat = new THREE.MeshStandardMaterial({ color: 0xdcdcdc, metalness: 1, roughness: 0.2, side: THREE.DoubleSide });
  BOWLS.forEach((p, j) => {
    const b = new THREE.Group(); b.position.set(BOWL_X, 0.98, BOWL_Z(j)); g.add(b);
    const bowl = new THREE.Mesh(bowlGeo, bowlMat); bowl.castShadow = true; b.add(bowl);
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.175, 32), p.id === 'gulab' ? T.syrup : p.id === 'rasmalai' ? T.malai : T.clearSyrup);
    liquid.rotation.x = -Math.PI / 2; liquid.position.y = -0.025; b.add(liquid);
    const r = rnd(j + 40); const pos = [];
    const rad = p.id === 'rajbhog' ? 0.045 : p.id === 'rasmalai' ? 0.04 : 0.036; const n = p.id === 'rajbhog' ? 6 : 9;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.3; const rr = i === 0 ? 0 : 0.105; pos.push(new THREE.Vector3(Math.cos(a) * (i ? rr : 0), -0.03 + rad * 0.55, Math.sin(a) * (i ? rr : 0))); }
    const geo = p.id === 'rasmalai' ? new THREE.CylinderGeometry(rad, rad, 0.02, 20) : p.id === 'gulab' ? new THREE.SphereGeometry(rad, 16, 12).scale(1, 0.9, 1.25) : new THREE.SphereGeometry(rad, 16, 12);
    instances(geo, p.id === 'gulab' ? T.jamun : p.id === 'rajbhog' ? T.rajbhog : T.chhena, p.id === 'rasmalai' ? pos.map((v) => v.setY(-0.012)) : pos, b);
    if (p.id === 'rasmalai') instances(new THREE.SphereGeometry(0.006, 5, 4), T.pista, Array.from({ length: 24 }, () => new THREE.Vector3((r() - 0.5) * 0.25, 0.0, (r() - 0.5) * 0.25)), b, false);
    const tag = plane(0.16, 0.09, basicTex(priceTag(p)), 0.26, -0.03, 0, Math.PI / 2, b); tag.rotation.x = -0.5; tag.rotation.order = 'YXZ';
  });
}

function halwai() {
  const g = new THREE.Group(); g.position.set(3.0, 0, -6.3); scene.add(g);
  box(1.6, 0.72, 1.3, M.dado, 0, 0.36, 0, g);
  box(1.64, 0.04, 1.34, M.green, 0, 0.73, 0, g);
  cyl(0.24, 0.26, 0.06, M.iron, 0, 0.78, 0, 20, g);
  const flame = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: 0x4aa0ff })); flame.rotation.x = Math.PI / 2; flame.position.y = 0.82; g.add(flame);
  // kadhai
  const pts = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 0.5; pts.push(new THREE.Vector2(Math.sin(a) * 0.42 + 0.001, -Math.cos(a) * 0.2)); }
  const kad = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), new THREE.MeshStandardMaterial({ color: 0x2b2724, roughness: 0.4, metalness: 0.85, side: THREE.DoubleSide }));
  kad.position.y = 1.03; kad.castShadow = true; g.add(kad);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12, Math.PI), M.iron); h.position.set(s * 0.44, 1.03, 0); h.rotation.y = s * Math.PI / 2; g.add(h); }
  const oil = new THREE.Mesh(new THREE.CircleGeometry(0.36, 32), new THREE.MeshPhysicalMaterial({ color: 0xc98a1c, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.92 }));
  oil.rotation.x = -Math.PI / 2; oil.position.y = 0.95; g.add(oil);
  const fryG = jalebiGeo(33); const fry = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(fryG, T.jalebi); const a = i / 7 * 6.28; m.position.set(Math.cos(a) * 0.2, 0.955, Math.sin(a) * 0.2); m.scale.setScalar(1.4); g.add(m); fry.push(m); }
  animated.push((t) => { fry.forEach((m, i) => { m.position.y = 0.956 + Math.sin(t * 3 + i) * 0.003; m.rotation.y = t * 0.2 + i; }); });
  // steam sprites
  const steamTex = canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
  const sm = new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0.5 });
  const puffs = []; for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(sm.clone()); s.userData.o = i / 10; g.add(s); puffs.push(s); }
  animated.push((t) => { puffs.forEach((s, i) => { const k = (t * 0.25 + s.userData.o) % 1; s.position.set(Math.sin(i * 2.1 + t) * 0.12, 1.0 + k * 0.9, Math.cos(i * 1.7) * 0.12); s.scale.setScalar(0.15 + k * 0.4); s.material.opacity = 0.35 * (1 - k); }); });
  // jhara (slotted ladle)
  const lad = new THREE.Group(); lad.position.set(-0.2, 1.05, 0.25); lad.rotation.set(0.5, 0.4, 0.3); g.add(lad);
  cyl(0.012, 0.012, 0.7, M.steel, 0, 0.35, 0, 6, lad); const dsc = cyl(0.09, 0.09, 0.008, M.steel, 0, 0, 0, 16, lad); void dsc;
  // finished jalebi plate + rabri bowl on side
  const plate = cyl(0.2, 0.18, 0.02, M.steel, -0.55, 0.76, 0.35, 24, g); void plate;
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(fryG, T.jalebi); m.position.set(-0.55 + Math.cos(i) * 0.08, 0.78 + i * 0.006, 0.35 + Math.sin(i) * 0.08); m.scale.setScalar(1.3); m.rotation.y = i; g.add(m); }
  const bowlPts = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; bowlPts.push(new THREE.Vector2(Math.sin(a) * 0.13 + 0.001, -Math.cos(a) * 0.07)); }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(bowlPts, 24), new THREE.MeshStandardMaterial({ color: 0xd2d2d2, metalness: 1, roughness: 0.25, side: THREE.DoubleSide })); bowl.position.set(-0.55, 0.85, -0.3); g.add(bowl);
  const rab = new THREE.Mesh(new THREE.CircleGeometry(0.12, 24), T.rabri); rab.rotation.x = -Math.PI / 2; rab.position.set(-0.55, 0.835, -0.3); g.add(rab);
  // LPG cylinder
  const lpg = new THREE.Group(); lpg.position.set(0.55, 0, 1.05); g.add(lpg);
  cyl(0.16, 0.16, 0.55, M.red, 0, 0.3, 0, 20, lpg); const capT = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 8, 0, 6.3, 0, Math.PI / 2), M.red); capT.position.y = 0.57; lpg.add(capT);
  cyl(0.05, 0.05, 0.08, M.grey, 0, 0.75, 0, 8, lpg);
  // tile backsplash + exhaust hood
  box(1.8, 1.3, 0.05, M.dado, 0.1, 1.4, -0.7, g);
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.7, 0.4, 4, 1, true), new THREE.MeshStandardMaterial({ color: 0xbdbdbd, metalness: 0.9, roughness: 0.35, side: THREE.DoubleSide }));
  hood.position.set(0, 2.55, 0); hood.rotation.y = Math.PI / 4; g.add(hood);
  // kachaudi sabji plate
  cyl(0.17, 0.15, 0.02, M.steel, 0.25, 0.75, 0.48, 24, g);
  const kg = new THREE.SphereGeometry(0.045, 14, 10).scale(1, 0.45, 1);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(kg, T.kachaudi); m.position.set(0.18 + (i % 2) * 0.09, 0.775 + Math.floor(i / 2) * 0.02, 0.43 + Math.floor(i / 2) * 0.06 + (i % 2) * 0.02); m.castShadow = true; g.add(m); }
  const kat = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.04, 18), M.steel); kat.position.set(0.35, 0.78, 0.52); g.add(kat);
  const sab = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), T.sabji); sab.rotation.x = -Math.PI / 2; sab.position.set(0.35, 0.795, 0.52); g.add(sab);
  W.kadhaiPos = new THREE.Vector3(3.0, 0.95, -6.3);
}

function legacy(images) {
  const g = new THREE.Group(); scene.add(g);
  const x = -3.97;
  const frame = (img, w, h, z, y) => {
    box(0.04, h + 0.1, w + 0.1, M.gold, x + 0.02, y, z, g);
    const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    const p = plane(w, h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), x + 0.045, y, z, Math.PI / 2, g); return p;
  };
  if (images.thakurji) frame(images.thakurji, 0.62, 0.93, -4.85, 1.98);
  if (images.news) frame(images.news, 0.8, 0.45, -3.98, 2.05);
  if (images.chhappan) frame(images.chhappan, 0.56, 0.64, -5.68, 2.0);
  const est = signTex(600, 150, '#5A1327', [{ t: 'Now open on Birhana Road', f: 'italic 600 44px "Cormorant Garamond"', c: '#E4CA84', y: 0.52 }]);
  plane(0.8, 0.2, basicTex(est), x + 0.045, 1.28, -4.85, Math.PI / 2, g);
  // marigold mala on Thakur Ji's frame
  const n = 34;
  for (let k = 0; k < n; k++) { const a = k / (n - 1) * Math.PI; const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 1), k % 2 ? T.kesar : T.motichoor);
    f.position.set(x + 0.09, 2.44 - Math.sin(a) * 0.55, -4.85 - Math.cos(a) * 0.34); f.castShadow = true; g.add(f); }
}

function gifting() {
  const g = new THREE.Group(); g.position.set(2.85, 0, -1.7); scene.add(g);
  box(1.3, 0.85, 0.8, M.wood, 0, 0.425, 0, g);
  box(1.34, 0.04, 0.84, M.gold, 0, 0.86, 0, g);
  const bx = new THREE.Group(); bx.position.set(0.06, 0.88, 0.05); g.add(bx);
  const bw = 0.42, bh = 0.1, bd = 0.3;
  box(bw, bh, bd, M.maroon, 0, bh / 2, 0, bx);
  // sweets inside
  const inner = new THREE.Group(); inner.position.y = bh - 0.02; bx.add(inner);
  const ladG = new THREE.IcosahedronGeometry(0.03, 2);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(ladG, [T.motichoor, T.besan, T.dry][(i + k) % 3]); m.position.set((i - 1.5) * 0.085, 0.02, (k - 1) * 0.085); inner.add(m); }
  // lid hinged at back edge
  const hinge = new THREE.Group(); hinge.position.set(0, bh, -bd / 2); bx.add(hinge);
  const lidTex = signTex(420, 300, '#5A1327', [
    { t: SHOP.hindi, f: '700 58px "Tiro Devanagari Hindi"', c: '#E4CA84', y: 0.45 },
    { t: 'THAKUR JI SWEETS', f: '800 22px Manrope', c: '#F6ECD9', y: 0.7 },
  ]);
  const lidMats = [M.maroon, M.maroon, basicTex(lidTex), M.maroon, M.maroon, M.maroon];
  const lid = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.02, 0.03, bd + 0.02), lidMats); lid.position.set(0, 0.015, bd / 2); lid.castShadow = true; hinge.add(lid);
  // ribbon
  const rib = new THREE.Group(); bx.add(rib);
  const r1 = box(0.04, bh + 0.04, bd + 0.03, M.gold, 0.15, (bh + 0.03) / 2, 0, rib, false);
  const r2 = box(bw + 0.03, bh + 0.04, 0.04, M.gold, 0, (bh + 0.03) / 2, 0.1, rib, false);
  const bow = new THREE.Group(); bow.position.set(0.15, bh + 0.05, 0.1); rib.add(bow);
  for (const s of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 14), M.gold); loop.position.x = s * 0.035; loop.rotation.y = Math.PI / 2; loop.scale.set(1, 1, 0.6); bow.add(loop); }
  // stacks of boxes beside
  for (let i = 0; i < 3; i++) box(0.36, 0.1, 0.28, [M.green, M.maroon, M.gold][i], 0.44, 0.93 + i * 0.105, -0.18, g);
  for (let i = 0; i < 2; i++) box(0.28, 0.09, 0.22, [M.gold, M.green][i], 0.46, 0.93 + i * 0.095 + 0.33, -0.18, g);
  // chhapan bhog thali: brass plate with 56 katoris
  const th = new THREE.Group(); th.position.set(-0.36, 0.885, 0.08); g.add(th);
  cyl(0.23, 0.22, 0.016, M.brass, 0, 0, 0, 40, th);
  const rimT = new THREE.Mesh(new THREE.TorusGeometry(0.228, 0.008, 6, 48), M.brass); rimT.rotation.x = Math.PI / 2; rimT.position.y = 0.01; th.add(rimT);
  const rings = [[0, 1], [0.065, 8], [0.125, 18], [0.19, 29]]; const kpos = [];
  rings.forEach(([rr, n]) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rr * 3; kpos.push(new THREE.Vector3(Math.cos(a) * rr, 0.018, Math.sin(a) * rr)); } });
  const kat = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.019, 0.014, 0.02, 12), M.brass, kpos.length);
  const fill = new THREE.InstancedMesh(new THREE.SphereGeometry(0.015, 8, 6).scale(1, 0.55, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), kpos.length);
  const fc = [0xe8781a, 0xc4852c, 0xf3e7cb, 0x4a1d0e, 0x9cbf5a, 0xe58fa4, 0xe9a94a, 0xeedfc2, 0xb8651f, 0xfaf6ea, 0xf2c14e]; const m4 = new THREE.Matrix4(); const col = new THREE.Color();
  kpos.forEach((v, i) => { m4.makeTranslation(v.x, v.y, v.z); kat.setMatrixAt(i, m4); m4.makeTranslation(v.x, v.y + 0.012, v.z); fill.setMatrixAt(i, m4); fill.setColorAt(i, col.setHex(fc[(i * 7) % fc.length])); });
  kat.castShadow = true; th.add(kat, fill);
  W.gift = { hinge, rib, r1, r2, bow, inner };
}

/* ═════════════ timeline ═════════════ */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const shots = [
  { a: 0, b: 0.045, pos: V(0, 2.3, 16), look: V(0, 3.0, 0), text: 'dawn' },
  { a: 0.07, b: 0.14, pos: V(0, 1.7, 7.2), look: V(0, 1.55, 0), text: 'shutter' },
  { a: 0.155, b: 0.155, pos: V(-0.3, 1.65, 1.0), look: V(-1.2, 1.0, -3.2) },
];
COUNTER.forEach((p, i) => { const s = 0.17 + i * 0.02; shots.push({ a: s, b: s + 0.012, pos: V(TRAY_X(i) + 0.02, 1.62, -2.55), look: V(TRAY_X(i), 0.82, -3.24), text: 'p-' + p.id }); });
BOWLS.forEach((p, j) => { const s = 0.4 + j * 0.022; shots.push({ a: s, b: s + 0.014, pos: V(-2.6, 1.78, BOWL_Z(j)), look: V(BOWL_X, 0.9, BOWL_Z(j)), text: 'p-' + p.id }); });
shots.push(
  { a: 0.5, b: 0.56, pos: V(1.55, 1.9, -4.4), look: V(3.0, 0.98, -6.2), text: 'halwai' },
  { a: 0.595, b: 0.65, pos: V(-1.25, 1.75, -4.9), look: V(-3.97, 1.8, -4.85), text: 'legacy' },
  { a: 0.685, b: 0.79, pos: V(2.35, 1.5, -0.55), look: V(2.7, 0.92, -1.65), text: 'gift' },
  { a: 0.82, b: 0.88, pos: V(-0.4, 1.7, -0.7), look: V(-0.6, 1.25, -5), text: 'bill' },
  { a: 0.905, b: 0.905, pos: V(0, 1.85, 1.6), look: V(0, 1.5, -4) },
  { a: 0.935, b: 1, pos: V(0.6, 2.3, 12.5), look: V(0, 2.4, -1), text: 'visit' },
);
const CHAPTERS = [
  ['Dawn', 0], ['Shutter', 0.07], ['Counter', 0.17], ['Syrup', 0.4], ['Halwai', 0.5], ['Legacy', 0.595], ['Gifting', 0.685], ['Bill', 0.82], ['Visit', 0.935],
];
const tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
function poseAt(p, outPos, outLook) {
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    if (p <= s.b || i === shots.length - 1) {
      if (p >= s.a || i === 0) { outPos.copy(s.pos); outLook.copy(s.look); return { hold: s, k: s.b > s.a ? (p - s.a) / (s.b - s.a) : 0 }; }
      const prev = shots[i - 1]; const t = ease(clamp01((p - prev.b) / (s.a - prev.b)));
      outPos.lerpVectors(prev.pos, s.pos, t); outLook.lerpVectors(prev.look, s.look, t);
      // lift a little while travelling, like a person walking
      outPos.y += Math.sin(t * Math.PI) * 0.12;
      return { hold: null, k: t };
    }
  }
}
function textOpacity(s, p) {
  if (!s.text) return 0;
  const f = Math.min(0.012, (s.b - s.a) * 0.3);
  const fin = s.a === 0 ? 1 : smooth(s.a, s.a + f, p);
  const fout = s.b === 1 ? 1 : 1 - smooth(s.b - f, s.b, p);
  return fin * fout;
}

/* ═════════════ UI ═════════════ */
const cart = loadCart();
function loadCart() { try { return JSON.parse(localStorage.getItem('tj-dibba') || '[]'); } catch { return []; } }
function saveCart() { try { localStorage.setItem('tj-dibba', JSON.stringify(cart)); } catch { /* private mode */ } }
function lineAmount(l) { if (l.price == null) return null; return l.unit === 'kg' ? l.price * l.q / 1000 : l.price * l.q; }
function cartTotals() { let known = 0, unknown = 0; for (const l of cart) { const a = lineAmount(l); if (a == null) unknown++; else known += a; } return { known, unknown }; }

const panels = {};
function panel(id, html, dark = false) {
  const d = document.createElement('section'); d.className = 'panel' + (dark ? ' dark' : ''); d.innerHTML = html; d.dataset.id = id;
  $('#panels').appendChild(d); panels[id] = d; return d;
}
function buildUI() {
  panel('dawn', `<div class="kick">Birhana Road · Kanpur</div><h1>Muh <em>meetha</em> karein.</h1>
    <div class="hi">${SHOP.hindi} में आपका स्वागत है</div>
    <p>Every morning, before the first chai on Birhana Road, our kadhai is already warm. Scroll down — the shop is opening.</p>
    <div class="hint"><i></i>Scroll to walk in</div>`);
  panel('shutter', `<div class="kick">01 · Shutter up</div><h2>Aaiye, <em>andar aaiye.</em></h2>
    <p>Keep scrolling and the shutter rises with you. The smell of pure desi ghee reaches the door first.</p>`, true);
  const card = (p, i, group, label, dark) => {
    const gi = group.indexOf(p);
    const priceTxt = p.price ? `${priceRange(p, rupee)} <small>/ ${unitWord(p.unit)}</small>` : `<small>${p.note || 'Price at counter — ask us on WhatsApp'}</small>`;
    const pic = p.img ? `<img src="${IMG + p.img}" alt="${p.name}" loading="lazy">` : `<div class="ph">${p.hi}</div>`;
    const d = panel('p-' + p.id, `<div class="kick">${label} · ${gi + 1}/${group.length}</div>
      <div class="prod">${pic}<div><span class="tag">${p.soldOut || p.hidden ? 'Sold out today' : p.tag}</span><h2 style="font-size:clamp(26px,2.6vw,36px)">${p.name}</h2><div class="hi">${p.hi}</div><div class="price">${priceTxt}</div></div></div>
      <p>${p.desc}</p>
      <div class="wts">${p.soldOut || p.hidden ? '' : p.opts.map((o, k) => o.enquire ? `<a class="btn fill" target="_blank" rel="noopener" href="https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(o.enquire)}">${o.label}</a>` : `<button class="wt" data-p="${i}" data-o="${k}">+ ${o.label}</button>`).join('')}</div>
      <div class="added" id="added${i}"></div>
      <div class="tray-dots">${group.map((_, k) => `<i class="${k === gi ? 'on' : ''}"></i>`).join('')}</div>`, dark);
    d.querySelectorAll('.wt').forEach((b) => b.addEventListener('click', () => addToCart(+b.dataset.p, +b.dataset.o)));
  };
  PRODUCTS.forEach((p, i) => { if (p.added) return; if (p.where === 'counter') card(p, i, COUNTER, '02 · Aaj kya lenge?'); if (p.where === 'bowls') card(p, i, BOWLS, '03 · Syrup counter', true); });
  const kI = PRODUCTS.findIndex((p) => p.where === 'halwai'), kP = PRODUCTS[kI];
  const thI = PRODUCTS.findIndex((p) => p.where === 'gift'), thP = PRODUCTS[thI];
  panel('halwai', `<div class="kick">04 · Halwai corner</div><h2>Imarti, <em>roz haath se.</em></h2>
    <p>Crisp, saffron-soaked imarti straight from the kadhai, served with chilled rabri — our best seller. Food creator Ayushi Awasthi came in to try it too.</p>
    <div class="btns"><a class="btn fill" href="${SHOP.reel}" target="_blank" rel="noopener">Watch her visit</a>
    <a class="btn" href="https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent('Namaste! I would like to order Imarti Rabri.')}" target="_blank" rel="noopener">Order Imarti Rabri</a></div>
    ${kP ? `<p style="margin-top:16px"><b style="color:var(--gold-light)">${kP.name} · ${rupee(kP.price)} / ${unitWord(kP.unit)}</b> (${kP.tag}) — ${kP.desc}</p>
    <div class="wts">${kP.opts.map((o, k) => `<button class="wt" data-p="${kI}" data-o="${k}">+ ${o.label}</button>`).join('')}</div><div class="added" id="added${kI}"></div>` : ''}`, true);
  panels.halwai.querySelectorAll('.wt').forEach((b) => b.addEventListener('click', () => addToCart(+b.dataset.p, +b.dataset.o)));
  panel('legacy', `<div class="kick">05 · Our promise</div><h2>Ghee, haath <em>aur sabr.</em></h2>
    <p>Every batch starts the same way — pure desi ghee, patient hands and no shortcuts. So the jalebi still crackles and the laddu still melts the way it should.</p>
    <p><b>Featured in Public Local News</b> for our grand opening on Birhana Road.</p>`);
  panel('gift', `<div class="kick">06 · Gifting</div><h2>Har khushi, <em>ek dibba.</em></h2>
    <p>Festival hampers and wedding favours, packed in our maroon-and-gold boxes. The Assortment Box holds our most-loved sweets; the Dry Fruit Collection travels well and keeps longer.</p>
    ${thP ? `<p style="margin-top:14px"><b style="color:var(--gold-light)">${thP.name} · ${rupee(thP.price)}</b> — ${thP.desc}</p>
    <div class="wts">${thP.opts.map((o, k) => `<button class="wt" data-p="${thI}" data-o="${k}">+ ${o.label}</button>`).join('')}</div><div class="added" id="added${thI}"></div>` : ''}
    <p style="margin-top:14px"><b style="color:var(--gold-light)">${BAINA.name} · for weddings</b> — ${BAINA.desc}</p>
    <div class="btns"><a class="btn fill" href="https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent('Namaste! I want a customised Baina box for a wedding. Please share options.')}" target="_blank" rel="noopener">Enquire for Baina box</a>
    <a class="btn" href="https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent('Namaste! I want to enquire about gift boxes.')}" target="_blank" rel="noopener">Other gift boxes</a></div>`, true);
  panels.gift.querySelectorAll('.wt').forEach((b) => b.addEventListener('click', () => addToCart(+b.dataset.p, +b.dataset.o)));
  panel('bill', `<div class="kick">07 · Aapka bill</div><h2>Thakur Ji ne <em>bill bana diya.</em></h2><div id="memo"></div>`);
  panel('visit', `<div class="kick">08 · Milne aaiye</div><h2>Birhana Road pe, <em>aapka intezaar.</em></h2>
    <p class="info">${SHOP.address}<br><b>Open</b> ${SHOP.hours}<br><b>Call</b> <a style="color:inherit" href="tel:+91${SHOP.phones[0].replace(/\s/g, '')}">${SHOP.phones[0]}</a> · <a style="color:inherit" href="tel:+91${SHOP.phones[1].replace(/\s/g, '')}">${SHOP.phones[1]}</a></p>
    <div class="btns"><a class="btn fill" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SHOP.mapsQuery)}" target="_blank" rel="noopener">Show me the way</a>
    <a class="btn" href="${SHOP.instagram}" target="_blank" rel="noopener">Instagram</a><a class="btn" href="../">Main site</a></div>`, true);

  const rail = $('#rail');
  CHAPTERS.forEach(([name, at]) => { const b = document.createElement('button'); b.innerHTML = `<span>${name}</span><i></i>`; b.onclick = () => jumpTo(at + 0.004); rail.appendChild(b); });
  $('#cartBtn').onclick = () => jumpTo(0.825);
  renderMemo(); updateBadge();
}
function jumpTo(p) { const max = document.documentElement.scrollHeight - innerHeight; scrollTo({ top: p * max, behavior: REDUCE ? 'auto' : 'smooth' }); }
function addToCart(pi, oi) {
  const p = PRODUCTS[pi], o = p.opts[oi];
  const name = o.name || (o.variant ? `${o.variant} ${p.name}` : p.name);
  const ex = cart.find((l) => l.name === name);
  if (ex) ex.q += o.q; else cart.push({ name, unit: p.unit, q: o.q, price: o.price ?? p.price });
  saveCart(); renderMemo(); updateBadge();
  const a = $('#added' + pi); a.textContent = `✓ ${o.label} added to your dibba`; clearTimeout(a._t); a._t = setTimeout(() => (a.textContent = ''), 2200);
  const btn = $('#cartBtn'); btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump');
}
const qtyTxt = (l) => (l.unit === 'thali' ? `${l.q} thali${l.q > 1 ? 's' : ''}` : l.unit === 'plate' ? `${l.q} plate${l.q > 1 ? 's' : ''}` : l.unit === 'pc' ? `${l.q} pcs` : l.q >= 1000 ? `${l.q / 1000} kg` : `${l.q} g`);
function renderMemo() {
  const m = $('#memo'); if (!m) return;
  const { known, unknown } = cartTotals();
  if (!cart.length) {
    m.innerHTML = `<div class="memo"><div class="head">${SHOP.name}<small>CASH MEMO · BIRHANA ROAD</small></div><div class="empty">Your dibba is empty.<br>Scroll up to the counter and tap a weight.</div></div>
      <div class="btns"><button class="btn" id="goCounter">Back to the counter</button><a class="btn fill" target="_blank" rel="noopener" href="https://wa.me/${SHOP.whatsapp}">Chat on WhatsApp</a></div>`;
    $('#goCounter').onclick = () => jumpTo(0.174); return;
  }
  const rows = cart.map((l, i) => { const a = lineAmount(l); return `<tr><td>${l.name} · ${qtyTxt(l)}<button class="x" data-i="${i}" aria-label="Remove">×</button></td><td>${a == null ? 'at counter*' : rupee(a)}</td></tr>`; }).join('');
  m.innerHTML = `<div class="memo"><div class="head">${SHOP.name}<small>CASH MEMO · BIRHANA ROAD</small></div><table>${rows}
    <tr class="tot"><td>Total${unknown ? ' (so far)' : ''}</td><td>${rupee(known)}</td></tr></table>
    ${unknown ? `<div class="note">* Price for these is confirmed at the counter / on WhatsApp.</div>` : ''}</div>
    <div class="btns"><a class="btn fill" id="memoSend" target="_blank" rel="noopener" href="${waOrderLink()}">Send order on WhatsApp</a><a class="btn" href="tel:+91${SHOP.phones[0].replace(/\s/g, '')}">Call</a></div>`;
  const send = m.querySelector('#memoSend');
  if (send) send.onclick = () => { if (cart.length) saveOrder({ source: '3D shop', items: cart.map((l) => ({ name: l.name, qty: qtyTxt(l), amount: lineAmount(l) })), total: known, note: unknown ? 'Some items priced at counter' : '' }); };
  m.querySelectorAll('.x').forEach((b) => (b.onclick = () => { cart.splice(+b.dataset.i, 1); saveCart(); renderMemo(); updateBadge(); }));
}
function waOrderLink() {
  const { known, unknown } = cartTotals();
  const lines = cart.map((l) => { const a = lineAmount(l); return `• ${l.name} — ${qtyTxt(l)}${a == null ? '' : ` — ${rupee(a)}`}`; });
  const msg = `Namaste ${SHOP.name}! I'd like to order:\n${lines.join('\n')}\n\nTotal so far: ${rupee(known)}${unknown ? ' (+ items priced at counter)' : ''}\n\n(Sent from the 3D shop on thakurjisweets.com)`;
  return `https://wa.me/${SHOP.whatsapp}?text=${encodeURIComponent(msg)}`;
}
function updateBadge() { $('#cartN').textContent = cart.length; }

/* ═════════════ resize & loop ═════════════ */
let vw = 1, vh = 1, layout = 'side';
function resize() {
  // size from the canvas itself (100lvh), so the phone address bar sliding in/out does not jolt the scene
  const nw = canvas.clientWidth || innerWidth, nh = canvas.clientHeight || innerHeight;
  if (TOUCH && nw === vw && Math.abs(nh - vh) < 140 && vh > 1) return;
  vw = nw; vh = nh;
  renderer.setSize(vw, vh, false);
  camera.aspect = vw / vh;
  const portrait = vw / vh < 0.9;
  const short = !portrait && innerHeight <= 500; // phone held sideways
  layout = portrait || (!short && vw <= 820) ? 'sheet' : short ? 'short' : 'side';
  document.body.dataset.layout = layout;
  camera.fov = portrait ? (vw / vh < 0.6 ? 62 : 54) : 42;
  // keep the subject clear of the text panel: shift the picture right (side panel) or up (bottom sheet)
  if (layout === 'sheet') camera.setViewOffset(vw, vh, 0, vh * (portrait ? 0.2 : 0.14), vw, vh);
  else camera.setViewOffset(vw, vh, -vw * (layout === 'short' ? 0.2 : 0.17), 0, vw, vh);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(() => { vw = 0; resize(); }, 250));

let target = 0, cur = 0, last = performance.now(), mapLoaded = false, prevOn = null;
function readScroll() { const max = document.documentElement.scrollHeight - innerHeight; target = max > 0 ? clamp01(scrollY / max) : 0; }
addEventListener('scroll', readScroll, { passive: true });
window.__jump = (p) => { const max = document.documentElement.scrollHeight - innerHeight; scrollTo(0, p * max); readScroll(); cur = target; };

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
  cur = REDUCE ? target : cur + (target - cur) * Math.min(1, dt * 5.5);
  if (Math.abs(cur - target) < 1e-5) cur = target;
  const p = cur;
  poseAt(p, tmpP, tmpL);
  if (!REDUCE) { tmpP.x += Math.sin(t * 0.6) * 0.012; tmpP.y += Math.sin(t * 0.8) * 0.008; }
  camera.position.copy(tmpP); camera.lookAt(tmpL);

  // hero moments tied to scroll
  W.shutter.position.y = smooth(0.075, 0.13, p) * 3.0;
  const lid = smooth(0.695, 0.735, p); W.gift.hinge.rotation.x = -(1 - lid) * 1.95;
  const rb = smooth(0.735, 0.77, p); W.gift.rib.visible = rb > 0.01; W.gift.r1.scale.set(1, rb, 1); W.gift.r2.scale.set(rb, 1, 1); W.gift.bow.scale.setScalar(Math.max(0.001, smooth(0.755, 0.78, p)));

  // panels
  let on = null;
  for (const s of shots) { if (!s.text) continue; const o = textOpacity(s, p); const el = panels[s.text];
    el.style.opacity = o; el.style.visibility = o > 0.01 ? 'visible' : 'hidden'; el.classList.toggle('on', o > 0.5);
    el.style.transform = layout === 'side' ? `translateY(calc(-50% + ${(1 - o) * 14}px))` : `translateY(${(1 - o) * 14}px)`;
    if (o > 0.5) on = s.text; }
  if (on !== prevOn) { prevOn = on; }
  $('#bar').style.width = (p * 100).toFixed(2) + '%';
  const ci = CHAPTERS.reduce((acc, [, at], i) => (p >= at - 0.03 ? i : acc), 0);
  [...$('#rail').children].forEach((b, i) => b.classList.toggle('on', i === ci));

  for (const f of animated) f(t, dt, p);
  renderer.render(scene, camera);
  tune(now);
  requestAnimationFrame(frame);
}

// adaptive quality: if a device can't hold ~40 fps, lower resolution, then shadows
let tStart = 0, frames = 0, tuned = 0;
function tune(now) {
  if (document.hidden || tuned > 3) return;
  if (!tStart) { tStart = now; frames = 0; return; }
  frames++;
  if (now - tStart < 2500) return;
  const fps = (frames * 1000) / (now - tStart); tStart = now; frames = 0;
  if (fps >= 40) { tuned = 9; return; }
  tuned++;
  if (dpr > 1.01) { dpr = Math.max(1, dpr - 0.3); renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); }
  else if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); }
  else if (dpr > 0.8) { dpr = 0.8; renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); }
}
// if the phone drops the GPU (low memory, app switch), offer a reload instead of a black screen
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('#nogl').style.display = 'flex'; $('#nogl h2').textContent = 'The 3D shop paused to save memory.'; $('#nogl p').textContent = 'Tap below to open it again.'; const a = $('#nogl a'); a.textContent = 'Reload the shop'; a.href = location.href; });
document.addEventListener('visibilitychange', () => { tStart = 0; last = performance.now(); });

/* ═════════════ boot ═════════════ */
function loadImg(src) { return new Promise((res) => { manager.itemStart(src); const i = new Image(); i.onload = () => { manager.itemEnd(src); res(i); }; i.onerror = () => { manager.itemEnd(src); res(null); }; i.src = src; }); }
async function boot() {
  const fontsReady = Promise.race([
    Promise.all(['700 40px "Tiro Devanagari Hindi"', 'italic 600 40px "Cormorant Garamond"', '700 40px "Cormorant Garamond"', '800 20px Manrope', '700 20px Manrope'].map((f) => document.fonts.load(f, 'ठाकुर Thakur'))),
    new Promise((r) => setTimeout(r, 3000)),
  ]);
  const [logo, news, thakurji, chhappan] = await Promise.all([loadImg(IMG + 'logo.jpg'), loadImg(IMG + 'news.jpg'), loadImg(IMG + 'thakurji.jpg'), loadImg(IMG + 'chhappan.jpg'), fontsReady]);
  sky(); lights(); street(); facade(logo); neighbours(); shutter(logo); interior(); shelves(); counter(); bowlsCounter(); halwai(); legacy({ news, thakurji, chhappan }); gifting();
  buildUI(); vw = 0; resize(); readScroll(); cur = target;
  if ('ResizeObserver' in window) new ResizeObserver(() => resize()).observe(canvas);
  // compile shaders before revealing
  renderer.compile(scene, camera);
  requestAnimationFrame(frame);
  setTimeout(() => $('#loader').classList.add('done'), 350);
  window.__ready = true;
}
$('#track').style.height = (MOBILE ? 1900 : 2000) + 'vh';
boot();
