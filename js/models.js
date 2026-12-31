// Mọi hình 3D của game: vật liệu, texture vẽ bằng code, nhân vật, vũ khí, đồ vật.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { A } from './assets.js';
import { K } from './kit.js';
import { makeRig, poseRig, hasRig, onHead, onChest } from './rig.js';
Object.assign(A, K);

export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- hình cơ bản (dùng lại để nhẹ máy) ---------- */
const cache = new Map();
const geo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
export const box = (w, h, d, r = .04) => geo(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
export const ball = r => geo(`s${r}`, () => new THREE.SphereGeometry(r, 18, 14));
export const caps = (r, l) => geo(`c${r},${l}`, () => new THREE.CapsuleGeometry(r, l, 5, 12));
export const cyl = (a, b, h, n = 16) => geo(`y${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
export const cone = (r, h, n = 14) => geo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
const torus = (r, t, arc = Math.PI * 2) => geo(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 8, 24, arc));

export const mat = (color, rough = .75, metal = 0, glow = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: glow || 0, emissiveIntensity: glow ? 1.6 : 0 });

export function put(parent, g, m, x = 0, y = 0, z = 0, s) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
  if (s) o.scale.set(...s);
  parent.add(o); return o;
}

/* ---------- hình dựng bằng Blender: màu và bóng khe nằm sẵn ở đỉnh ---------- */
const raw = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const blend = (name, part) => geo('A' + name + part, () => {
  const d = A[name][part], g = new THREE.BufferGeometry(), p = raw(d.p, Int16Array);
  g.setAttribute('position', new THREE.Float32BufferAttribute(Float32Array.from(p, v => v / 2000), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from(raw(d.n, Int8Array), v => v / 120), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(Float32Array.from(raw(d.c, Uint8Array), v => (v / 255) ** 2.2), 3)); g.setIndex(new THREE.BufferAttribute(raw(d.i, Uint16Array), 1)); return g;
});
const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .1 }), lit = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export const shape = (name, part = 'b') => A[name][part] && blend(name, part), skin = paint, lamp = lit;
export function model(name, m = paint) { const g = new THREE.Group(); if (A[name].b) put(g, blend(name, 'b'), m); if (A[name].g) put(g, blend(name, 'g'), lit).castShadow = false; return g; }

/* ---------- texture vẽ bằng canvas ---------- */
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const grey = v => `rgb(${v | 0},${v * .985 | 0},${v * .96 | 0})`;
function specks(g, w, h, n, a) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = Math.random() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    g.fillRect(Math.random() * w, Math.random() * h, rnd(1, 4), rnd(1, 4));
  }
}
function slab(g, x, y, w, h, v) {
  const p = 3;
  g.fillStyle = grey(v); g.beginPath(); g.roundRect(x + p, y + p, w - p * 2, h - p * 2, 9); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x + 9, y + 6); g.lineTo(x + w - 10, y + 6); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.22)';
  g.beginPath(); g.moveTo(x + 9, y + h - 6); g.lineTo(x + w - 9, y + h - 6); g.stroke();
}
export const tex = {
  floor: canvasTex(1024, 1024, (g, w, h) => {      // 4 x 4 ô
    g.fillStyle = '#5c564f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 256, y = j * 256, k = Math.random(), v = () => rnd(172, 212);
      if (k < .5) slab(g, x, y, 256, 256, v());
      else if (k < .72) { slab(g, x, y, 128, 256, v()); slab(g, x + 128, y, 128, 256, v()); }
      else if (k < .9) { slab(g, x, y, 256, 128, v()); slab(g, x, y + 128, 256, 128, v()); }
      else for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) slab(g, x + a * 128, y + b * 128, 128, 128, v());
      if (Math.random() < .35) {
        g.strokeStyle = 'rgba(40,34,30,.55)'; g.lineWidth = 2.5; g.beginPath();
        let cx = x + rnd(40, 200), cy = y + 12; g.moveTo(cx, cy);
        for (let s = 0; s < 5; s++) g.lineTo(cx += rnd(-26, 26), cy += rnd(16, 40));
        g.stroke();
      }
    }
    specks(g, w, h, 7000, .06);
  }),
  brick: canvasTex(256, 384, (g, w, h) => {
    g.fillStyle = '#4b453f'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 6; r++) for (let i = -1; i < 3; i++) slab(g, i * 128 + (r % 2) * 64, r * 64, 128, 64, rnd(140, 195));
    specks(g, w, h, 1800, .07);
  }),
  top: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a635b'; g.fillRect(0, 0, w, h); slab(g, 0, 0, 256, 256, 196); specks(g, w, h, 1500, .06); }),
  wood: canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 4; i++) {
      g.fillStyle = ['#a8743f', '#9a6836', '#b27d47', '#a06d3a'][i]; g.fillRect(i * 64, 0, 64, h);
      g.fillStyle = '#4b2e16'; g.fillRect(i * 64, 0, 4, h);
      g.strokeStyle = 'rgba(70,40,15,.3)'; g.lineWidth = 2;
      for (let k = 0; k < 5; k++) { const x = i * 64 + rnd(8, 60); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 80, x - 6, 170, x, h); g.stroke(); }
    }
  }),
  glow: canvasTex(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }, false),
};
/* ---------- kết cấu của khu mới, chỉ vẽ khi cần ---------- */
const late = new Map(), blob = (g, x, y, r, c, sx = 1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r * sx, r, rnd(0, 3), 0, 7); g.fill(); };
const wrapDraw = (w, h, x, y, r, f) => { for (const a of [-w, 0, w]) for (const b of [-h, 0, h]) if (x + a > -r && x + a < w + r && y + b > -r && y + b < h + r) f(x + a, y + b); };
const scatter = (g, w, h, n, lo, hi, cols) => { for (let i = 0; i < n; i++) { const r = rnd(lo, hi), c = pick(cols), k = rnd(.7, 1.4); wrapDraw(w, h, rnd(0, w), rnd(0, h), r * 1.5, (x, y) => blob(g, x, y, r, c, k)); } };
const PAINT = {
  grass: [1024, 1024, (g, w, h) => {
    g.fillStyle = '#7d9a55'; g.fillRect(0, 0, w, h); scatter(g, w, h, 70, 40, 120, ['rgba(108,140,72,.5)', 'rgba(142,165,92,.45)', 'rgba(120,150,78,.5)']); for (let i = 0; i < 9; i++) { const x = rnd(0, w), y = rnd(0, h); for (let k = 0; k < 16; k++) { const r = rnd(14, 46), a = rnd(0, 7), e = rnd(0, 60); wrapDraw(w, h, x + Math.cos(a) * e * 1.5, y + Math.sin(a) * e, 80, (p, q) => blob(g, p, q, r, 'rgba(150,124,84,.13)', 1.3)); } }
    for (let i = 0; i < 2600; i++) { const x = rnd(0, w), y = rnd(0, h); g.strokeStyle = pick(['rgba(70,100,45,.55)', 'rgba(170,195,110,.55)', 'rgba(95,130,60,.6)']); g.lineWidth = rnd(1.5, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 6), y - rnd(8, 18)); g.stroke(); }
    scatter(g, w, h, 46, 5, 11, ['#b9b29c', '#a39c88']); specks(g, w, h, 5000, .05);
  }],
  hedge: [256, 384, (g, w, h) => { g.fillStyle = '#4a3a28'; g.fillRect(0, 0, w, h); scatter(g, w, h, 40, 14, 26, ['#5d4a32', '#40301f']); for (let i = 0; i < 420; i++) { const y = rnd(0, h) ** 1.25 % h, r = rnd(9, 19), c = pick(['#5d8a48', '#4c783c', '#6d9c52', '#3f6833']); wrapDraw(w, h, rnd(0, w), y, r, (x, q) => blob(g, x, q, r, c, 1.4)); } specks(g, w, h, 1200, .07); }],
  moss: [256, 256, (g, w, h) => { g.fillStyle = '#688f4c'; g.fillRect(0, 0, w, h); scatter(g, w, h, 90, 10, 30, ['#5d8444', '#76a057', '#83ab60', '#547a3e']); specks(g, w, h, 1500, .06); }],
  ice: [1024, 1024, (g, w, h) => {
    g.fillStyle = '#a9c4da'; g.fillRect(0, 0, w, h); scatter(g, w, h, 60, 50, 130, ['rgba(140,175,205,.45)', 'rgba(200,222,238,.45)', 'rgba(125,160,195,.35)']); for (let i = 0; i < 16; i++) { const x = rnd(0, w), y = rnd(0, h); for (let k = 0; k < 14; k++) { const r = rnd(20, 60), a = rnd(0, 7), e = rnd(0, 90); wrapDraw(w, h, x + Math.cos(a) * e * 1.5, y + Math.sin(a) * e, 100, (p, q) => blob(g, p, q, r, 'rgba(240,248,255,.2)', 1.3)); } }
    for (let i = 0; i < 26; i++) { let x = rnd(0, w), y = rnd(0, h), a = rnd(0, 7); g.strokeStyle = pick(['rgba(255,255,255,.6)', 'rgba(80,120,160,.4)']); g.lineWidth = rnd(2, 4); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { a += rnd(-.6, .6); g.lineTo(x += Math.cos(a) * 34, y += Math.sin(a) * 34); } g.stroke(); } specks(g, w, h, 4000, .05);
  }],
  icewall: [256, 384, (g, w, h) => { g.fillStyle = '#7fa6c6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 34; i++) { const x = rnd(0, w), y = rnd(0, h), c = pick(['#94bad6', '#6b93b6', '#a8cce2', '#5f86a8']), q = Array.from({ length: 5 }, (_, k) => [Math.cos(k * 1.257) * rnd(24, 56), Math.sin(k * 1.257) * rnd(30, 70)]); wrapDraw(w, h, x, y, 80, (a, b) => { g.fillStyle = c; g.beginPath(); q.forEach(p => g.lineTo(a + p[0], b + p[1])); g.closePath(); g.fill(); g.strokeStyle = 'rgba(235,248,255,.4)'; g.lineWidth = 2; g.stroke(); }); } g.fillStyle = 'rgba(245,251,255,.9)'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 16, rnd(8, 34)); specks(g, w, h, 1200, .05); }],
  snow: [256, 256, (g, w, h) => { g.fillStyle = '#e4eef8'; g.fillRect(0, 0, w, h); scatter(g, w, h, 40, 20, 50, ['rgba(255,255,255,.7)', 'rgba(190,210,230,.5)']); specks(g, w, h, 900, .04); }],
  ash: [1024, 1024, (g, w, h) => {
    g.fillStyle = '#6d5a58'; g.fillRect(0, 0, w, h); scatter(g, w, h, 60, 50, 120, ['rgba(88,70,70,.25)', 'rgba(130,106,98,.4)', 'rgba(74,60,64,.2)']);
    for (let i = 0; i < 40; i++) { let x = rnd(0, w), y = rnd(0, h), a = rnd(0, 7); const hot = i < 9, q = [[x, y]]; for (let k = 0; k < 6; k++) { a += rnd(-.8, .8); q.push([x += Math.cos(a) * 30, y += Math.sin(a) * 30]); } for (const [c, l] of hot ? [['rgba(40,20,20,.7)', 11], ['#e0602a', 4]] : [['rgba(36,26,30,.55)', 4]]) { g.strokeStyle = c; g.lineWidth = l; g.lineJoin = 'round'; g.beginPath(); q.forEach(p => g.lineTo(...p)); g.stroke(); } } scatter(g, w, h, 60, 5, 14, ['#574648', '#8a7470']); specks(g, w, h, 6000, .07);
  }],
  rock: [256, 384, (g, w, h) => { g.fillStyle = '#4a3c42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = i * 32, y = rnd(0, 60); g.fillStyle = pick(['#5a4a50', '#52434a', '#665459']); g.fillRect(x + 2, 0, 28, h); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x + 4, 0, 5, h); g.fillStyle = 'rgba(20,12,16,.5)'; for (let k = y; k < h; k += rnd(70, 130)) g.fillRect(x + 2, k, 28, 4); } g.lineWidth = 5; g.strokeStyle = '#ff7a2a'; for (const x of [62, 190]) { g.beginPath(); let a = x, b = 384; g.moveTo(a, b); while (b > 210) g.lineTo(a += rnd(-14, 14), b -= 28); g.stroke(); } specks(g, w, h, 1500, .08); }],
  // Ô sàn đặc biệt, nền trong suốt
  boost: [128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (const y of [0, 64]) { g.beginPath(); [[14, 50], [64, 12], [114, 50], [114, 30 + 38], [64, 32], [14, 68]].forEach(([a, b]) => g.lineTo(a, b + y)); g.closePath(); g.fillStyle = '#7ff4ff'; g.fill(); } }],
  mud: [512, 512, (g, w, h) => { g.fillStyle = '#7a6234'; g.fillRect(0, 0, w, h); scatter(g, w, h, 34, 30, 80, ['rgba(92,72,38,.7)', 'rgba(142,118,62,.55)', 'rgba(110,104,44,.6)']); scatter(g, w, h, 20, 12, 30, ['rgba(150,164,62,.75)', 'rgba(124,142,50,.7)']); for (let i = 0; i < 34; i++) { const r = rnd(5, 15); wrapDraw(w, h, rnd(0, w), rnd(0, h), 20, (x, y) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = 'rgba(176,152,88,.75)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(58,42,20,.8)'; g.stroke(); g.fillStyle = 'rgba(255,248,210,.9)'; g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .24, 0, 7); g.fill(); }); } }],
  web: [256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(245,248,255,.95)'; g.lineCap = 'round'; const n = 9, R = i => 104 + (i * 37 % 20); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; g.lineWidth = 3.4; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a) * R(i), 128 + Math.sin(a) * R(i)); g.stroke(); } for (const k of [.2, .4, .6, .8, .96]) { g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, b = a - 3.1416 / n, r = R(i % n) * k; if (!i) g.moveTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); else g.quadraticCurveTo(128 + Math.cos(b) * r * .84, 128 + Math.sin(b) * r * .84, 128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.stroke(); } }],
  dirt: [512, 512, (g, w, h) => { g.fillStyle = '#b98a58'; g.fillRect(0, 0, w, h); scatter(g, w, h, 60, 20, 60, ['rgba(160,114,70,.5)', 'rgba(208,164,112,.5)']); scatter(g, w, h, 46, 5, 13, ['#cdb491', '#a07a50', '#d8c4a4']); specks(g, w, h, 2600, .07); }],
  plank: [1024, 1024, (g, w, h) => { const n = 8, H = h / n; for (let r = 0; r < n; r++) { let x = -rnd(0, 300); while (x < w) { const l = rnd(280, 460), c = pick(['#8d6238', '#97693d', '#7f5630', '#a0723f']); g.fillStyle = c; g.fillRect(x, r * H, l, H); for (let i = 0; i < 9; i++) { const y = r * H + rnd(8, H - 8); g.strokeStyle = pick(['rgba(60,36,16,.28)', 'rgba(215,165,105,.2)']); g.lineWidth = rnd(1.5, 4); g.beginPath(); g.moveTo(x + 6, y); g.bezierCurveTo(x + l * .3, y + rnd(-9, 9), x + l * .6, y + rnd(-9, 9), x + l - 6, y); g.stroke(); } g.fillStyle = 'rgba(40,22,10,.75)'; g.fillRect(x, r * H, 5, H); for (const q of [18, l - 14]) for (const v of [.25, .75]) { g.beginPath(); g.arc(x + q, r * H + H * v, 5, 0, 7); g.fill(); } x += l; } g.fillStyle = 'rgba(38,20,9,.8)'; g.fillRect(0, r * H, w, 6); } specks(g, w, h, 5000, .05); }],
  char: [256, 256, (g, w, h) => { g.fillStyle = '#5a4a50'; g.fillRect(0, 0, w, h); scatter(g, w, h, 50, 14, 40, ['#64535a', '#4e4047', '#6d5b60']); specks(g, w, h, 1500, .08); }],
  lava: [512, 512, (g, w, h) => { g.fillStyle = '#ff7a18'; g.fillRect(0, 0, w, h); scatter(g, w, h, 40, 30, 80, ['rgba(255,170,50,.7)', 'rgba(255,215,110,.6)', 'rgba(235,80,15,.6)']); scatter(g, w, h, 26, 14, 40, ['rgba(110,26,14,.8)', 'rgba(80,20,14,.8)']); }],
};
export const surface = k => { if (!late.has(k)) late.set(k, tex[k] ?? canvasTex(...PAINT[k])); return late.get(k); };
// Vòng đá khắc dưới chân trùm và ở phòng an toàn, thay cho thảm
export const circleTex = (main, line) => canvasTex(512, 512, g => {
  g.translate(256, 256); g.fillStyle = main; g.beginPath(); g.arc(0, 0, 246, 0, 7); g.fill(); g.strokeStyle = line; for (const [r, l] of [[236, 10], [196, 4], [96, 7]]) { g.lineWidth = l; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  g.fillStyle = line; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * 6.2832); g.translate(0, -216); g.fillRect(-4, -11, 8, 22); g.fillRect(-10, i % 3 * 7 - 9, 20, 5); g.restore(); } g.lineWidth = 6; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 2.0944 + k * Math.PI; g.lineTo(Math.sin(a) * 192, Math.cos(a) * 192); } g.stroke(); }
}, false);
export const rugTex = (main, dark) => canvasTex(512, 384, (g, w, h) => {
  g.fillStyle = dark; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d2a349'; g.fillRect(16, 16, w - 32, h - 32);
  g.fillStyle = main; g.fillRect(24, 24, w - 48, h - 48);
  g.strokeStyle = '#d2a349'; g.lineWidth = 4; g.strokeRect(52, 52, w - 104, h - 104);
  g.fillStyle = '#d2a349';
  for (let x = 76; x < w - 60; x += 45) for (const y of [38, h - 38]) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-6, -6, 12, 12); g.restore(); }
  g.translate(w / 2, h / 2);                       // huy hiệu: thập tự và vòng tròn
  g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 78, 0, 7); g.stroke();
  g.fillRect(-10, -62, 20, 124); g.fillRect(-46, -30, 92, 20);
  g.setTransform(1, 0, 0, 1, 0, 0); specks(g, w, h, 5000, .06);
}, false);
const bannerTex = canvasTex(128, 224, (g, w, h) => {
  g.fillStyle = '#a62f2b'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w / 2, h - 46); g.lineTo(0, h); g.fill();
  g.fillStyle = '#e0b04c'; g.fillRect(0, 0, w, 12); g.fillRect(8, 12, 5, 170); g.fillRect(w - 13, 12, 5, 170);
  g.fillRect(57, 46, 14, 92); g.fillRect(34, 66, 60, 14);
}, false);

// Vết nứt tỏa ra từ tâm và màn sáng của sóng xung kích
export const crackTex = canvasTex(512, 512, g => {      // sàn vỡ: khe nứt to ở tâm, nhọn dần ra ngoài, có vài mảnh vỡ nối giữa các khe
  g.translate(256, 256); const n = 9, ends = [], b = g.createRadialGradient(0, 0, 0, 0, 0, 150); b.addColorStop(0, 'rgba(255,255,255,.75)'); b.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = b; g.fillRect(-256, -256, 512, 512); g.fillStyle = g.strokeStyle = '#fff'; g.lineJoin = 'miter';
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + rnd(-.22, .22), len = rnd(140, 240), P = []; for (let k = 0; k <= 5; k++) { const d = len * k / 5, o = k && k < 5 ? rnd(-13, 13) : 0; P.push([Math.cos(a) * d - Math.sin(a) * o, Math.sin(a) * d + Math.cos(a) * o, 13 * (1 - k / 5)]); } ends.push(P); g.beginPath(); P.forEach(([x, y, w]) => g.lineTo(x - Math.sin(a) * w, y + Math.cos(a) * w)); P.reverse().forEach(([x, y, w]) => g.lineTo(x + Math.sin(a) * w, y - Math.cos(a) * w)); P.reverse(); g.fill(); }
  for (let i = 0; i < n; i++) for (const k of [2, 3]) if (Math.random() < .62) { const p = ends[i][k], r = ends[(i + 1) % n][k]; g.lineWidth = 9 - k * 2; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo((p[0] + r[0]) / 2 * 1.12 + rnd(-8, 8), (p[1] + r[1]) / 2 * 1.12 + rnd(-8, 8)); g.lineTo(r[0], r[1]); g.stroke(); }
}, false);
export const waveTex = canvasTex(8, 128, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.7, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });

/* ---------- vật liệu chung ---------- */
export const M = {
  steel: mat(0xc3cad4, .32, .75), dark: mat(0x3a3d47, .45, .6), gold: mat(0xe2ae45, .35, .7),
  wood: mat(0x8a5a2e, .8), leather: mat(0x5d3b22, .85), bone: mat(0xe8dfc6, .8), black: mat(0x15131a, .9),
  fire: mat(0xff8a2a, .5, 0, 0xff6a10), ice: mat(0x9fe4ff, .2, .1, 0x2b9fe0), rune: mat(0xc45cff, .3, 0, 0x9a2be0),
  crate: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: .8 }), stone: new THREE.MeshStandardMaterial({ map: tex.top, color: 0xaaa3a8, roughness: .9 }),
};

const toys = new Map(), toy = c => { if (!toys.has(c)) toys.set(c, mat(c, .45)); return toys.get(c); }, shines = new Map(), shine = c => { if (!shines.has(c)) shines.set(c, new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); return shines.get(c); };
/* ---------- vũ khí: phía trước là trục -Y của bàn tay ---------- */
export const weaponModel = {
  fist() { },   // tay không: chẳng cầm gì
  hammer(g) {
    put(g, cyl(.04, .04, 1.15), M.wood, 0, -.42); put(g, box(.6, .32, .32, .05), M.dark, 0, -1);
    for (const s of [-1, 1]) put(g, box(.09, .38, .38, .04), M.gold, s * .27, -1);
  },
  bow(g) {
    const t = put(g, torus(.46, .032, Math.PI), M.wood, 0, .1); t.rotation.z = Math.PI; t.scale.y = .62;
    put(g, cyl(.008, .008, .92, 5), M.bone, 0, .1).rotation.z = Math.PI / 2;
    put(g, cyl(.045, .045, .16), M.leather, 0, -.18).rotation.z = Math.PI / 2;
    put(g, cyl(.014, .014, .7, 6), M.bone, 0, -.06); put(g, cone(.045, .12, 6), M.steel, 0, -.44).rotation.x = Math.PI;
  },
  // Bộ dội tường, tia sáng, giật điện
  ball(g) { put(g, ball(.2), toy(0xf0582a), 0, -.2); for (const r of [0, Math.PI / 2]) put(g, torus(.197, .014), M.black, 0, -.2).rotation.y = r; put(g, torus(.197, .02), toy(0xffe6b0), 0, -.2).rotation.x = Math.PI / 2; },
  sawblade(g) {
    put(g, cyl(.3, .3, .05, 24), M.steel, 0, -.3).rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, t = put(g, cone(.075, .17, 4), M.steel, Math.cos(a) * .35, -.3 + Math.sin(a) * .35, 0, [1, 1, .4]); t.rotation.z = a - Math.PI / 2 - .6; }
    put(g, cyl(.13, .13, .09, 18), M.gold, 0, -.3).rotation.x = Math.PI / 2; put(g, cyl(.05, .05, .12, 12), M.dark, 0, -.3).rotation.x = Math.PI / 2; put(g, torus(.23, .014), toy(0xc23a34), 0, -.3, .02);
  },
  mirror(g) {
    put(g, cyl(.035, .045, .34), M.wood, 0, -.02); put(g, ball(.055), M.gold, 0, .17); put(g, ball(.06), M.gold, 0, -.22); put(g, torus(.25, .042), M.gold, 0, -.52); put(g, cyl(.24, .24, .03, 28), shine(0xa8ecff), 0, -.52).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) put(g, box(.045, .3, .04, .015), shine(0xffffff), s * .055 - .02, -.52 + s * .03, 0).rotation.z = -.6; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .75; put(g, ball(.04), M.gold, Math.cos(a) * .3, -.52 + Math.sin(a) * .3); }
  },
  sunray(g) {
    put(g, cyl(.035, .04, 1.1), M.wood, 0, -.28); for (const y of [.26, -.3, -.7]) put(g, cyl(.055, .055, .07), M.gold, 0, y); put(g, ball(.17), shine(0xffd860), 0, -1.02); put(g, torus(.23, .032), M.gold, 0, -1.02);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, l = i % 2 ? .15 : .23; put(g, cone(.05, l, 6), i % 2 ? M.gold : shine(0xff9a28), Math.cos(a) * (.25 + l / 2), -1.02 + Math.sin(a) * (.25 + l / 2)).rotation.z = a - Math.PI / 2; }
  },
  eel(g) {
    const N = 13, X = k => Math.sin(k * 6.5) * .1 * k; for (let i = 0; i <= N; i++) { const k = i / N, r = .045 + Math.sin(Math.min(1, k * 1.15) * Math.PI * .8) * .075; put(g, ball(.1), toy(i % 3 === 1 && i < N - 1 ? 0xffe04a : 0x2f6f8c), X(k), .16 - k * 1.05, 0, [r * 10, r * 12, r * 10]); }
    const x = X(1), y = -.89; put(g, ball(.1), toy(0x3a86a6), x, y - .03, 0, [1.15, 1.5, 1.05]); for (const s of [-1, 1]) { put(g, ball(.035), toy(0xffffff), x + s * .07, y - .05, .075); put(g, ball(.018), M.black, x + s * .075, y - .055, .105); } put(g, box(.13, .02, .05, .008), M.black, x, y - .14, .07);
    for (let i = 2; i < 9; i++) { const k = i / 10; put(g, cone(.05, .12, 4), toy(0xffc83a), X(k), .16 - k * 1.05, -.12, [.5, 1, 1]).rotation.x = -Math.PI / 2; }
  },
  // Vũ khí chỉ có trong vườn
  saber(g) {
    put(g, cyl(.05, .055, .34, 14), M.steel, 0, .02); for (const y of [.13, .04, -.05]) put(g, cyl(.06, .06, .035, 14), M.black, 0, y); put(g, cyl(.075, .06, .07, 14), M.gold, 0, -.17); put(g, box(.03, .07, .05, .01), toy(0xe03a3a), 0, .08, .06);
    put(g, caps(.03, .92), shine(0xeafff0), 0, -.7).castShadow = false; const a = put(g, caps(.08, .94), new THREE.MeshBasicMaterial({ color: 0x1fe85c, transparent: true, opacity: .6, depthWrite: false, toneMapped: false }), 0, -.7); a.castShadow = false;
  },
  ...Object.fromEntries([['jar0', 0xff3a3a], ['jar1', 0xff2a6a, 1], ['jar2', 0x3a8cff], ['jar3', 0x5a5aff, 1], ['jar4', 0x6fe04a], ['jar5', 0xc86bff], ['jar6', 0xff7a1e], ['jar7', 0x7fe8e0], ['jar8', 0xffa8e8], ['jarS'], ['jarB', undefined, 1]].map(([id, c, big]) => [id, g => { const v = hallProp.vial(c, big, c === undefined); v.position.y = big ? -.52 : -.42; g.add(v); }])),
  corn(g) {
    for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const a = (i + r % 2 * .5) / 9 * 6.2832, w = .125 - Math.max(0, r - 4) * .014; put(g, ball(.045), toy((r + i) % 4 ? 0xffcf3a : 0xffe58a), Math.cos(a) * w, -.24 - r * .075, Math.sin(a) * w); } put(g, cyl(.09, .12, .64, 10), toy(0xf0b428), 0, -.54); put(g, cone(.06, .1, 8), toy(0xffcf3a), 0, -.9).rotation.x = Math.PI;
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832, l = put(g, ball(.12), toy(i % 2 ? 0x5fae3c : 0x7cc850), Math.cos(a) * .12, -.2, Math.sin(a) * .12, [.75, 2, .3]); l.rotation.y = -a + Math.PI / 2; } put(g, cyl(.035, .05, .24, 8), toy(0x5a9a38), 0, .06);
  },
  melon(g) { put(g, ball(.27), toy(0x3f9a3a), 0, -.3, 0, [1, 1.08, 1]); for (let i = 0; i < 5; i++) put(g, torus(.27, .016), toy(0x1f5f26), 0, -.3, 0, [1, 1.08, 1]).rotation.y = i / 5 * Math.PI; put(g, cyl(.02, .03, .1, 6), toy(0x8a6a34), 0, .02).rotation.z = .3; },
  duck(g) { const y = toy(0xffd21f); put(g, ball(.19), y, 0, -.34, 0, [1.25, .85, 1]); put(g, ball(.13), y, .13, -.12); put(g, ball(.06), toy(0xff7a1c), .27, -.13, 0, [1.3, .45, 1]); for (const s of [-1, 1]) { put(g, ball(.024), M.black, .2, -.07, s * .085); put(g, ball(.09), toy(0xffbd12), -.04, -.32, s * .17, [1.4, .75, .5]); } put(g, cone(.07, .14, 8), y, -.24, -.27).rotation.z = 1.1; },
  pea(g) {
    put(g, cyl(.03, .045, .5, 8), toy(0x4f9a3a), 0, -.02); for (const s of [-1, 1]) put(g, ball(.1), toy(0x67bb45), s * .11, .1, 0, [1.35, .35, .8]).rotation.z = s * .5; put(g, ball(.19), toy(0x7fd84a), 0, -.42); put(g, cyl(.1, .075, .2, 14), toy(0x7fd84a), 0, -.64); put(g, torus(.1, .03), toy(0x5fb038), 0, -.74).rotation.x = Math.PI / 2; put(g, cyl(.08, .08, .02, 14), M.black, 0, -.745); for (const s of [-1, 1]) put(g, ball(.035), M.black, s * .09, -.5, .15); put(g, ball(.1), toy(0x4f9a3a), 0, -.3, -.17, [.6, 1.3, .5]);
  },
  flail(g) {
    put(g, cyl(.04, .046, .62), M.wood, 0, -.06); for (const y of [.25, -.36]) put(g, cyl(.06, .06, .07), M.gold, 0, y); for (let i = 0; i < 4; i++) put(g, torus(.05, .016), M.steel, 0, -.45 - i * .075).rotation.y = i % 2 * Math.PI / 2;
    put(g, ball(.17), M.steel, 0, -.88); put(g, torus(.172, .022), M.gold, 0, -.88).rotation.x = Math.PI / 2; for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [.7, .7, 0], [-.7, .7, 0], [.7, -.7, 0], [-.7, -.7, 0], [0, .7, .7], [0, -.7, .7], [0, .7, -.7], [0, -.7, -.7]]) { const s = put(g, cone(.045, .13, 6), M.gold, x * .21, -.88 + y * .21, z * .21); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize()); }
  },
  volt(g) {
    put(g, cyl(.042, .05, .4), M.leather, 0, 0); for (const y of [.2, -.2]) put(g, cyl(.065, .065, .06), M.gold, 0, y); const P = [[0, -.22], [.13, -.38], [-.05, -.5], [.14, -.68], [-.03, -.8], [.12, -1], [.02, -1.18]];
    for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], l = Math.hypot(c - a, d - b), w = .075 - i * .008; put(g, box(1, 1, 1, .1), shine(i % 2 ? 0xffd830 : 0xfff2a0), (a + c) / 2, (b + d) / 2, 0, [w, l + .04, w]).rotation.z = Math.atan2(a - c, d - b); }
  },
  storm(g) {
    put(g, cyl(.035, .042, 1.05), M.dark, 0, -.26); for (const y of [.24, -.25, -.62]) put(g, cyl(.055, .055, .06), M.gold, 0, y); put(g, ball(.16), shine(0xfff0a0), 0, -1);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4, h = new THREE.Group(); h.rotation.y = a; h.position.y = -1; put(h, torus(.24, .026, Math.PI * .72), M.gold).rotation.z = -.25; g.add(h); } for (const r of [.5, -.7]) put(g, torus(.2, .012), shine(0xffd830), 0, -1).rotation.set(Math.PI / 2 + r, r * .5, 0);
  },
};
weaponModel.skull = g => { const w = mat(0xf2ead8, .7), p = lamplight(0xd58cff); put(g, cyl(.03, .04, .95, 8), M.wood, 0, .1); put(g, torus(.05, .018), M.gold, 0, .5).rotation.x = Math.PI / 2; put(g, ball(.14), w, 0, .66, 0, [1, .95, 1]); put(g, box(.14, .08, .13, .02), w, 0, .55, .03); for (const s of [-1, 1]) { put(g, ball(.038), p, s * .055, .66, .12).castShadow = false; const h = put(g, cone(.035, .2, 7), M.black, s * .14, .78); h.rotation.z = -s * .5; } };
weaponModel.claw = g => { put(g, box(.2, .09, .1, .03), M.leather, 0, .02); put(g, box(.24, .06, .12, .02), M.gold, 0, -.05); for (const x of [-1, 0, 1]) { put(g, cone(.034, .34, 6), M.steel, x * .078, -.24, .02, [1, 1, .55]).rotation.set(Math.PI + .14, 0, x * .08); } };
const held = { sword: 'w_sword', axe: 'w_axe', dagger: 'w_dagger', great: 'w_great', crossbow: 'w_crossbow', fire: 'w_fire', ice: 'w_ice', staff: 'w_staff', blade: 'w_blade', sbow: 'w_sbow' };   // mẫu KayKit: chỗ cầm ở gốc, mũi hướng lên
for (const id in held) weaponModel[id] = g => { const m = model(held[id]); m.rotation.x = Math.PI; g.add(m); };
weaponModel.dark = weaponModel.great;
for (const id of ['rootbow', 'icescepter', 'fang', 'flame', 'frost', 'venom', 'star', 'thunder', 'totem', 'bomb', 'scepter', 'bonesword', 'spear', 'shuriken', 'flask', 'longbow', 'greatblade', 'ray', 'orbs', 'prism', 'moonblade', 'carrot', 'fish', 'guitar', 'drake', 'phoenix', 'dawn', 'plunger', 'bigplunger', 'lips', 'horse', 'bananas', 'chicken', 'slipper', 'durian', 'book', 'sling', 'broom', 'pan', 'bread', 'wand', 'javelin']) weaponModel[id] = g => { const m = model(id); if (id === 'bomb') m.position.y = -.12; m.scale.setScalar({ horse: 1.4, chicken: 1.4, slipper: 1.25, durian: 1.2, pan: 1.15, sling: 1.2, bananas: 1.15 }[id] ?? 1); if (id === 'horse' || id === 'chicken') m.rotation.y = -Math.PI / 2; g.add(m); };
weaponModel.mistscythe = g => { const i = shine(0xc8f4ff), b = mat(0x8fd0ea, .25, .3, 0x2a7aa0); put(g, cyl(.035, .045, 1.5, 8), M.dark, 0, .15); put(g, torus(.055, .02), M.gold, 0, .72).rotation.x = Math.PI / 2; put(g, ball(.08), i, 0, .92); for (let k = 0; k < 7; k++) { const a = k * .2, o = put(g, box(.2, .2 - k * .024, .05, .01), b, .08 + Math.sin(a) * .62, .98 - (1 - Math.cos(a)) * .62); o.rotation.z = -a; const e = put(g, box(.2, .03, .06, .01), i, .08 + Math.sin(a) * .62 - Math.sin(a) * (.1 - k * .012), .98 - (1 - Math.cos(a)) * .62 - Math.cos(a) * (.1 - k * .012)); e.rotation.z = -a; e.castShadow = false; } };
export function makeWeapon(id) { const g = new THREE.Group(); weaponModel[id](g); return g; }

/* ---------- nhân vật: hình và chuyển động ở rig.js ---------- */
function crown(color = 0xe2ae45, r = .27, tall = .17) { const g = new THREE.Group(), m = mat(color, .35, .7); put(g, cyl(r, r * .92, .1, 8), m); for (let i = 0; i < 8; i++) put(g, cone(.05, tall, 5), m, Math.sin(i * .785) * r * .94, .05 + tall / 2, Math.cos(i * .785) * r * .94); return g; }
const put2 = (u, on, x, y, z, f) => { const g = new THREE.Group(); f(g); const h = new THREE.Group(); h.add(g); on(u, h, x, y, z); }, onHips = (u, o, x, y, z) => { const i = u.at.hips; o.position.set(x, y, z); o.updateMatrix(); o.applyMatrix4(u.mesh.skeleton.boneInverses[i]); u.bones[i].add(o); return o; };
// Ma: tấm khăn bay có tà rách. Khung dơi chỉ để bay, thân dơi bị giấu đi. Mắt và đèn luôn sáng để còn thấy được khi ma đang ẩn
const spook = (u, c, g, lamp) => {
  const m = mat(c, .7), eye = shine(lamp ? 0xffc040 : 0x2a1c4a), glow = shine(lamp ? 0xffc040 : 0x9fe8ff), o = new THREE.Group(); m.side = THREE.DoubleSide; u.mesh.visible = false; u.mats = [m]; u.tone = c; u.glow = g; o.position.y = -.42; u.yaw.add(o);
  const geo = new THREE.LatheGeometry([[.5, 0], [.43, .16], [.38, .4], [.35, .7], [.31, .92], [.21, 1.1], [.09, 1.18], [0, 1.2]].map(p => new THREE.Vector2(...p)), 28), q = geo.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(x, z), k = Math.max(0, 1 - y / .5), w = 1 + Math.sin(a * 6) * .13 * k; q.setXYZ(i, x * w, y + (y < .05 ? Math.sin(a * 5 + 1) * .12 : 0), z * w - k * k * .22); } geo.computeVertexNormals(); put(o, geo, m);
  for (const s of [-1, 1]) { const e = put(o, ball(.07), eye, s * .125, .86, .3, [.9, 1.35, .5]); e.castShadow = false; put(o, ball(.026), glow, s * .125 + .015, .9, .345).castShadow = false; const a = put(o, ball(.11), m, s * .4, .62, .16, [1.5, .75, .85]); a.rotation.set(0, -s * .7, s * .35); }
  if (!lamp) put(o, ball(.07), eye, 0, .68, .325, [.9, 1.3, .5]).castShadow = false; else { const h = put(o, cone(.4, .55, 14), m, 0, 1.12, -.05); h.rotation.x = -.18; const l = new THREE.Group(); l.position.set(.56, .5, .3); o.add(l); put(l, torus(.07, .014), M.dark, 0, .2, 0); put(l, box(.2, .04, .2, .01), M.dark, 0, .12, 0); put(l, box(.2, .04, .2, .01), M.dark, 0, -.13, 0); put(l, box(.14, .22, .14, .03), glow).castShadow = false; }
};
const DRESS = {
  ghost(u) { spook(u, 0xf0f4ff, 0x3a4a80); },
  lampghost(u) { spook(u, 0x6f5cc0, 0x2c1470, true); },
  pumpkin(u) { const h = new THREE.Group(), o = toy(0xf08a1e), f = shine(0xffe060); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(h, ball(.27), o, Math.sin(a) * .24, 0, Math.cos(a) * .24, [.8, 1.25, .8]); } put(h, cyl(.04, .07, .2, 7), toy(0x4f8a2a), 0, .38, 0).rotation.z = .25; for (const s of [-1, 1]) { const e = put(h, cone(.09, .13, 3), f, s * .16, .09, .43, [1, 1, .4]); e.castShadow = false; } for (let i = 0; i < 5; i++) put(h, box(.085, .07, .05, .01), f, (i - 2) * .085, -.12 - (i % 2 ? .045 : 0) + Math.abs(i - 2) * .025, .46 - Math.abs(i - 2) * .025).castShadow = false; onHead(u, h, 0, 1.18, 0); },
  farmer(u) { const h = hallProp.hat(); h.rotation.x = -.22; h.scale.setScalar(.8); onHead(u, h, 0, 1.56, -.05); const b = new THREE.Group(), m = mat(0xf2ece0, .95); for (const [x, y, z, r] of [[0, 0, 0, .13], [-.1, .03, -.02, .1], [.1, .03, -.02, .1], [0, -.1, -.01, .1]]) put(b, ball(r), m, x, y, z, [1, 1, .6]); onHead(u, b, 0, 1.0, .33); },
  paladin(u) {                                       // cánh vàng trên mũ, vai giáp vàng, khiên mặt trời sau lưng
    const w = toy(0xfff6dc); for (const s of [-1, 1]) { const h = new THREE.Group(); for (let i = 0; i < 3; i++) put(h, ball(.1), i ? w : M.gold, s * i * .035, i * .085, -i * .05, [.34, 1.5 - i * .15, .75]).rotation.set(-.5, 0, -s * (.35 + i * .16)); onHead(u, h, s * .37, 1.3, -.04); }
    const c = new THREE.Group(); for (let i = 0; i < 6; i++) put(c, ball(.1), M.gold, 0, Math.sin(i / 5 * Math.PI) * .09, .24 - i * .11, [.5, 1.05, .9]); onHead(u, c, 0, 1.6, -.04);
    for (const s of [-1, 1]) { const h = new THREE.Group(); put(h, ball(.15), M.gold, 0, 0, 0, [1, .72, 1.05]); put(h, ball(.11), w, s * .02, .05, 0, [.95, .7, 1]); onChest(u, h, s * .27, .8, 0); }
    const b = new THREE.Group(); put(b, cyl(.4, .4, .06, 28), w).rotation.x = Math.PI / 2; put(b, torus(.4, .05), M.gold); put(b, ball(.12), M.gold, 0, 0, -.04, [1, 1, .6]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = put(b, cone(.045, .15, 4), M.gold, Math.cos(a) * .21, Math.sin(a) * .21, -.035, [1, 1, .5]); r.rotation.z = a - Math.PI / 2; } b.rotation.x = .12; b.scale.setScalar(.82); onChest(u, b, 0, .56, -.32);
  },
  assassin(u, o) {                                    // khăn che mặt, mắt vàng sáng, hai chuôi dao sau lưng
    const c = toy(o.mask ?? 0x15131c), a = toy(o.trim ?? 0x8a1f2c), y = shine(o.eye ?? 0xffd21a); put2(u, onHead, 0, .93, .2, g => put(g, ball(.3), c, 0, 0, 0, [1.02, .56, .86])); for (const s of [-1, 1]) put2(u, onHead, s * .165, 1.2, .385, g => { put(g, ball(.075), y, 0, 0, 0, [1.25, .62, .5]).rotation.z = s * .3; });
    put2(u, onChest, 0, .78, .02, g => { put(g, torus(.23, .075), a).rotation.x = Math.PI / 2; for (const s of [0, 1]) put(g, box(.13, .42, .04, .02), a, .06 + s * .12, -.12 - s * .04, -.27).rotation.set(.35, 0, -.25 - s * .25); });
    for (const s of [-1, 1]) put2(u, onChest, s * .1, .62, -.28, g => { g.rotation.z = s * .7; put(g, cyl(.035, .035, .26), M.leather, 0, .4); put(g, ball(.055), M.gold, 0, .55); put(g, box(.2, .05, .06, .015), M.gold, 0, .27); put(g, box(.09, .5, .05, .02), M.dark, 0, 0); });
  },
  elf(u, o) {                                         // tai nhọn, khăn quàng xanh, vòng lá, ống tên
    const f = toy(o.scarf ?? 0x3fae4a), f2 = toy(o.scarf2 ?? 0x2f8a3c), sk = toy(o.ear ?? 0xf6c49c); for (const s of [-1, 1]) put2(u, onHead, s * .4, 1.06, .02, g => { put(g, cone(.095, .46, 8), sk, s * .15, .07, 0, [1, 1, .55]).rotation.z = -s * 1.2; });
    put2(u, onChest, 0, .78, .02, g => { put(g, torus(.25, .095), f).rotation.x = Math.PI / 2; for (const s of [0, 1]) put(g, box(.16, .5, .05, .02), s ? f2 : f, -.04 + s * .15, -.18 - s * .05, -.3).rotation.set(.3, 0, -.12 - s * .22); });
    put2(u, onHead, 0, 1.3, 0, g => { for (let i = 0; i < 9; i++) { const q = (i - 4) * .33; put(g, ball(.075), i % 2 ? f : f2, Math.sin(q) * .42, .02 + Math.cos(q) * .03, Math.cos(q) * .41, [.55, 1.15, .4]).rotation.set(0, q, (i - 4) * .22); } put(g, ball(.05), shine(o.gem ?? 0xfff0a0), 0, .05, .45); });
    put2(u, onChest, -.12, .6, -.3, g => { g.rotation.z = .5; put(g, cyl(.1, .08, .5, 10), M.leather); for (const [x, z] of [[-.04, 0], [.04, .03], [0, -.04]]) { put(g, cyl(.012, .012, .3, 5), M.wood ?? M.leather, x, .32, z); put(g, cone(.04, .12, 4), f, x, .46, z); } });
  },
  wolfman(u, o) {                                     // mõm, tai, bờm, đuôi, vuốt
    const a = toy(o.fur ?? 0x8a5a34), b = toy(o.fur2 ?? 0x5e3a20), w = toy(o.belly ?? 0xd8b48a), k = toy(0x1c1614), e = shine(o.eye ?? 0xffc81e);
    put2(u, onHead, 0, 1.02, .34, g => { put(g, ball(.19), w, 0, -.06, .06, [1, .72, 1.25]); put(g, ball(.12), a, 0, .03, .02, [1, .7, 1.5]); put(g, ball(.062), k, 0, .03, .28, [1.2, .8, .8]); for (const s of [-1, 1]) put(g, cone(.024, .085, 5), M.bone, s * .085, -.15, .2).rotation.x = Math.PI; });
    for (const s of [-1, 1]) { put2(u, onHead, s * .27, 1.5, -.02, g => { g.rotation.z = -s * .28; put(g, cone(.15, .42, 4), b, 0, .1, 0, [1, 1, .6]); put(g, cone(.085, .28, 4), w, 0, .08, .05, [1, 1, .5]); }); put2(u, onHead, s * .16, 1.17, .39, g => { put(g, ball(.055), e, 0, 0, 0, [1.25, .75, .5]).rotation.z = s * .35; put(g, box(.17, .05, .06, .02), b, 0, .075, .01).rotation.z = s * .4; }); put2(u, onHead, s * .38, .98, .06, g => { for (let i = 0; i < 3; i++) put(g, cone(.1, .3, 5), i % 2 ? a : b, s * .06, .1 - i * .13, -i * .04, [1, 1, .7]).rotation.z = -s * (1.5 + i * .35); }); }
    put2(u, onChest, 0, .74, .2, g => { for (const [x, y, r] of [[0, .02, .13], [-.12, .05, .1], [.12, .05, .1], [0, -.12, .1]]) put(g, ball(r), w, x, y, 0, [1, 1.1, .7]); });
    put2(u, onHips, 0, .38, -.24, g => { for (let i = 0; i < 6; i++) put(g, ball(.075 + Math.sin(i / 5 * 2.6) * .07), i > 4 ? w : i % 2 ? a : b, 0, i * i * .022 - .02, -.08 - i * .1); });
    for (const s of ['l', 'r']) { const i = u.at['handslot.' + s] ?? u.at['hand.' + s]; if (i === undefined) continue; const g = new THREE.Group(); for (const x of [-1, 0, 1]) put(g, cone(.026, .16, 5), M.bone, x * .055, 0, .13).rotation.x = Math.PI / 2; u.bones[i].add(g); }
  },
  necro(u, o) {                                       // sừng cong, mắt tím sáng, vai đầu lâu, viên đá hồn trước ngực
    const e = shine(o.eye ?? 0xd06aff), t = toy(o.trim ?? 0x2a1440), hb = o.horn ? toy(o.horn) : M.bone; for (const s of [-1, 1]) { put2(u, onHead, s * .33, 1.42, .02, g => { [[0, 0, .1, .26, -1.05], [.15, .1, .078, .25, -.45], [.2, .28, .052, .26, .2]].forEach(([x, y, r, l, q]) => { put(g, cone(r, l + .06, 9), hb, s * x, y, 0).rotation.z = s * q; }); });
      put2(u, onHead, s * .165, 1.2, .385, g => { put(g, ball(.075), e, 0, 0, 0, [1.2, .7, .5]).rotation.z = s * .3; }); put2(u, onChest, s * .3, .82, 0, g => { put(g, ball(.13), M.bone, 0, 0, 0, [1, .95, 1]); put(g, box(.13, .07, .09, .02), M.bone, 0, -.1, .06); for (const x of [-1, 1]) put(g, ball(.034), t, x * .048, 0, .115); }); }
    put2(u, onChest, 0, .62, .27, g => { put(g, ball(.075), e, 0, 0, 0, [.8, 1.2, .6]); put(g, torus(.1, .02), M.gold); }); put2(u, onChest, 0, .5, -.27, g => { for (let i = -2; i < 3; i++) put(g, cone(.1, .72 - Math.abs(i) * .1, 4), t, i * .11, -.04, -Math.abs(i) * -.02, [1, 1, .4]).rotation.x = Math.PI; });
  },
  boss(u) { for (const s of [-1, 1]) { const h = new THREE.Group(); put(h, cone(.1, .5, 8), M.bone).rotation.z = -s * .7; onHead(u, h, s * .42, 1.36, 0); } onHead(u, crown(0xe2ae45, .3), 0, 1.6, 0); },
  skelking(u) { onHead(u, crown(0xe2ae45, .27, .2), 0, 1.56, 0); }, gobking(u) { onHead(u, crown(0xe2ae45, .34, .16), 0, 1.3, 0); },
  queen(u) { onHead(u, crown(0xbfeaff, .3, .34), 0, 1.4, 0); }, treant(u) { onHead(u, crown(0xe2ae45, .3, .2), 0, 2.02, 0); },
};
// Lồng sắt nhốt nhân vật chưa mua, tủ đồ, và bàn tay ma của thầy gọi hồn
export function cage() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x77717f, metalness: .75, roughness: .35 }), R = .74; for (const y of [.06, 1.02, 2]) put(g, torus(R, y === 1.02 ? .022 : .045), m, 0, y).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .26; put(g, cyl(.022, .022, 1.94, 6), m, Math.sin(a) * R, 1.03, Math.cos(a) * R); put(g, box(.035, .035, .74, .01), m, Math.sin(a) * R / 2, 2.09, Math.cos(a) * R / 2).rotation.set(.24, a, 0, 'YXZ'); } put(g, ball(.1), M.gold, 0, 2.22);
  put(g, box(.24, .2, .1, .03), M.gold, 0, .62, R + .06); put(g, torus(.075, .022, Math.PI), m, 0, .72, R + .06); put(g, ball(.032), M.dark, 0, .63, R + .115); return g;
}
export function closet() {
  const g = new THREE.Group(), w = toy(0x7a4a2a), d = toy(0x5c3620), k = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, metalness: .8, roughness: .12, emissive: 0x4a78a8, emissiveIntensity: .5 }); put(g, box(1.3, 1.75, .6, .05), d, 0, .9); put(g, box(1.46, .14, .72, .04), w, 0, 1.82); put(g, box(1.46, .14, .72, .04), w, 0, .08);
  for (const s of [-1, 1]) { put(g, box(.6, 1.5, .07, .03), w, s * .32, .95, .31); put(g, ball(.045), M.gold, s * .08, .95, .37); put(g, ball(.09), M.gold, s * .68, 1.94, .1); } put(g, box(.4, 1.12, .04, .02), k, -.32, 1, .35); put(g, box(.4, .5, .04, .02), toy(0xb8323a), .32, 1.2, .35); put(g, ball(.07), shine(0xffe08a), .32, 1.2, .38); return g;
}
export function wraith(c = 0xb060ff) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, depthWrite: false }), l = new THREE.MeshBasicMaterial({ color: 0xf0dcff, transparent: true, opacity: .9, depthWrite: false }); put(g, cone(.26, .9, 9), m, 0, .42).rotation.x = Math.PI; put(g, ball(.3), m, 0, 1, 0, [1, 1.05, .5]); g.tips = [];
  for (const [x, y, z, n] of [[-.24, 1.18, .22, .4], [-.09, 1.27, .06, .47], [.08, 1.27, -.06, .45], [.23, 1.16, -.22, .37], [-.33, .94, .75, .3]]) { const f = new THREE.Group(); f.position.set(x, y, 0); f.rotation.z = z; g.add(f); put(f, cyl(.05, .07, n, 7), m, 0, n / 2); put(f, cone(.055, .2, 6), l, 0, n + .06); g.tips.push(f); } g.mats = [m, l]; return g;
}
/* Trang phục: mỗi nhân vật hai bộ, chỉ đổi màu và phụ kiện. dye: nhuộm theo nhóm màu trong rig.js */
const plume = (u, c) => put2(u, onHead, 0, 1.6, -.04, g => { for (let i = 0; i < 6; i++) put(g, ball(.1), toy(c), 0, Math.sin(i / 5 * Math.PI) * .11, .22 - i * .12, [.5, 1.15, .95]); });
export const WEAR = {
  hero: [{ n: 'Hắc kỵ sĩ', dye: { grey: 0x34323e, leather: 0x8a1f22 }, add(u) { plume(u, 0xc8202a); for (const s of [-1, 1]) put2(u, onHead, s * .36, 1.38, 0, g => { put(g, cone(.08, .34, 7), toy(0x8a1f22), 0, .06).rotation.z = -s * .8; }); } }, { n: 'Kỵ sĩ hoàng kim', dye: { grey: 0xe0a832, leather: 0x2c4a9a }, add(u) { plume(u, 0xf4f2ff); } }],
  wizard: [{ n: 'Pháp sư băng', dye: { violet: 0x4aa0d8, leather: 0xdfeefa }, add(u) { put2(u, onHead, 0, 1.62, .3, g => { for (const [x, l, r] of [[-.16, .24, .35], [0, .36, 0], [.16, .24, -.35]]) put(g, cone(.06, l, 5), shine(0xbfeaff), x, l / 2, 0).rotation.z = r; }); } }, { n: 'Pháp sư lửa', dye: { violet: 0xb8351c, leather: 0x4a1a14 }, add(u) { put2(u, onHead, 0, 1.62, .3, g => { for (const [x, y, r] of [[0, .1, .12], [-.12, .04, .08], [.12, .04, .08], [0, .24, .07]]) put(g, ball(r), shine(y > .2 ? 0xffe070 : 0xff8a20), x, y, 0, [.8, 1.4, .8]); }); } }],
  rogue: [{ n: 'Thợ săn đêm', dye: { green: 0x2c3f78, hair: 0x23232e, leather: 0x3a3440 }, add(u) { put2(u, onHead, .3, 1.42, -.05, g => { put(g, ball(.1), toy(0x7fb4ff), 0, .12, 0, [.35, 2.4, .9]).rotation.set(-.5, 0, -.4); }); put2(u, onChest, 0, .78, 0, g => { put(g, torus(.26, .07), toy(0x1a2038)).rotation.x = Math.PI / 2; }); } }, { n: 'Cướp biển', dye: { green: 0xe8e0d0, hair: 0x3a2418, leather: 0x2c2622 }, add(u) { put2(u, onHead, 0, 1.28, 0, g => { const r = toy(0xc8282a); put(g, new THREE.SphereGeometry(.47, 20, 10, 0, Math.PI * 2, 0, Math.PI * .5), r, 0, 0, -.02, [1, .92, 1]); put(g, torus(.455, .05), r).rotation.x = Math.PI / 2; put(g, ball(.09), r, .42, -.02, -.14); put(g, cone(.09, .3, 5), r, .5, -.14, -.2).rotation.z = 2.6; }); put2(u, onHead, .165, 1.19, .37, g => { put(g, ball(.1), toy(0x17141a), 0, 0, 0, [1.1, 1, .35]); }); } }],
  priest: [{ n: 'Sứ giả trời xanh', dye: { light: 0x8cc6ee, gold: 0xf0f4fa, leather: 0x4a6a9a }, add(u) { put2(u, onHead, 0, 1.86, -.05, g => { put(g, torus(.3, .035), shine(0xffe890)).rotation.x = Math.PI / 2 - .2; }); } }, { n: 'Nữ tu hoa hồng', dye: { light: 0xf2a6c0, gold: 0xb84a78, leather: 0x8a4a5a }, add(u) { put2(u, onHead, .3, 1.42, .2, g => { for (let i = 0; i < 5; i++) put(g, ball(.075), toy(0xfff4f8), Math.cos(i * 1.257) * .085, Math.sin(i * 1.257) * .085, 0, [1, 1, .5]); put(g, ball(.055), shine(0xffd84a), 0, 0, .03); }); } }],
  paladin: [{ n: 'Hiệp sĩ trăng', dye: { grey: 0xa8b8dc, leather: 0x2a3468 }, robe: 0x2f3f8a, add(u) { put2(u, onHead, 0, 1.5, .4, g => { put(g, torus(.13, .035, Math.PI * 1.25), shine(0xe8f0ff)).rotation.z = Math.PI * .87; }); } }, { n: 'Hiệp sĩ hồng ngọc', dye: { grey: 0x4a4450, leather: 0xc89a30 }, robe: 0x9a1c30, add(u) { put2(u, onHead, 0, 1.42, .43, g => { put(g, ball(.075), shine(0xff3a50), 0, 0, 0, [.8, 1.2, .5]); put(g, torus(.095, .02), M.gold); }); } }],
  assassin: [{ n: 'Huyết ảnh', dye: { light: 0x7a1420, leather: 0x241c22, gold: 0x241c22 }, mask: 0x241216, trim: 0x1c1a22, eye: 0xffffff }, { n: 'Bạch ảnh', dye: { light: 0xe6eaf4, leather: 0x6a7290, gold: 0x3a62b8 }, mask: 0x3a62b8, trim: 0x3a62b8, eye: 0x7fe4ff }],
  elf: [{ n: 'Tiên mùa thu', dye: { hair: 0xd8481c, green: 0x7a4a26, leather: 0x5a3420 }, scarf: 0xf08a24, scarf2: 0xd05a1c, gem: 0xff7a3a }, { n: 'Tiên tuyết', dye: { hair: 0xe4f0ff, green: 0x6aa8dc, leather: 0x6a7ea8, skin: 0xe4d4e8 }, ear: 0xe4d4e8, scarf: 0xf4f8ff, scarf2: 0xb8d8f4, gem: 0x7fd8ff }],
  wolfman: [{ n: 'Sói tuyết', dye: { skin: 0xe4eaf4, hair: 0xc4d0e4, green: 0xe4eaf4, leather: 0x4a6aa8 }, fur: 0xe4eaf4, fur2: 0xb4c2dc, belly: 0xffffff, eye: 0x5ac8ff }, { n: 'Sói đen', dye: { skin: 0x34303c, hair: 0x221f2a, green: 0x34303c, leather: 0x8a1f28 }, fur: 0x34303c, fur2: 0x1c1a24, belly: 0x6a6474, eye: 0xff3a2a }],
  necro: [{ n: 'Thầy gọi hồn xanh', dye: { light: 0x1f6a44, gold: 0x123a28, leather: 0x2a3a2c, skin: 0xa8c4a0 }, trim: 0x0f3020, eye: 0x7dff5a }, { n: 'Chúa tể xương', dye: { light: 0xe8e2d4, gold: 0x3a3038, leather: 0x4a3c40, skin: 0xc8c0bc }, trim: 0x5a1420, eye: 0xff4a3a, horn: 0x5a1420 }],
};
const DYE = { assassin: { light: 0x26232f, gold: 0x3a3646, leather: 0x34303c, skin: 0xd8a888 }, elf: { hair: 0xf6cc4c, green: 0xe6dcc0, leather: 0x8a5a38 }, wolfman: { skin: 0x9a6a40, hair: 0x6e4426, green: 0x8a5a34, leather: 0x3e4f78 }, necro: { light: 0x5c2c92, gold: 0x3a1c60, leather: 0x3a2a48, skin: 0xb9c2b4 }, golem: { stone: 0x98a4a6, moss: 0x5f8f3c }, golemhorse: { stone: 0xa39c90, moss: 0x5f8f3c }, golembeast: { stone: 0x7f8a92, moss: 0x4f8248 }, mistdragon: { stone: 0xa9d6ea } };
const SKIN = { golem: ['yeti'], golemhorse: ['stag'], golembeast: ['bull'], mistdragon: ['dragon'], assassin: ['priest'], elf: ['rogue'], wolfman: ['rogue'], necro: ['priest'], slimelet: ['slime'], paladin: ['hero', 0xe8e2d0, 0xf4ead0], farmer: ['rogue', 0x8a5a30, 0x5f86b8],
  el1: ['yeti'], el2: ['imp'], el3: ['brute'], el4: ['salam'], el5: ['skelking'], el6: ['boss'], el7: ['treant'], el8: ['shaman'], el9: ['gobking'], el10: ['queen'], el11: ['slime'], oldshroom: ['shroom'], ghost: ['bat'], lampghost: ['bat'], pumpkin: ['skeleton'] };   // tinh anh: mỗi loại một thân hình riêng   // mượn khung của mẫu khác, kèm màu vải
export function makeUnit(kind, weapon, scale = 1, tint) {   // tint: màu riêng của từng người chơi
  const [base, no] = kind.split('#'); kind = base; const o = WEAR[kind]?.[no - 1] ?? {}, [rig, cloth, robe] = SKIN[kind] ?? [kind], u = makeRig(rig, scale, tint?.cape ?? cloth, o.robe ?? robe, o.dye ? { ...DYE[kind], ...o.dye } : DYE[kind]); if (weapon) { u.hand.add(makeWeapon(weapon)); u.gun = weapon; } DRESS[kind]?.(u, o); o.add?.(u); if (kind === 'mistdragon') u.glow = 0x1c5a80; if (kind === 'oldshroom') { u.mesh.geometry.computeBoundingBox(); eliteLook(u, 12); } return u;
}
// Ngoại hình riêng của từng loại tinh anh: màu da, và đồ mọc ra từ đầu với thân. Trả về các khối để giấu khi tàng hình
const TONE = [0, [0xff8f7a, 0x5a0c04], [0xa8ff90, 0x145a08], [0x8fc4ff, 0x0a2c60], [0x7a54a0, 0x44089a], [0xe4f0ff, 0x3a4a60], [0x6cc8be, 0x06443e], [0xff96dc, 0x6a0c54], [0xdcb488, 0x4a2600], [0xdcff66, 0x3c5400], [0xfff0c0, 0x6a4a08], [0x9ed85a, 0x1c4a08], [0xd8b48c, 0x3a2008]];
export function eliteLook(u, el) {
  const inv = u.mesh.skeleton.boneInverses, at = i => new THREE.Vector3().setFromMatrixPosition(inv[i].clone().invert()), hi = u.at.head ?? u.at.Head, bi = u.at.chest ?? u.at.Abdomen ?? u.at.Torso ?? u.at.Body ?? hi, H = at(hi), blob = u.at.Head2 !== undefined, out = [];
  const bb = u.mesh.geometry.boundingBox, top = Math.min(bb.max.y, H.y + (blob ? .85 : .6)), w = blob ? .42 : .33, mid = blob ? .5 : (H.y + top) / 2, by = blob ? .42 : H.y * .74, back = H.z * .2 - (blob ? .4 : .3), [c, g] = TONE[el];
  const on = (i, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); o.updateMatrix(); o.applyMatrix4(inv[i]); u.bones[i].add(o); out.push(o); return o; }, head = (x, y, z) => on(hi, x, y, H.z + z), body = (x, y, z) => on(bi, x, y, z);
  u.tone = c; u.glow = g; for (const m of u.mats) m.color.setHex(c);
  const wing = (m, m2, n, L) => { u.wings = [-1, 1].map(s => { const o = body(s * .1, by + .12, back), h = new THREE.Group(); o.add(h); for (let i = 0; i < n; i++) { const a = .95 - i * .42, l = L * (1 - i * .16), f = put(h, ball(.12), i % 2 ? m2 : m, s * Math.cos(a) * l * .55, Math.sin(a) * l * .55, -.04 - i * .02, [l * 4.4, .95, .32]); f.rotation.z = s * a; } return h; }); };
  if (el === 1) {
    for (const s of [-1, 1]) { const h = head(s * w * .8, mid + .12, 0); [[0, 0, .11, .24, -1.25], [.16, .1, .085, .24, -.6], [.24, .29, .06, .26, -.05]].forEach(([x, y, r, l, a], i) => { put(h, cone(r, l + .06, 9), i > 1 ? shine(0xff5a2a) : M.bone, s * x, y, 0).rotation.z = s * a; }); const p = body(s * (w + .08), by + .12, 0); put(p, ball(.19), M.dark, 0, 0, 0, [1, .75, 1]); for (const [x, y, z] of [[.6, .5, 0], [0, 1, .3], [0, 1, -.4]]) { const k = put(p, cone(.05, .24, 7), toy(0xff4a30), s * x * .2, y * .17, z * .2); k.rotation.set(z, 0, -s * x); } }
  }
  if (el === 2) { wing(toy(0x9cff6a), toy(0xe8ffd0), 3, .62); const h = head(0, top - .02, -.05); for (let i = 0; i < 3; i++) put(h, cone(.06, .34 - i * .06, 6), toy(0x5fe03a), 0, .06 - i * .07, -.06 - i * .13).rotation.x = -.9 - i * .2; }
  if (el === 3) {
    const b = toy(0x2f7fe0), t = M.steel; for (const s of [-1, 1]) { const p = body(s * (w + .3), by - .02, .16); p.rotation.y; const q = new THREE.Group(); q.rotation.y = s * .75; p.add(q); put(q, box(.46, .5, .07, .03), b, 0, .1, 0); const k = put(q, cone(.325, .34, 4), b, 0, -.3, 0, [1, 1, .15]); k.rotation.set(Math.PI, 0, 0); put(q, box(.09, .72, .05, .02), t, 0, 0, .04); put(q, box(.46, .09, .05, .02), t, 0, .12, .04); put(q, ball(.08), M.gold, 0, .12, .07); }
    const h = head(0, mid + .1, 0); put(h, new THREE.SphereGeometry(w + .1, 16, 8, 0, Math.PI * 2, 0, Math.PI * .42), t, 0, 0, -.03).rotation.x = -.15; for (let i = 0; i < 5; i++) put(h, ball(.09), b, 0, w + .1 - Math.abs(i - 1.5) * .05, .2 - i * .13, [.6, 1.5, 1]);
  }
  if (el === 4) { const m = toy(0x2a1040), n = shine(0xb04aff); const o = body(0, by, back); [[0, .28, .5, 0], [-.24, .16, .42, .6], [.24, .16, .42, -.6], [-.2, -.1, .32, 1], [.2, -.1, .32, -1]].forEach(([x, y, l, a]) => { const q = new THREE.Group(); q.position.set(x, y, 0); q.rotation.set(-.75, 0, a); o.add(q); put(q, cone(.1, l, 5), m, 0, l / 2); put(q, cone(.045, l * .4, 5), n, 0, l * .92); }); for (const s of [-1, 0, 1]) { const h = head(s * w * .6, top - .06, -.08); const k = put(h, cone(.075, .36, 5), s ? m : n, 0, .12); k.rotation.set(-.35, 0, -s * .5); } }
  if (el === 5) { const m = new THREE.MeshStandardMaterial({ color: 0xf4faff, metalness: .55, roughness: .08, emissive: 0x7aa8d8, emissiveIntensity: .5 }), f = toy(0x5a9ae0); const pane = (o, k, x, y, z, ry = 0, rx = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.set(rx, ry, Math.PI / 4); q.rotation.order = 'YXZ'; q.scale.setScalar(k); o.add(q); put(q, box(.36, .36, .04, .01), f); put(q, box(.29, .29, .06, .01), m); }; for (const s of [-1, 1]) { const p = body(s * (w + .1), by + .1, 0); pane(p, .95, 0, 0, .05, s * 1.1, -.4); } pane(head(0, top - .08, 0), 1, 0, .06, w * .55, 0, -.55); pane(body(0, by, back), 1.35, 0, .05, -.06, Math.PI); }
  if (el === 6) { const m = toy(0x176a66), d = toy(0x0d4240), h = head(0, mid + .05, -.05); const c1 = put(h, new THREE.SphereGeometry(w + .13, 16, 10, 0, Math.PI * 2, 0, Math.PI * .52), m, 0, -.02, -.03, [1, 1.08, 1.08]); c1.rotation.x = -.3; put(h, cone(.13, .4, 9), m, 0, w * .75, -w * .85).rotation.x = -1.15; const b = body(0, by - .12, back - .02); put(b, cone(w + .12, .95, 12), d, 0, .02, .1, [1, 1, .5]).rotation.x = .1; for (const s of [-1, 1]) put(h, ball(.05), shine(0x7dfff0), s * .12, -.02, w + .08); }
  if (el === 7) { const m = toy(0xd83aa8), t = shine(0x5ab4ff); for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, o = body(s * .12, by + .06 - k * .1, back + .04); for (let j = 0; j < 7; j++) put(o, ball(.085 - j * .008), j === 6 ? t : m, s * j * .135, [.09, -.02, -.12][k] * j + Math.sin(j * 1.1) * .07 + .04, -.05 - j * .02).scale.setScalar(j === 6 ? 2 : 1.25); } }
  if (el === 8) { const m = M.dark, hot = shine(0xffa01e); const n = body(0, blob ? .16 : H.y - .1, H.z * .3); put(n, torus(w * 1.08, .07), m).rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i * 1.047; put(n, cone(.045, .16, 6), hot, Math.cos(a) * (w + .13), 0, Math.sin(a) * (w + .13)).rotation.set(0, -a, -Math.PI / 2); } for (const s of [-1, 1]) { const o = body(s * (w + .12), by, back + .1); for (let i = 0; i < 4; i++) put(o, torus(.055, .02), m, s * i * .05, .1 - i * .1, 0).rotation.y = i % 2 * 1.57; put(o, ball(.17), m, s * .2, -.38, 0); for (const [x, y, z] of [[1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) put(o, ball(.05), hot, s * .2 + x * s * .16, -.38 + y * .16, z * .16); } }
  if (el === 9) { const m = shine(0xd4ff3a), d = toy(0x8ab81a); const h = head(0, mid, 0), b = body(0, by, 0); [[-.7, .75, .3, .13], [.75, .6, .1, .16], [.1, 1.05, -.3, .15], [-.35, .5, -.85, .12], [.4, .8, .6, .09]].forEach(([x, y, z, r]) => { put(h, ball(r), d, x * w, y * w, z * w, [1.15, .8, 1.15]); put(h, ball(r * .72), m, x * w * 1.12, y * w * 1.14, z * w * 1.12); }); [[-.55, .12, -1, .17], [.5, .02, -1, .2], [0, .3, -1.1, .15], [-1.1, -.05, 0, .12], [1.1, .15, .1, .13]].forEach(([x, y, z, r]) => { put(b, ball(r), d, x * w, y, z * w); put(b, ball(r * .72), m, x * w * 1.13, y + .05, z * w * 1.15); }); }
  if (el === 10) { wing(toy(0xfffbe8), toy(0xffd84a), 4, .85); for (const s of [-1, 1]) { const p = body(s * (w + .06), by + .12, 0); put(p, ball(.18), M.gold, 0, 0, 0, [1, .7, 1.1]); } }
  if (el === 11) {                                   // cóc: hai mắt lồi trên đỉnh đầu, miệng rộng, bọng họng, bốn chân, mụn trên lưng
    const g = toy(0x6fae34), d = toy(0x3f7a1e), y = toy(0xf2eeb0), h = head(0, 0, 0), b = body(0, 0, 0); for (const s of [-1, 1]) { put(h, ball(.19), g, s * w * .72, top - .05, w * .3); put(h, ball(.145), shine(0xffd23a), s * w * .74, top + .01, w * .3 + .09); put(h, box(.17, .05, .05, .02), M.dark, s * w * .74, top + .02, w * .3 + .225); put(b, ball(.2), g, s * (w + .12), .15, -.12, [.8, .75, 1.35]); put(b, ball(.13), d, s * (w + .2), .06, .16, [1.25, .45, 1.5]); put(b, ball(.12), g, s * w * .75, .1, w + .02, [.9, .8, 1]); put(b, ball(.1), d, s * w * .8, .04, w + .14, [1.4, .4, 1.3]); }
    put(h, ball(.24), g, 0, .6, w - .03, [1.2, .85, .55]); put(b, ball(.3), y, 0, .24, w - .02, [1.15, .72, .75]); put(h, box(w * 1.5, .045, .06, .02), M.dark, 0, .44, w + .05); for (const [x, u1, z, r] of [[-.2, top - .06, -.16, .09], [.16, top - .02, -.2, .11], [0, top - .16, -.36, .1], [-.32, top - .3, -.24, .08], [.34, top - .26, -.22, .09]]) put(h, ball(r), d, x, u1, z);
  }
  if (el === 12) {                                   // nấm già: râu bạc, lông mày rậm, kính, vá trên mũ
    const v = mat(0xf0ece2, .95), h = head(0, 0, 0); [[0, .2, .12, .15], [-.13, .25, .08, .11], [.13, .25, .08, .11], [0, .06, .12, .11], [0, -.05, .1, .07]].forEach(([x, y, z, r]) => put(h, ball(r), v, x, y + .02, w + z - .06, [1, 1.1, .6])); for (const s of [-1, 1]) { const q = put(h, ball(.09), v, s * .15, .5, w + .05, [1.5, .55, .6]); q.rotation.z = -s * .35; put(h, torus(.09, .016), M.gold, s * .14, .38, w + .08); }
    const p = put(h, box(.24, .2, .03, .01), toy(0xb05a3a), w * .5, top - .12, w * .45); p.rotation.set(-.8, .5, 0);
  }
  return out;
}
export function poseUnit(u, dt) { poseRig(u, dt); flash(u, dt); }
// Nháy trắng khi trúng đòn, ám màu theo trạng thái: cháy cam, độc xanh lá, lạnh xanh dương, choáng vàng
function flash(u, dt) {
  u.flash = Math.max(0, (u.flash || 0) - dt * 8); const s = u.frozen > 0 ? 0x8fe0ff : u.stun > 0 ? 0xffe060 : u.fear > 0 ? 0x9a7bff : u.burn > 0 ? 0xff6a18 : u.poison > 0 ? 0x5fd02a : u.cold > 0 ? 0x3399ff : u.weak > 0 ? 0xff3a7a : u.model.dual ? 0xff1a08 : 0;
  for (const k of u.model.mats) { if (u.model.off) k.color.setHex(u.model.dual ? 0xff4a34 : u.model.tone ?? 0xffffff); if (u.flash) { k.emissive.setRGB(1, .87, .78); k.emissiveIntensity = u.flash * .9; } else { k.emissive.setHex(s || u.model.glow || 0); k.emissiveIntensity = !s ? u.model.glow ? .55 : 0 : u.frozen > 0 ? .75 : u.model.dual ? .34 + .16 * Math.sin(performance.now() / 70) : .42; } }
}

/* ---------- đồ vật ---------- */
// Thùng đạn: thùng sắt có 4 hoặc 8 nòng, nhìn nòng là biết đạn bay hướng nào
function shotKeg(n) {
  const g = new THREE.Group(), hot = new THREE.MeshBasicMaterial({ color: 0xff4a28, toneMapped: false }); put(g, cyl(.31, .34, .66, 14), M.dark, 0, .33); for (const y of [.1, .56]) put(g, cyl(.355, .355, .08, 14), M.gold, 0, y); put(g, ball(.17), hot, 0, .68, 0, [1, .6, 1]);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, t = new THREE.Group(); t.rotation.y = a; put(t, cyl(.085, .1, .2, 10), M.steel, 0, .34, .4).rotation.x = Math.PI / 2; put(t, cyl(.055, .055, .03, 10), hot, 0, .34, .5).rotation.x = Math.PI / 2; g.add(t); } return g;
}
// Hai màu sáng dùng nhiều trong sảnh
const lamplight = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
const hallProp = {
  board() {                                          // bảng chọn chế độ chơi: ba tờ giấy ghim trên khung gỗ
    const g = new THREE.Group(), p = mat(0xf2e4c2, .95), w = M.wood; for (const s of [-1, 1]) { put(g, box(.14, 1.9, .14, .03), w, s * .78, .95); put(g, ball(.1), M.gold, s * .78, 1.96); } put(g, box(1.5, 1.05, .1, .03), mat(0x7a5232, .9), 0, 1.25); put(g, box(1.8, .13, .24, .03), w, 0, 1.84); put(g, box(1.66, .1, .16, .03), w, 0, .7);
    [[-.47, .06, 0x5aa0e0], [0, -.04, 0xe0483a], [.47, .05, 0xf0b030]].forEach(([x, r, c], i) => { const o = put(g, box(.38, .62, .03, .008), p, x, 1.27 + (i % 2 ? .02 : -.02), .07); o.rotation.z = r; put(o, ball(.05), toy(c), 0, .25, .03, [1, 1, .6]); put(o, box(.2, .2, .03, .02), toy(c), 0, .04, .012).rotation.z = i === 1 ? .785 : 0; for (let k = 0; k < 2; k++) put(o, box(.26, .025, .03, .005), M.dark, 0, -.14 - k * .08, .008); }); return g;
  },
  seed: () => { const g = new THREE.Group(); put(g, ball(.12), mat(0x9adf4a, .4, 0, 0x4a8a1a), 0, 0, 0, [.8, 1.3, .8]); put(g, cone(.05, .14, 6), mat(0x5fae3a), 0, .17); return g; },
  gacha() {                                         // tủ gỗ viền vàng, bầu kính đựng cầu màu, tay quay bên phải
    const g = new THREE.Group(); put(g, box(1.05, .16, .85, .04), M.dark, 0, .08); put(g, box(.92, .95, .74, .05), mat(0x8d2b2b, .6), 0, .62); for (const x of [-.44, .44]) put(g, box(.08, .98, .8, .02), M.gold, x, .62); put(g, box(1.04, .12, .86, .04), M.gold, 0, 1.13); put(g, box(.4, .3, .06, .02), M.black, 0, .42, .37); put(g, box(.46, .05, .16, .02), M.gold, 0, .25, .42); put(g, cyl(.13, .13, .05, 18), M.gold, 0, .85, .38).rotation.x = Math.PI / 2;
    const b = g.balls = new THREE.Group(); b.position.y = 1.62; g.add(b); const C = [0xff5a4a, 0xffc83a, 0x5ad06a, 0x4aa8ff, 0xc27bff, 0xff8ae0]; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt(i / 22) * .33; put(b, ball(.095), mat(C[i % 6], .35), Math.cos(a) * r, -.24 + (i % 4) * .1, Math.sin(a) * r); }
    const s = put(g, ball(.48), new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: .2, roughness: .05, depthWrite: false }), 0, 1.62); s.castShadow = false; put(g, cyl(.2, .26, .1, 18), M.gold, 0, 2.1); put(g, ball(.09), M.gold, 0, 2.2);
    const c = g.crank = new THREE.Group(); c.position.set(.52, .75, .1); c.rotation.y = Math.PI / 2; g.add(c); put(c, cyl(.05, .05, .14, 10), M.steel).rotation.x = Math.PI / 2; put(c, box(.07, .34, .05, .02), M.steel, 0, .15, .06); put(c, ball(.08), mat(0x8d2b2b, .5), 0, .32, .1); return g;
  },
  album() {                                          // cuốn album mở trên bục gỗ
    const g = new THREE.Group(), pg = mat(0xf4e8cc, .9), red = mat(0x9c2a30, .7); put(g, box(.7, .12, .55, .03), M.wood, 0, .06); put(g, box(.3, .7, .26, .03), M.wood, 0, .45); const t = new THREE.Group(); t.position.set(0, .9, .02); t.rotation.x = .5; g.add(t); put(t, box(1.2, .07, .82, .02), red); put(t, box(1.26, .05, .88, .02), M.gold, 0, -.04);
    for (const s of [-1, 1]) { put(t, box(.53, .08, .72, .03), pg, s * .28, .06).rotation.z = s * .06; for (let i = 0; i < 4; i++) put(t, box(.15, .012, .13, .005), toy([0x7fb044, 0x7a4ac0, 0xd23a40, 0x2f7fe0, 0xe2ae45, 0x15131a, 0x15131a, 0x6f78b8][i + (s > 0 ? 4 : 0)]), s * .28 + (i % 2 ? .12 : -.12), .115, i > 1 ? .15 : -.15).rotation.z = s * .06; }
    const p = g.page = new THREE.Group(); p.position.y = .1; t.add(p); put(p, box(.5, .012, .7, .005), pg, .26, .012); return g;
  },
  forge() {                                         // lò gạch có ống khói, đe và búa phía trước
    const g = new THREE.Group(); put(g, box(1.9, .62, .95, .05), M.stone, .4, .31, -.1); put(g, box(1.2, .9, .5, .05), M.stone, 0, 1.05, -.32); put(g, box(.62, 1.1, .46, .05), M.stone, 0, 1.95, -.34); put(g, box(1.34, .12, .62, .03), M.dark, 0, 1.48, -.3); g.hot = lamplight(0xff6a20); const h = put(g, box(.86, .34, .3, .04), g.hot, 0, .84, -.06); h.castShadow = false; for (const x of [-.24, 0, .22]) put(g, ball(.13), mat(0x2a1a16, 1, 0, 0x8a2408), x, .72, .16, [1, .7, 1]);
    const a = new THREE.Group(); a.position.set(1, .62, .05); g.add(a); put(a, box(.24, .2, .22, .03), M.dark, 0, .1); put(a, box(.52, .16, .26, .03), M.steel, 0, .28); put(a, cone(.11, .28, 10), M.steel, -.38, .28).rotation.z = Math.PI / 2; const m = put(a, box(.22, .11, .11, .02), M.dark, .06, .42); m.rotation.y = .5; const s = put(a, cyl(.022, .022, .42, 8), M.wood, .2, .42, .16); s.rotation.set(Math.PI / 2, 0, -.9); return g;
  },
  spring() {                                        // bồn đá hai tầng, nước xanh chảy tràn
    const g = new THREE.Group(), w = new THREE.MeshStandardMaterial({ color: 0x4fc4f4, emissive: 0x1a78b0, emissiveIntensity: .7, roughness: .1, transparent: true, opacity: .9 }); put(g, cyl(.78, .86, .42, 8), M.stone, 0, .21); put(g, cyl(.86, .86, .1, 8), M.stone, 0, .44); g.water = put(g, cyl(.7, .7, .03, 8), w, 0, .5); put(g, cyl(.12, .18, .8, 10), M.stone, 0, .85); put(g, cyl(.42, .16, .2, 12), M.stone, 0, 1.28); put(g, cyl(.36, .36, .03, 16), w, 0, 1.39); put(g, cyl(.05, .07, .28, 8), M.gold, 0, 1.52); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .78, j = put(g, cyl(.035, .06, .8, 6), w, Math.cos(a) * .43, .92, Math.sin(a) * .43); j.castShadow = false; }
    [0xff5a6a, 0xffd04a, 0x9a7bff].forEach((c, i) => { const x = -.42 + i * .42; put(g, ball(.1), mat(c, .2, 0, c), x, .6, .72); put(g, cyl(.035, .04, .1, 8), M.wood, x, .72, .72); }); return g;
  },
  plot(k, grow) {                                   // k: loại cây, -1 là đất trống. grow: 0 mới trồng tới 1 đã chín
    const g = new THREE.Group(), leaf = mat(0x4f9a3a, .8), soil = mat(0x4a2f1c, 1); put(g, box(1.3, .18, 1.1, .03), M.wood, 0, .09); put(g, box(1.12, .12, .92, .03), soil, 0, .16); for (const x of [-.36, 0, .36]) put(g, box(.2, .07, .86, .03), soil, x, .23); if (k < 0) return g; const s = .35 + .65 * grow, C = [0xffcf3a, 0xff4a5e, 0xa88bff][k];
    const p = new THREE.Group(); p.position.y = .22; p.scale.setScalar(s); g.add(p); if (grow < .3) { for (const x of [-1, 1]) put(p, ball(.16), leaf, x * .14, .34, 0, [1.3, .4, .7]).rotation.z = x * .5; put(p, cyl(.03, .04, .34, 6), leaf, 0, .17); return g; }
    if (k === 0) for (const [x, z, h] of [[-.34, .05, .8], [0, -.14, 1.05], [.34, .08, .85]]) { put(p, cyl(.03, .04, h, 6), leaf, x, h / 2, z); put(p, ball(.13), leaf, x + .1, h * .45, z, [1.3, .4, .7]); if (grow === 1) { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832; put(p, ball(.1), mat(C, .5, 0, 0x6a4a08), x + Math.cos(a) * .15, h + Math.sin(a) * .15, z, [1, 1, .5]); } put(p, ball(.1), mat(0x7a4a1c), x, h, z + .04); } else put(p, ball(.1), leaf, x, h, z); }
    else { put(p, cyl(.06, .1, .6, 8), M.wood, 0, .3); for (const [x, y, z, r] of [[0, .85, 0, .38], [-.28, .68, .05, .28], [.28, .7, 0, .28]]) put(p, ball(r), leaf, x, y, z); if (grow === 1) for (const [x, y, z] of [[-.36, .93, .12], [.02, 1.2, .16], [.38, .95, .1], [-.02, .86, .4]]) { if (k === 1) { const h = new THREE.Group(); h.position.set(x, y, z); p.add(h); const m = mat(C, .35, 0, 0x8a1020); for (const s of [-1, 1]) put(h, ball(.075), m, s * .05, .03); put(h, cone(.105, .16, 12), m, 0, -.06).rotation.x = Math.PI; } else { const o = put(p, geo('sao', () => new THREE.OctahedronGeometry(.12)), lamplight(C), x, y, z); o.scale.y = 1.4; } } } return g;
  },
  /* ----- vườn ----- */
  bed(wet) {                                         // luống đất viền đá, đã tưới thì đất sẫm lại
    const g = new THREE.Group(), soil = mat(wet ? 0x3a2114 : 0x7a4f2e, wet ? .55 : 1), row = mat(wet ? 0x4a2c1a : 0x8e6039, wet ? .6 : 1), st = mat(0xa9a498, .95); put(g, box(2.1, .12, 1.6, .05), soil, 0, .05); for (const z of [-.5, 0, .5]) put(g, box(1.94, .12, .32, .06), row, 0, .1, z);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) put(g, ball(.13), st, -1.08 + i * .27, .06, s * .88, [1.05, .7 + (i * 7 % 3) * .12, .8]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) put(g, ball(.13), st, s * 1.12, .06, -.68 + i * .27, [.8, .75 + (i * 5 % 3) * .12, 1.05]); return g;
  },
  vial(c, big, open) {                               // lọ thuốc thủy tinh. Không có c là lọ rỗng
    const g = new THREE.Group(), k = big ? 1.3 : 1, glass = new THREE.MeshStandardMaterial({ color: 0xe4f6ff, transparent: true, opacity: c === undefined ? .5 : .3, roughness: .08, depthWrite: false }); if (c !== undefined) put(g, ball(.14), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .45, roughness: .2 }), 0, .17, 0, [1, .92, 1]);
    for (const o of [put(g, ball(.175), glass, 0, .18), put(g, cyl(.055, .065, .16, 12), glass, 0, .38), put(g, cyl(.08, .08, .035, 12), glass, 0, .46)]) o.castShadow = false; put(g, ball(.03), lamplight(0xffffff), -.08, .25, .12, [.7, 1.3, .5]).castShadow = false; if (!open) put(g, cyl(.055, .045, .1, 8), mat(0xa8743c, .9), 0, .5); if (big) put(g, torus(.177, .02), M.gold, 0, .18).rotation.x = Math.PI / 2; g.scale.setScalar(k); return g;
  },
  egg(i) { const g = new THREE.Group(), [a, b] = [[0xe8d8a8, 0x6a9a3a], [0xdfeaf6, 0x5a86b8], [0xf0b088, 0xa03a22], [0xa8e8ff, 0x2a80c8]][i]; put(g, ball(.2), mat(a, .5), 0, .24, 0, [1, 1.25, 1]); for (const [x, y, z, r] of [[.12, .3, .13, .055], [-.1, .2, .16, .065], [.02, .42, .12, .045], [-.15, .36, .06, .05], [.16, .16, .06, .04]]) put(g, ball(r), mat(b, .6), x, y, z); return g; },
  letter() { const g = new THREE.Group(), p = mat(0xf0dcae, .9); put(g, cyl(.09, .09, .46, 14), p, 0, .16).rotation.z = Math.PI / 2; for (const s of [-1, 1]) put(g, cyl(.1, .1, .03, 14), mat(0xd6b87c, .9), s * .23, .16).rotation.z = Math.PI / 2; put(g, cyl(.098, .098, .08, 14), mat(0xb0302a, .8), 0, .16).rotation.z = Math.PI / 2; put(g, ball(.05), M.gold, 0, .16, .1, [1, 1, .5]); return g; },
  shovel() { const g = new THREE.Group(); g.rotation.z = .16; put(g, cyl(.03, .034, .95, 8), M.wood, 0, .75); put(g, box(.26, .05, .05, .02), M.wood, 0, 1.23); put(g, box(.27, .34, .045, .02), M.steel, 0, .2); return g; },
  waste(next) {                                      // đất hoang: cỏ dại, đá, bảng gỗ có ổ khóa
    const g = new THREE.Group(), w = mat(0x6d8f3c, 1), st = mat(0x9a958a, .95); put(g, box(2.1, .08, 1.6, .04), mat(0x6b5a3a, 1), 0, .03); for (const [x, z, r] of [[-.7, -.4, .24], [.55, .3, .28], [.1, -.55, .17], [-.35, .5, .15], [.86, -.3, .14]]) put(g, ball(r), st, x, r * .45, z, [1.15, .75, 1]);
    for (let i = 0; i < 16; i++) { const x = Math.sin(i * 7.3) * .92, z = Math.cos(i * 4.1) * .66, o = put(g, cone(.05, .24 + i % 4 * .07, 4), w, x, .15, z); o.rotation.set(Math.sin(i) * .35, i, Math.cos(i * 3) * .35); } if (!next) return g;
    put(g, box(.07, .8, .07, .02), M.wood, 0, .4, .5); put(g, box(.62, .42, .07, .03), mat(0xa8743f, .85), 0, .78, .54); put(g, box(.2, .16, .05, .02), M.gold, 0, .73, .6); put(g, torus(.065, .018, Math.PI), M.steel, 0, .81, .6); const s = hallProp.shovel(); s.position.set(.75, .06, .45); g.add(s); return g;
  },
  box() {                                            // rương vật phẩm: mở hé để thấy là chỗ cất đồ
    const g = new THREE.Group(), w = mat(0x9a6234, .85), d = mat(0x6d4022, .9); put(g, box(1.25, .56, .74, .05), w, 0, .3); for (const x of [-.45, 0, .45]) put(g, box(.1, .6, .78, .02), M.steel, x, .3); put(g, box(1.29, .08, .78, .02), d, 0, .56); const l = g.lid = new THREE.Group(); l.position.set(0, .6, -.37); g.add(l); put(l, box(1.27, .24, .76, .1), w, 0, .1, .37); for (const x of [-.45, 0, .45]) put(l, box(.1, .27, .79, .05), M.steel, x, .1, .37); put(g, box(.2, .22, .07, .02), M.gold, 0, .46, .39); return g;
  },
  cauldron() {
    const g = new THREE.Group(), i = mat(0x34343c, .6, .5); put(g, ball(.55), i, 0, .62, 0, [1, .82, 1]); put(g, torus(.47, .07), i, 0, .98).rotation.x = Math.PI / 2; g.brew = put(g, cyl(.44, .44, .03, 24), lamplight(0x7dff8a), 0, 1); g.brew.castShadow = false; for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; put(g, cyl(.05, .04, .34, 8), i, Math.cos(a) * .38, .16, Math.sin(a) * .38); const o = put(g, cyl(.06, .06, .8, 8), M.wood, 0, .07, 0); o.rotation.set(0, a, Math.PI / 2); }
    const s = put(g, cyl(.03, .03, .8, 8), M.wood, .2, 1.25, 0); s.rotation.z = -.4; [[0xe0352f, -.75], [0x3a8cff, .8]].forEach(([c, x]) => { const v = hallProp.vial(c); v.position.set(x, 0, .35); g.add(v); }); return g;
  },
  // Thú trợ chiến: hình tròn trịa, mặt hướng +z, chân chạm đất. wing: cánh để vỗ
  critter(k) {
    const g = new THREE.Group(), eye = (x, y, z, r = .032) => { for (const s of [-1, 1]) { put(g, ball(r), M.black, s * x, y, z); put(g, ball(r * .4), lamplight(0xffffff), s * x + r * .3, y + r * .4, z + r * .75).castShadow = false; } }, blush = (x, y, z) => { for (const s of [-1, 1]) put(g, ball(.035), mat(0xff9ab0, .8), s * x, y, z, [1, .6, .5]); };
    if (k === 0) { const w = mat(0xfbf7f0, .9), p = mat(0xffb3c4, .8); put(g, ball(.24), w, 0, .24, -.06, [1, .95, 1.15]); put(g, ball(.2), w, 0, .5, .14); for (const s of [-1, 1]) { const e = put(g, caps(.055, .26), w, s * .09, .82, .08); e.rotation.z = -s * .16; const n = put(g, caps(.028, .2), p, s * .095, .82, .125); n.rotation.z = -s * .16; put(g, ball(.08), w, s * .13, .06, .12, [.8, .6, 1.4]); } put(g, ball(.09), w, 0, .28, -.34); put(g, ball(.026), p, 0, .5, .335); eye(.085, .55, .3); blush(.14, .47, .27); }
    if (k === 1) { const y = mat(0xffcb2e, .8); put(g, ball(.24), y, 0, .28, 0, [1, .95, 1.25]); for (const z of [-.14, .02]) put(g, torus(.225, .035), M.black, 0, .28, z); eye(.09, .33, .25, .036); blush(.15, .25, .23); put(g, cone(.04, .12, 7), M.black, 0, .27, -.33).rotation.x = -Math.PI / 2; for (const s of [-1, 1]) { put(g, cyl(.01, .01, .16, 5), M.black, s * .07, .55, .16).rotation.set(.4, 0, -s * .3); put(g, ball(.028), M.black, s * .1, .63, .2); } const wm = new THREE.MeshBasicMaterial({ color: 0xe8f6ff, transparent: true, opacity: .75, side: THREE.DoubleSide }); g.wing = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * .08, .48, -.04); put(h, ball(.15), wm, s * .15, .03, 0, [1.1, .1, .7]).castShadow = false; g.add(h); return h; }); }
    if (k === 2) { const p = mat(0xffa3b4, .85), q = mat(0xe87a92, .8); put(g, ball(.28), p, 0, .3, -.08, [1, .92, 1.2]); put(g, ball(.21), p, 0, .42, .2); put(g, cyl(.085, .09, .1, 14), q, 0, .39, .4).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { put(g, ball(.018), M.black, s * .035, .395, .455); put(g, cone(.075, .13, 5), q, s * .13, .62, .17).rotation.z = -s * .35; for (const z of [-.24, .1]) put(g, cyl(.06, .055, .14, 8), q, s * .15, .07, z); } put(g, torus(.05, .015), q, 0, .36, -.42); eye(.1, .48, .37); }
    if (k === 3) { const c = mat(0xf6ead2, .9), r = mat(0xd8343c, .7); put(g, ball(.2), c, 0, .2, 0, [1, 1.05, 1]); put(g, ball(.3), r, 0, .42, 0, [1, .72, 1]); put(g, cyl(.27, .25, .05, 20), c, 0, .35); for (const [x, y, z] of [[0, .62, .06], [.17, .53, .14], [-.18, .52, .12], [.02, .5, .26], [-.1, .56, -.16], [.16, .54, -.12]]) put(g, ball(.05), c, x, y, z, [1, .7, 1]); eye(.075, .23, .18); blush(.13, .17, .155); for (const s of [-1, 1]) put(g, ball(.07), c, s * .1, .04, .05, [1, .6, 1.3]); }
    return g;
  },
  crop(k, st) {                                     // st: 0 mầm, 1 đang lớn, 2 chín
    const g = new THREE.Group(), leaf = mat([0x4f9a3a, 0x4f9a3a, 0x3f8a6a, 0x5fb040, 0x4a9438, 0x3a8a8a, 0xb8602c, 0x9ab83a, 0x4aa07a, 0x4a9438, 0x7ab84a, 0x6d7f8c][k], .8), ripe = st > 1, wide = k === 1 || k === 2 || k > 5 && k !== 9;
    if (!st) { for (const x of [-1, 1]) put(g, ball(.1), leaf, x * .1, .2, 0, [1.4, .4, .8]).rotation.z = x * .5; put(g, cyl(.02, .03, .2, 6), leaf, 0, .1); if (wide) g.scale.setScalar(1.8); return g; }
    if (k === 0) { const h = ripe ? 1.05 : .6; put(g, cyl(.03, .04, h, 6), leaf, 0, h / 2); for (const s of [-1, 1]) put(g, ball(.13), leaf, s * .13, h * .42, 0, [1.3, .35, .7]).rotation.z = s * .4; const f = new THREE.Group(); f.position.set(0, h, .04); f.rotation.x = -.75; g.add(f); if (ripe) { const m = mat(0xffc820, .5, 0, 0x6a4a08); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; put(f, ball(.1), m, Math.cos(a) * .19, Math.sin(a) * .19, 0, [1, 1, .4]); } put(f, ball(.15), mat(0x6a3c18, .9), 0, 0, .02, [1, 1, .5]); } else put(f, ball(.12), leaf); }
    else if (k === 3) { for (let i = 0; i < 6; i++) { const a = i * 1.05, l = put(g, cone(.05, ripe ? .5 : .3, 5), leaf, Math.cos(a) * .09, ripe ? .42 : .2, Math.sin(a) * .09); l.rotation.set(Math.sin(a) * .45, 0, -Math.cos(a) * .45); } if (ripe) { const m = mat(0xff8420, .6); put(g, cone(.17, .5, 12), m, 0, .1).rotation.x = Math.PI; put(g, ball(.17), m, 0, .34, 0, [1, .6, 1]); } }
    else if (k === 4) { for (const [x, z, a] of [[-.36, .16, 0], [.34, -.18, 1], [.06, -.34, 2], [-.2, .36, 3]]) put(g, ball(.17), leaf, x, .1, z, [1.2, .35, 1]).rotation.y = a; if (ripe) { const m = mat(0xf07a1c, .6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; put(g, ball(.2), m, Math.cos(a) * .15, .24, Math.sin(a) * .15, [.85, 1.05, .85]); } put(g, cyl(.03, .05, .16, 6), leaf, 0, .5).rotation.z = .3; } else put(g, ball(.12), mat(0x8fb040), 0, .13); }
    else if (k === 9) { for (const [x, z, a] of [[-.38, .2, 0], [.36, -.22, 1], [.08, -.4, 2], [-.24, -.3, 3]]) put(g, ball(.17), leaf, x, .1, z, [1.2, .35, 1]).rotation.y = a; const o = makeWeapon('melon'); o.scale.setScalar(ripe ? 1.25 : .55); o.position.y = ripe ? .7 : .33; g.add(o); }
    else if (k === 5) { const h = ripe ? .42 : .24, r = ripe ? .24 : .13; put(g, cyl(.06, .08, h, 8), mat(0xe6eef6, .7), 0, h / 2); put(g, ball(r), mat(0x2f86e8, .35, 0, ripe ? 0x1a58c0 : 0), 0, h, 0, [1, .7, 1]); if (ripe) for (let i = 0; i < 5; i++) { const a = i * 1.257; put(g, ball(.045), lamplight(0xc4f0ff), Math.cos(a) * .15, h + .1, Math.sin(a) * .15).castShadow = false; } }
    else {                                           // bốn loại cây thân gỗ
      const s = ripe ? 1.12 : .72; put(g, cyl(.08, .14, .75, 8), M.wood, 0, .36); for (const [x, y, z, r] of [[0, 1.12, -.05, .42], [-.36, .86, .05, .32], [.36, .9, 0, .32], [0, .82, .24, .3]]) put(g, ball(r), leaf, x, y, z); g.scale.setScalar(s); if (!ripe) return g;
      for (const [x, y, z] of [[-.4, 1.13, .2], [0, 1.4, .24], [.42, 1.16, .16], [.02, 1.02, .52], [-.44, .8, .34], [.44, .82, .3]]) { let o; if (k === 1) o = hallProp.loot('heart'); else if (k === 2) { o = new THREE.Group(); put(o, geo('sao', () => new THREE.OctahedronGeometry(.12)), lamplight(0xb79bff)).scale.y = 1.4; } else if (k === 6) { o = makeWeapon(['sword', 'dagger', 'axe'][Math.abs(Math.round(x * 9)) % 2]); o.scale.setScalar(.42); o.rotation.z = Math.PI + .25; } else if (k === 8) { o = hallProp.vial([0xff3a3a, 0x3a8cff, 0x6fe04a, 0xff9a2e, 0xc86bff][Math.abs(Math.round(x * 9 + y * 5)) % 5]); o.scale.setScalar(.62); } else if (k === 11) { o = hallProp.loot('m' + (3 + Math.abs(Math.round(x * 7 + y * 4)) % 5)); o.scale.setScalar(.62); } else if (k === 10) { o = hallProp.egg(Math.abs(Math.round(x * 7 + y * 4)) % 4); o.scale.setScalar(.6); } else { o = new THREE.Group(); put(o, cyl(.13, .13, .04, 18), mat(0xffc83a, .3, .5, 0x7a5000)).rotation.x = 1.1; } o.scale.multiplyScalar(k === 1 ? 1.05 : k === 2 ? 1.5 : 1.45); o.position.set(x * 1.12, y + .06, z + .1); g.add(o); }
    } return g;
  },
  loot(k) {                                          // hình món rơi ra khi thu hoạch
    const g = new THREE.Group(); if (k === 'seed') return hallProp.seed(); if (k === 'letter') return hallProp.letter(); if (k.startsWith('egg')) return hallProp.egg(+k.slice(3));
    if (k === 'm0') { for (let i = 0; i < 3; i++) put(g, torus(.13 + i * .02, .025), mat([0x9fd05a, 0x7fb83e, 0xb8e07a][i], .9), 0, .06 + i * .05).rotation.x = Math.PI / 2; put(g, ball(.08), mat(0x6fb03a, .8), .14, .2, 0, [1.7, .35, .9]); return g; }
    if (k === 'm1') { for (const [x, y] of [[-.1, .09], [.1, .09], [0, .25]]) { put(g, cyl(.095, .095, .48, 10), M.wood, x, y).rotation.x = Math.PI / 2; for (const z of [-1, 1]) put(g, cyl(.075, .075, .02, 10), mat(0xe0b878, .9), x, y, z * .24).rotation.x = Math.PI / 2; } return g; }
    if (k === 'm2') { const m = new THREE.MeshStandardMaterial({ color: 0x9fe8ff, emissive: 0x3a80d8, emissiveIntensity: .6, roughness: .15 }); for (const [x, h, r] of [[0, .46, 0], [-.12, .3, .35], [.12, .26, -.4]]) put(g, cyl(.02, .075, h, 6), m, x, h / 2, 0).rotation.z = r; return g; } if (k === 'star') { put(g, geo('sao', () => new THREE.OctahedronGeometry(.12)), lamplight(0xb79bff)).scale.set(1.6, 2.2, 1.6); return g; }
    if (k === 'm3' || k === 'm4') { const s = k === 'm4', m = s ? mat(0xc4d8ec, .18, .9, 0x1c2a3c) : mat(0x8d6f60, .7, .5); for (const [x, y, r] of s ? [[-.12, .06, 0], [.12, .06, 0], [0, .18, 0]] : [[-.1, .1, .4], [.12, .09, 1.2], [.01, .22, 2]]) { if (s) put(g, box(.2, .11, .36, .03), m, x, y); else put(g, geo('quang', () => new THREE.DodecahedronGeometry(.14)), m, x, y, 0, [1, .85, 1]).rotation.set(r, r * 2, 0); } if (!s) for (const [x, y] of [[-.06, .2], [.14, .17], [.03, .32]]) put(g, ball(.035), mat(0xd8a080, .3, .8), x, y, .1); return g; }
    if (k === 'm5' || k === 'm6' || k === 'm7') { const c = [[0xff3a4a, 0x8a0a18], [0x3a7cff, 0x0a2a9a], [0xffc62e, 0x8a5200]][+k[1] - 5], m = new THREE.MeshStandardMaterial({ color: c[0], emissive: c[1], emissiveIntensity: .7, roughness: .12, flatShading: true }); put(g, cyl(.19, .02, .22, 8), m, 0, .13); put(g, cyl(.11, .19, .09, 8), m, 0, .285); return g; }
    if (k === 'heart') { const m = mat(0xff3a50, .35, 0, 0x8a1020); for (const s of [-1, 1]) put(g, ball(.12), m, s * .08, .06); put(g, cone(.17, .26, 14), m, 0, -.09, 0, [1, 1, .75]).rotation.x = Math.PI; return g; }
    if (k === 'shield') { put(g, cyl(.2, .2, .06, 6), M.steel).rotation.x = Math.PI / 2; put(g, ball(.08), M.gold, 0, 0, .04); return g; }
    if (k === 'drop') { const m = mat(0x3aa0ff, .2, 0, 0x1a5ac0); put(g, ball(.15), m); put(g, cone(.125, .22, 12), m, 0, .15); return g; }
    if (k === 'can') { const m = mat(0x6fa8c8, .4, .4); put(g, cyl(.2, .24, .36, 16), m, 0, .18); put(g, cyl(.035, .05, .42, 8), m, .33, .26).rotation.z = -.9; put(g, cyl(.09, .04, .07, 10), m, .5, .4).rotation.z = -.9; const h = put(g, torus(.17, .028), m, -.2, .26); h.scale.y = 1.1; return g; }
    const i = +k.slice(3), c = [0x8a6238, 0xd9a227, 0x8a4ad0][i]; put(g, ball(.2), mat(c, .9), 0, .19, 0, [1, 1.1, .8]); put(g, cyl(.07, .1, .1, 10), mat(c, .9), 0, .42); put(g, torus(.075, .022), M.gold, 0, .39).rotation.x = Math.PI / 2; const o = put(g, ball(.075), i ? lamplight([0, 0xfff0a0, 0xf0b0ff][i]) : mat(0x5f9a3a), 0, .22, .15, [1, 1, .5]); o.castShadow = false; return g;
  },
  lily(c) { const g = new THREE.Group(); put(g, geo('lasen', () => new THREE.CircleGeometry(.26, 18, .3, 5.7).rotateX(-Math.PI / 2)), mat(0x4fa04a, .7), 0, .05); if (c) { for (let i = 0; i < 6; i++) { const a = i * 1.047; put(g, ball(.07), mat(c, .6), Math.cos(a) * .07, .1, Math.sin(a) * .07, [1, .8, 1]); } put(g, ball(.04), mat(0xffd84a), 0, .15); } return g; },
  reed() { const g = new THREE.Group(), m = mat(0x5a9440, .85); for (let i = 0; i < 6; i++) { const h = rnd(.45, .85), o = put(g, cyl(.012, .02, h, 5), m, rnd(-.18, .18), h / 2, rnd(-.1, .1)); o.rotation.z = rnd(-.15, .15); if (i % 2) put(g, cyl(.035, .035, .16, 8), mat(0x7a4a24, .9), o.position.x, h, o.position.z); } return g; },
  sparkbag() { const g = hallProp.loot('bag1'); g.scale.setScalar(.6); return g; },
  shed() {                                           // kho gỗ mái ngói đỏ, cửa mở, bao và thùng hạt bày trước cửa
    const g = new THREE.Group(), w = mat(0xb07a48, .85), d = mat(0x6d4526, .9), roof = mat(0xb5472f, .8), roof2 = mat(0x9c3a26, .8); put(g, box(2.7, 1.45, 1.5, .04), w, 0, .72, -.65); for (let i = 0; i < 9; i++) put(g, box(.03, 1.4, .02, .005), d, -1.2 + i * .3, .72, .11); for (const x of [-1.32, 1.32]) put(g, box(.14, 1.55, .14, .02), d, x, .77, .08); put(g, box(1, 1.12, .06, .02), M.black, 0, .58, .11); for (const x of [-.56, .56]) put(g, box(.12, 1.22, .1, .02), d, x, .6, .14); put(g, box(1.24, .12, .1, .02), d, 0, 1.2, .14);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const o = put(g, box(3.1, .1, .42, .03), i % 2 ? roof : roof2, 0, 2.05 - i * .21, -.65 + s * (.13 + i * .3)); o.rotation.x = s * .62; } put(g, box(3.16, .12, .16, .04), d, 0, 2.13, -.65); for (const x of [-1.33, 1.33]) put(g, cone(.72, .66, 4), w, x, 1.72, -.65, [.06, 1, 1.35]);
    [[-1.05, 0xffd04a], [-.75, 0xff7a88], [.85, 0xff9a3c], [1.2, 0x7cc8ff]].forEach(([x, c], i) => { const z = .42 + i % 2 * .12; put(g, cyl(.17, .2, .3, 12), mat(0xd9bc8a, .95), x, .15, z); put(g, ball(.15), mat(c, .7), x, .3, z, [1, .45, 1]); }); return g;
  },
  well() {
    const g = new THREE.Group(), st = mat(0xa8a49c, .95), st2 = mat(0x8e8a84, .95); for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const a = (i + r % 2 * .5) / 12 * 6.2832, o = put(g, box(.32, .2, .2, .05), (i + r) % 3 ? st : st2, Math.cos(a) * .58, .1 + r * .2, Math.sin(a) * .58); o.rotation.y = -a + Math.PI / 2; } put(g, cyl(.5, .5, .04, 20), mat(0x3a9ad8, .1, 0, 0x0f4a78), 0, .42).castShadow = false;
    for (const x of [-.62, .62]) put(g, box(.1, 1.5, .1, .02), M.wood, x, .95); put(g, cyl(.05, .05, 1.3, 10), M.wood, 0, 1.45).rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const o = put(g, box(1.6, .07, .62, .02), mat(0xb5472f, .8), 0, 1.86, s * .25); o.rotation.x = s * .65; } const b = g.bucket = new THREE.Group(); b.position.y = 1.05; g.add(b); put(b, cyl(.15, .12, .22, 12), M.wood); put(b, torus(.145, .018), M.steel, 0, .06).rotation.x = Math.PI / 2; put(b, cyl(.012, .012, .34, 5), M.leather, 0, .27); return g;
  },
  hoe() { const g = new THREE.Group(); put(g, cyl(.028, .032, 1.25, 8), M.wood, 0, .32); put(g, box(.26, .05, .1, .01), M.steel, .1, .93); put(g, box(.05, .2, .12, .01), M.steel, .22, .85); return g; },
  hen(i) { const g = new THREE.Group(); g.rotation.order = 'YXZ'; const o = makeWeapon('chicken'); o.rotation.set(0, 0, -Math.PI / 2); const h = new THREE.Group(); h.add(o); h.rotation.y = -Math.PI / 2; g.add(h); const b = new THREE.Box3().setFromObject(h), c = b.getCenter(new THREE.Vector3()), k = [.95, .85, .58][i] / (b.max.y - b.min.y); h.position.set(-c.x * k, -b.min.y * k, -c.z * k); h.scale.setScalar(k); return g; },
  fly(c) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }); for (const s of [-1, 1]) { const w = new THREE.Group(); put(w, geo('canh', () => new THREE.CircleGeometry(.1, 10).rotateX(-Math.PI / 2)), m, s * .09, 0, -.03, [1, 1, 1.2]).castShadow = false; put(w, geo('canh', () => 0), m, s * .07, 0, .1, [.7, 1, .7]).castShadow = false; g.add(w); } put(g, caps(.018, .12), M.dark).rotation.x = Math.PI / 2; return g; },
  scarecrow() { const g = new THREE.Group(), straw = mat(0xe2bb58, .95); put(g, cyl(.045, .05, 1.7, 8), M.wood, 0, .85); put(g, cyl(.035, .035, 1.3, 8), M.wood, 0, 1.15).rotation.z = Math.PI / 2; put(g, box(.5, .58, .28, .1), mat(0x4a6fa8, .95), 0, 1.05); for (const s of [-1, 1]) { put(g, box(.38, .2, .2, .06), mat(0x4a6fa8, .95), s * .4, 1.17); put(g, cone(.1, .22, 7), straw, s * .66, 1.16).rotation.z = -s * Math.PI / 2; } put(g, cone(.26, .32, 9), straw, 0, .68); put(g, ball(.23), mat(0xe8c890, .95), 0, 1.58); for (const s of [-1, 1]) put(g, ball(.035), M.black, s * .08, 1.62, .21); const h = hallProp.hat(); h.position.set(0, 1.72, 0); h.rotation.z = .12; h.scale.setScalar(.8); g.add(h); return g; },
  hat() { const g = new THREE.Group(), s = mat(0xe6c468, .95); put(g, cyl(.52, .56, .045, 24), s); put(g, cyl(.24, .3, .24, 18), s, 0, .13); put(g, ball(.24), s, 0, .24, 0, [1, .4, 1]); put(g, cyl(.305, .31, .07, 18), mat(0xb03a2c, .9), 0, .06); return g; },
  hay() { const g = new THREE.Group(), m = mat(0xe0b850, 1), b = mat(0x9a6a34, 1); for (const [x, y, z, r] of [[-.02, .28, 0, .1], [.05, .8, -.02, -.25]]) { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.y = r; g.add(h); put(h, box(.92, .54, .62, .08), m); for (const q of [-.24, .24]) put(h, box(.05, .56, .64, .02), b, q); } return g; },
  hive() { const g = new THREE.Group(); put(g, box(.6, .4, .5, .03), M.wood, 0, .2); [.3, .32, .27, .17].forEach((r, i) => put(g, ball(r), mat(i % 2 ? 0xe0a838 : 0xf0bc4c, .9), 0, .5 + i * .17, 0, [1, .5, 1])); put(g, ball(.07), M.black, 0, .55, .28); return g; },
  arbor() {                                          // cổng gỗ có dây leo và hoa, qua đó là ra vườn
    const g = new THREE.Group(), leaf = mat(0x4f9a3a, .85), C = [0xff8fb0, 0xffe070, 0xffffff, 0xff8fb0]; for (const x of [-1.75, 1.75]) { for (const z of [-.3, .3]) put(g, box(.12, 2.1, .12, .02), M.wood, x, 1.05, z); for (let i = 0; i < 6; i++) put(g, ball(.2), leaf, x + rnd(-.06, .06), .3 + i * .32, rnd(-.2, .25), [1, .9, 1]); } for (const z of [-.3, .3]) put(g, box(3.9, .13, .12, .02), M.wood, 0, 2.12, z); for (let i = 0; i < 9; i++) put(g, box(.09, .08, .95, .02), M.wood, -1.7 + i * .425, 2.21);
    for (let i = 0; i < 15; i++) put(g, ball(.2), leaf, -1.85 + i * .264, 2.25 + rnd(-.05, .1), rnd(-.3, .32), [1.1, .75, 1]); for (let i = 0; i < 18; i++) put(g, ball(.065), mat(C[i % 4], .7), rnd(-1.8, 1.8), 2.4 + rnd(-.04, .06), rnd(-.35, .45)); return g;
  },
  planter() { const g = new THREE.Group(), leaf = mat(0x4f9a3a, .85); put(g, cyl(.3, .22, .42, 14), mat(0xb5603a, .9), 0, .21); put(g, cyl(.33, .33, .08, 14), mat(0xc4704a, .9), 0, .42); for (const [x, y, z] of [[0, .62, 0], [-.18, .55, .05], [.18, .56, 0], [0, .54, .18]]) put(g, ball(.2), leaf, x, y, z); [[0, .8, .08, 0xff8fb0], [-.2, .7, .14, 0xffe070], [.2, .72, .1, 0xffffff], [.04, .66, .32, 0xff8fb0]].forEach(([x, y, z, c]) => put(g, ball(.075), mat(c, .7), x, y, z)); return g; },
  cushion() { const g = new THREE.Group(); put(g, cyl(.56, .62, .16, 20), mat(0x8d2b2b, .9), 0, .08); put(g, torus(.57, .05), M.gold, 0, .14).rotation.x = Math.PI / 2; return g; },
  rail(len) { const g = new THREE.Group(), n = Math.max(1, Math.round(len / 1.1)); put(g, box(len, .09, .13, .03), M.wood, 0, .56); put(g, box(len, .06, .08, .02), M.wood, 0, .14); for (let i = 0; i <= n; i++) put(g, cyl(.045, .06, .52, 8), M.wood, -len / 2 + .07 + (len - .14) * i / n, .28); return g; },
  stairs(w, h, d) { const g = new THREE.Group(), n = 4, m = mat(0x9a6c3e, .8); for (let i = 0; i < n; i++) { const t = h * (n - i) / n; put(g, box(w, t, d / n + .02, .02), m, 0, t / 2, d * (i + .5) / n); } const c = mat(0x9a2c2c, .95); for (let i = 0; i < n; i++) put(g, box(w * .5, .02, d / n, .005), c, 0, h * (n - i) / n + .012, d * (i + .5) / n); return g; },
};
export const prop = {
  ...hallProp,
  trunk: () => { const g = new THREE.Group(), o = model(Math.random() < .5 ? 'rock1' : 'rock2'); o.scale.setScalar(1.35); o.rotation.y = rnd(0, 6); g.add(o); return g; }, icepillar: () => { const g = model('icepillar'); g.rotation.y = pick([0, 1.57, 3.14]); return g; }, basalt: () => { const g = new THREE.Group(), o = model(Math.random() < .5 ? 'basalt' : 'rockfire'); o.rotation.y = rnd(0, 6); g.add(o); return g; },
  rootwall: () => { const g = model('rootwall'); g.rotation.y = rnd(-.4, .4); return g; }, icewall: () => { const g = model('icewall'); g.rotation.y = rnd(-.4, .4); return g; }, rootspike: () => { const g = model('rootspike'); g.rotation.y = rnd(0, 6); return g; }, icespike: () => { const g = model('icespike'); g.rotation.y = rnd(0, 6); return g; },
  // Đèn trên tường của rừng và hang băng
  lamp(kind) { const g = model(kind); g.flame = null; return g; },
  bonewall: () => { const g = model('bonewall'); g.rotation.y = rnd(-.3, .3); return g; }, bonespike: () => { const g = model('bonespike'); g.rotation.y = rnd(0, 6); return g; }, tnt: () => model('tnt'), gas: () => model('gas'), icekeg: () => model('icekeg'), keg4: () => shotKeg(4), keg8: () => shotKeg(8), tomb: () => { const g = new THREE.Group(), m = model(Math.random() < .5 ? 'grave1' : 'grave2'); m.scale.setScalar(1.15); g.add(m); g.rotation.y = rnd(-.15, .15); return g; },
  spike() { const g = new THREE.Group(); g.add(model('spikebase')); g.pins = model('spikes'); g.pins.position.y = -.52; g.add(g.pins); return g; },
  crate() { const g = model(Math.random() < .2 ? 'stackbox' : 'box'); g.rotation.y = rnd(-.12, .12); return g; }, barrel() { const k = Math.random() < .2, g = model(k ? 'keg' : 'barrel'); g.rotation.y = k ? rnd(-.3, .3) : rnd(0, 6); return g; },
  pillar: () => model(Math.random() < .3 ? 'pillar2' : 'pillar'),
  torch() { const g = new THREE.Group(), m = model('mount'); m.position.set(0, .82, .2); g.add(m); g.flame = put(g, cone(.1, .34, 8), new THREE.MeshBasicMaterial({ color: 0xffb03a }), 0, 1.62, .24); g.flame.castShadow = false; return g; },
  banner(kind = 'ban_red') { const g = new THREE.Group(), m = model(kind); m.position.set(0, .12, .1); g.add(m); return g; },
  bones() { const g = new THREE.Group(); for (const [n, k] of [['ribs', .5], ['skull', 1], ['bone', 1], ['bone', .6]]) if (Math.random() < k) { const m = model(n); m.position.set(rnd(-.35, .35), 0, rnd(-.35, .35)); m.rotation.y = rnd(0, 6); g.add(m); } return g; },
  decor: name => { const g = model(name); return g; },
  chest(rich) { const n = rich ? 'chestg' : 'chest', g = model(n), lid = g.lid = model(n + '_lid'); lid.position.set(...K[n].hinge); const body = g.children[0]; g.add(lid); g.empty = () => { body.geometry = blend('chest', 'b'); }; return g; },   // empty: đổi sang thân rương cùng mẫu nhưng không có vàng
  /* ---------- bẫy địa hình của từng khu ---------- */
  saw(len) {                                        // lưỡi cưa chạy trên rãnh
    const g = new THREE.Group(), r = put(g, box(1, .03, .22, .01), M.black, 0, .012); r.scale.x = len + 1; r.castShadow = false; for (const s of [-1, 1]) put(g, box(.3, .14, .42, .04), M.dark, s * (len / 2 + .5), .06);
    const d = g.disc = new THREE.Group(); g.add(d); put(d, cyl(.5, .5, .06, 28), M.steel).rotation.x = Math.PI / 2; put(d, cyl(.16, .16, .12, 12), M.dark).rotation.x = Math.PI / 2; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, t = put(d, cone(.09, .24, 4), M.steel, Math.cos(a) * .55, Math.sin(a) * .55, 0, [1, 1, .4]); t.rotation.z = a - Math.PI / 2 - .5; } return g;
  },
  totem() { const g = new THREE.Group(); put(g, box(.86, .5, .86, .06), M.stone, 0, .25); put(g, box(.62, .34, .62, .05), M.stone, 0, .64); const h = g.head = new THREE.Group(); h.position.y = .8; g.add(h); const s = model('skull'); s.scale.setScalar(2.1); h.add(s); g.eye = put(h, ball(.16), new THREE.MeshBasicMaterial({ color: 0x9dff4a, toneMapped: false }), 0, .3, .02); return g; },
  snare() {                                         // bẫy kẹp có răng, nằm trong cỏ
    const g = new THREE.Group(); put(g, cyl(.16, .2, .05, 12), M.dark, 0, .03); g.jaw = [-1, 1].map(s => { const j = new THREE.Group(); g.add(j); const t = put(j, torus(.5, .045, Math.PI), M.steel); t.rotation.x = -Math.PI / 2; t.rotation.z = 0; for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * Math.PI; put(j, cone(.045, .2, 5), M.steel, Math.cos(a) * .5, .1, -Math.sin(a) * .5); } j.rotation.y = s > 0 ? 0 : Math.PI; return j; }); return g;
  },
  vent() { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832, m = model('rockfire'); m.scale.setScalar(rnd(.3, .42)); m.position.set(Math.cos(a) * .62, -.04, Math.sin(a) * .62); m.rotation.y = rnd(0, 6); g.add(m); } g.hot = put(g, geo('hole', () => new THREE.CircleGeometry(.56, 20).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0x5a1406, toneMapped: false }), 0, .025); g.hot.castShadow = false; return g; },
  jet() { const g = new THREE.Group(), m = model('grate'); m.position.y = -.28; m.scale.set(.95, 1, 1.9); g.add(m); g.hot = put(g, geo('jh', () => new THREE.PlaneGeometry(.78, .66).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0x3a0c06, transparent: true, opacity: .55, toneMapped: false, depthWrite: false }), 0, .03); g.hot.castShadow = false; return g; },
  icicle() { const g = new THREE.Group(), o = put(g, geo('ck', () => new THREE.PlaneGeometry(2.2, 2.2).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ map: crackTex, color: 0x2f6f9c, transparent: true, opacity: .6, depthWrite: false }), 0, .026); o.rotation.y = rnd(0, 6); o.castShadow = false; for (let i = 0; i < 3; i++) { const s = model('icespike'), a = rnd(0, 6); s.scale.setScalar(rnd(.16, .26)); s.position.set(Math.cos(a) * .75, 0, Math.sin(a) * .75); g.add(s); } return g; },
  gate(alongX) { const g = new THREE.Group(); for (const o of [-.33, 0, .33]) { const x = alongX ? o : 0, z = alongX ? 0 : o; put(g, cyl(.06, .06, 1.35, 8), M.dark, x, .68, z); put(g, cone(.09, .24, 8), M.steel, x, 1.45, z); } for (const y of [.4, 1]) put(g, alongX ? box(1, .08, .08, .02) : box(.08, .08, 1, .02), M.dark, 0, y); return g; },
  // Cổng dịch chuyển: vòm đá có xoáy sáng, trước mặt là vòng phép với mũi tên chạy vào cổng. bars: song sắt khi cổng khóa
  portal() {
    const g = new THREE.Group(), a = new THREE.Group(), glowing = (map, o = 1) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: o, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    a.position.z = -1; a.rotation.x = -.3; g.add(a); const st = model('arch'); a.add(st); g.lit = st.children[1].material = lit.clone();
    g.dark = put(a, geo('vor', () => new THREE.CircleGeometry(1.62, 40)), new THREE.MeshBasicMaterial({ color: 0x120a24 }), 0, 1.72, -.06, [1, 1.05, 1]);
    g.swirl = [put(a, geo('vor', 0), glowing(vortexTex), 0, 1.72, -.02), put(a, geo('vor', 0), glowing(vortexTex, .75), 0, 1.72, .02, [.66, .66, 1])]; g.core = put(a, geo('vor', 0), glowing(tex.glow), 0, 1.72, .05, [.5, .5, 1]);
    g.bars = new THREE.Group(); a.add(g.bars); for (let i = -3; i <= 3; i++) { const h = 1.75 + Math.sqrt(1 - (i / 4) ** 2) * 1.35; put(g.bars, cyl(.055, .055, h, 8), M.dark, i * .42, h / 2, .16); } for (const y of [.75, 1.7]) put(g.bars, box(3, .12, .1, .03), M.dark, 0, y, .16); put(g.bars, box(.5, .46, .2, .05), M.gold, 0, 1.25, .24); put(g.bars, torus(.17, .05, Math.PI), M.steel, 0, 1.47, .24);
    g.pad = put(g, geo('pad', () => new THREE.PlaneGeometry(3, 3).rotateX(-Math.PI / 2)), glowing(padTex), 0, .035, 0);
    g.arrows = [0, 1, 2].map(i => put(g, geo('chev', () => new THREE.ShapeGeometry(new THREE.Shape([[-.42, 0], [0, .36], [.42, 0], [.42, .2], [0, .56], [-.42, .2]].map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2)), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false }), 0, .06, 1.9 - i * .55));
    g.beam = put(g, geo('beam', () => new THREE.CylinderGeometry(1.15, 1.25, 2.6, 32, 1, true)), glowing(beamTex, .5), 0, 1.3, 0); g.beam.material.blending = THREE.AdditiveBlending;
    for (const o of [g.dark, ...g.swirl, g.core, g.pad, ...g.arrows, g.beam]) o.castShadow = o.receiveShadow = false; return g;
  },
};
const vortexTex = canvasTex(512, 512, (g, w) => {
  const c = w / 2; g.translate(c, c); const r = g.createRadialGradient(0, 0, 0, 0, 0, c); r.addColorStop(0, '#f4fbff'); r.addColorStop(.22, '#8fdcff'); r.addColorStop(.55, '#6a45ff'); r.addColorStop(.9, '#3a1390'); r.addColorStop(1, 'rgba(40,10,110,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, c, 0, 7); g.fill();
  for (let k = 0; k < 10; k++) { g.strokeStyle = ['rgba(190,240,255,.85)', 'rgba(30,8,90,.6)', 'rgba(205,130,255,.75)', 'rgba(30,8,90,.5)', 'rgba(120,200,255,.6)'][k % 5]; for (let i = 0; i < 46; i++) { const f = i / 46, q = j => { const u = j / 46, a = k / 10 * 6.2832 + u * 3.6, d = 18 + u * (c - 30); return [Math.cos(a) * d, Math.sin(a) * d]; }; g.lineWidth = 3 + 20 * Math.sin(f * Math.PI); g.lineCap = 'round'; g.beginPath(); g.moveTo(...q(i)); g.lineTo(...q(i + 1)); g.stroke(); } }
}, false);
const padTex = canvasTex(512, 512, (g, w) => {
  g.translate(w / 2, w / 2); const r = g.createRadialGradient(0, 0, 40, 0, 0, 215); r.addColorStop(0, 'rgba(120,90,255,.55)'); r.addColorStop(1, 'rgba(90,60,220,.18)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, 215, 0, 7); g.fill();
  g.strokeStyle = '#b9ecff'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 215, 0, 7); g.stroke(); g.strokeStyle = '#a77bff'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 178, 0, 7); g.stroke();
  g.fillStyle = '#d9f6ff'; for (let i = 0; i < 16; i++) { g.save(); g.rotate(i / 16 * 6.2832); g.translate(0, -197); g.fillRect(-3, -12, 6, 24); g.fillRect(-9, i % 3 * 7 - 9, 18, 5); g.restore(); }
}, false);
const beamTex = canvasTex(64, 256, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(120,90,255,0)'); r.addColorStop(1, 'rgba(150,200,255,.75)'); g.fillStyle = r; g.fillRect(0, 0, w, h); });

/* Chụp ảnh vũ khí 3D làm icon HUD */
export function portraits(kinds) {                 // ảnh chân dung để chọn nhân vật
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(144, 144); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.5;
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 20); s.add(new THREE.HemisphereLight(0xffffff, 0x665544, 2)); const d = new THREE.DirectionalLight(0xfff0d0, 3); d.position.set(-2, 3, 4); s.add(d);
  const out = kinds.map(k => { const m = makeUnit(k, null), u = { model: m, hero: true, x: 0, z: 0, vx: 0, vz: 0, aim: .32 }; for (let i = 0; i < 9; i++) poseUnit(u, 1 / 60); s.add(m.root); m.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m.mesh), top = b.max.y, h = top * .66; cam.position.set(0, top - h * .42, h / .42); cam.lookAt(0, top - h * .5, 0); r.render(s, cam); s.remove(m.root); return r.domElement.toDataURL(); });
  r.dispose(); r.forceContextLoss(); return out;
}
export function mugs(list) {                       // ảnh cả người cho album: [loại quái, vũ khí, loại tinh anh]
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(144, 144); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.5;
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30); s.add(new THREE.HemisphereLight(0xffffff, 0x665544, 2)); const d = new THREE.DirectionalLight(0xfff0d0, 3); d.position.set(-2, 3, 4); s.add(d);
  const out = list.map(([k, w, el]) => { const m = makeUnit(k, w); if (el) { m.mesh.geometry.computeBoundingBox(); eliteLook(m, el); } const u = { model: m, x: 0, z: 0, vx: 0, vz: 0, aim: k === 'wolf' ? .9 : .4, id: 0 }; for (let i = 0; i < 9; i++) poseUnit(u, 1 / 60); s.add(m.root); m.root.updateMatrixWorld(true); m.mesh.computeBoundingBox(); const b = new THREE.Box3().setFromObject(m.mesh), c = b.getCenter(new THREE.Vector3()), h = Math.max(b.max.y - b.min.y, (b.max.x - b.min.x) * .92) * (el ? .72 : .58); cam.left = cam.bottom = -h; cam.right = cam.top = h; cam.updateProjectionMatrix(); cam.position.set(0, c.y + 2.2 + (el ? h * .12 : 0), 9); cam.lookAt(c.x, c.y + (el ? h * .12 : 0), 0); r.render(s, cam); s.remove(m.root); return r.domElement.toDataURL(); });
  r.dispose(); r.forceContextLoss(); return out;
}
export function weaponIcons(ids, more = {}) {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); r.setSize(160, 160);
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-.75, .75, .75, -.75, .1, 10); cam.position.set(0, 0, 4);
  s.add(new THREE.HemisphereLight(0xffffff, 0x665544, 3)); const d = new THREE.DirectionalLight(0xfff0d0, 3); d.position.set(-1, 2, 3); s.add(d);
  const out = {};
  for (const id of [...ids, ...Object.keys(more)]) {
    const g = more[id]?.() ?? makeWeapon(id), h = new THREE.Group(); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3());
    g.position.sub(c); h.add(g); const pet = id === 'horse' || id === 'chicken'; h.rotation.set(.35, .35, more[id] ? 0 : pet ? -Math.PI / 2 : 2.35); h.scale.setScalar((id === 'book' ? 1 : id === 'bananas' || id === 'sling' || pet ? 1.15 : 1.35) / Math.max(b.max.y - b.min.y, b.max.x - b.min.x)); s.add(h); r.render(s, cam); out[id] = r.domElement.toDataURL(); s.remove(h);
  }
  r.dispose(); r.forceContextLoss(); return out;
}
