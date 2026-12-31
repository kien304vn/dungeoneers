// Hiệu ứng: quầng sáng, khói, vết trên sàn, vệt đạn, bóng mờ, đèn. Tất cả vẽ theo lô nên thêm nhiều vẫn nhẹ.
import * as THREE from 'three';
import { freeze } from './rig.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const phone = matchMedia('(pointer:coarse)').matches;

/* ---------- 8 hình trắng trong một tấm, màu tô lúc vẽ ---------- */
export const GLOW = 0, SMOKE = 1, STAR = 2, SCORCH = 3, TAIL = 4, FROST = 5, SPLAT = 6, RAY = 7;
const atlas = (() => {
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d'), W = a => `rgba(255,255,255,${a})`;
  const cell = (i, f) => { g.save(); g.beginPath(); g.rect(i % 4 * S, (i >> 2) * S, S, S); g.clip(); g.translate(i % 4 * S + S / 2, (i >> 2) * S + S / 2); f(); g.restore(); };
  const soft = (x, y, r, a, h = 0) => { const q = g.createRadialGradient(x, y, r * h, x, y, r); q.addColorStop(0, W(a)); q.addColorStop(.4, W(a * .5)); q.addColorStop(1, W(0)); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  cell(GLOW, () => soft(0, 0, 122, 1));
  cell(SMOKE, () => { for (let i = 0; i < 16; i++) { const a = i * 2.4, d = i * 3.6; soft(Math.cos(a) * d, Math.sin(a) * d, 58, .42, .3); } });
  cell(STAR, () => { soft(0, 0, 50, 1); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); const l = i % 2 ? 62 : 118, q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, W(1)); q.addColorStop(1, W(0)); g.fillStyle = q; g.beginPath(); g.moveTo(0, -11); g.lineTo(l, 0); g.lineTo(0, 11); g.fill(); g.restore(); } });
  cell(SCORCH, () => { soft(0, 0, 92, 1, .25); for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), d = rnd(35, 82); soft(Math.cos(a) * d, Math.sin(a) * d, rnd(14, 32), .6); } for (let i = 0; i < 13; i++) { g.save(); g.rotate(i / 13 * TAU + rnd(-.15, .15)); g.fillStyle = W(.4); g.beginPath(); g.moveTo(40, -7); g.lineTo(rnd(92, 122), 0); g.lineTo(40, 7); g.fill(); g.restore(); } });
  cell(TAIL, () => { for (let y = -124; y < 124; y += 2) { const k = (124 - y) / 248, w = 8 + 74 * k ** .8, q = g.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, W(0)); q.addColorStop(.5, W(k ** 1.7)); q.addColorStop(1, W(0)); g.fillStyle = q; g.fillRect(-w, y, w * 2, 2); } });   // đầu sáng ở phía trên
  cell(FROST, () => { soft(0, 0, 112, .4); g.strokeStyle = W(.85); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.save(); g.rotate(i / 9 * TAU + rnd(-.12, .12)); const l = rnd(82, 116); g.lineWidth = 5; g.beginPath(); g.moveTo(8, 0); g.lineTo(l, 0); g.stroke(); g.lineWidth = 3; for (let d = 26; d < l - 8; d += 20) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 14, s * 13); g.stroke(); } g.restore(); } });
  cell(SPLAT, () => { g.fillStyle = W(.9); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, d = rnd(28, 58); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, rnd(16, 30), 0, 7); g.fill(); } g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); for (let i = 0; i < 11; i++) { const a = rnd(0, TAU), d = rnd(86, 112); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, rnd(4, 11), 0, 7); g.fill(); } });
  cell(RAY, () => { const q = g.createLinearGradient(0, 122, 0, -122); q.addColorStop(0, W(.9)); q.addColorStop(1, W(0)); g.fillStyle = q; for (const [x, w] of [[-52, 22], [-14, 30], [30, 18], [62, 12]]) g.fillRect(x - w / 2, -122, w, 244); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
})();

/* ---------- một lô tấm hình: nằm trên sàn hoặc quay mặt về máy quay ---------- */
const FLAT = 8;
class Batch {
  constructor(n, add, order) {
    const q = new THREE.PlaneGeometry(1, 1), g = this.g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); this.max = n; this.n = 0;
    for (const [k, s] of [['iP', 3], ['iS', 4], ['iC', 4]]) { const a = this[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { map: { value: atlas } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec3 iP; attribute vec4 iS; attribute vec4 iC; varying vec2 vU; varying vec4 vC;
        void main() { float lie = step(7.5, iS.w), cell = iS.w - lie * 8., c = cos(iS.z), s = sin(iS.z); vec2 p = position.xy * iS.xy;
          vec4 a = viewMatrix * vec4(iP + vec3(p.x * c + p.y * s, 0., p.y * c - p.x * s), 1.), b = viewMatrix * vec4(iP, 1.); b.xy += vec2(p.x * c - p.y * s, p.x * s + p.y * c);
          gl_Position = projectionMatrix * mix(b, a, lie); vC = iC; vU = (vec2(mod(cell, 4.), 1. - floor(cell / 4.)) + .004 + uv * .992) / vec2(4., 2.); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec4 vC; void main() { float a = texture2D(map, vU).a * vC.a; if (a < .003) discard; gl_FragColor = vec4(vC.rgb, a);
        #include <colorspace_fragment>
        }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
  }
  put(cell, x, y, z, sx, sy, rot, c, a) { const n = this.n; if (n >= this.max || a <= .004) return; this.n++; this.iP.array.set([x, y, z], n * 3); this.iS.array.set([sx, sy, rot, cell], n * 4); this.iC.array.set([c[0], c[1], c[2], a], n * 4); }
  done() { this.g.instanceCount = this.n; for (const k of ['iP', 'iS', 'iC']) { this[k].clearUpdateRanges(); this[k].addUpdateRange(0, this.n * this[k].itemSize); this[k].needsUpdate = true; } this.mesh.visible = this.n > 0; this.n = 0; }
}
const colors = new Map(), tmpC = new THREE.Color(), rgb = h => { let c = colors.get(h); if (!c) { tmpC.set(h); colors.set(h, c = [tmpC.r, tmpC.g, tmpC.b]); } return c; };

// Ánh sáng của từng loại đạn: màu, cỡ quầng trên sàn, độ sáng quầng, sức đèn thật (0 = không dùng đèn), độ dài vệt
export const SOLID = ['moon', 'word', 'rainbow'];   // đạn tự vẽ, không theo lô
const SHINE = {
  arrow: [0xfff0d0, 0, 0, 0, .9], axe: [0xdfe8ff, 0, 0, 0, .5], bone: [0x9fe8ff, 1.3, .22, 0, .8], dart: [0x9fe04a, 1.1, .24, 0, .8],
  fire: [0xff5a10, 3, .5, 16, 1.1], ice: [0x58c8ff, 1.6, .4, 0, 1], spark: [0xffdf50, 2.3, .5, 12, 1.3], venom: [0x8df03a, 1.6, .36, 0, 1.1], star: [0x86b8ff, 2, .46, 6, 1.4], hex: [0x86f03a, 2.8, .5, 14, 1.1], moon: [0xff4a20, 3, .26, 14, 0],
  shuriken: [0xcfe0ff, 1.1, .2, 0, .9], carrot: [0xff9a40, 1.2, .26, 0, .7], ward: [0x8fb4ff, 1.7, .4, 6, .9], prism: [0xd08cff, 2, .5, 8, 1.2], phoenix: [0xff8a20, 3, .55, 16, 1.6],
  ball: [0xff8a50, 1, .2, 0, .9], sawblade: [0xcfe0ff, 1.4, .24, 0, 1], storm: [0xffd840, 2.6, .34, 10, 0],
  book: [0xffe6a0, 1.5, .28, 0, .9], pebble: [0xd8dee8, .6, .12, 0, .7], javelin: [0xf0e0c0, 0, 0, 0, 1.1],
  poo: [0xc08a40, 1.5, .2, 0, .8], bigpoo: [0xd09a40, 3, .28, 8, 1.4], banana: [0xffe04a, 1.1, .22, 0, .6], egg: [0xfff0c0, .8, .16, 0, .6], goldegg: [0xffc428, 2.2, .5, 10, 1.2], slipper: [0xfff0c0, 1.3, .24, 0, 1], spine: [0xd8e060, .9, .2, 0, .7], word: [0xff7ac0, 2.2, .22, 0, 0], rainbow: [0xffb0e0, 1.8, .3, 8, 0],
  popcorn: [0xffe9a0, .9, .2, 0, .6], pea: [0x7fe04a, 1.2, .3, 0, .9], duck: [0xffd83a, 1.3, .24, 0, .8], pip: [0xff5a5a, .7, .16, 0, .6], vial0: [0xff5a5a, 1.4, .28, 0, .8], vial1: [0xff4a84, 1.8, .34, 0, .9], vial2: [0x5aa0ff, 1.4, .28, 0, .8], vial3: [0x7a7aff, 1.8, .34, 0, .9], vial4: [0x8af06a, 1.4, .28, 0, .8], vial5: [0xd08cff, 1.4, .28, 0, .8], vial6: [0xff9a4e, 1.4, .28, 0, .8], vial7: [0x8ff0e8, 1.4, .28, 0, .8], vial8: [0xffb8ec, 1.4, .28, 0, .8], vial: [0xbfe8ff, 1.2, .26, 0, .8], bigvial: [0xbfe8ff, 1.7, .32, 0, .9],
  orb: [0xff2048, 1.5, .42, 0, .7], bolt: [0xff2048, 1.2, .34, 0, .9], foebone: [0xff2048, 1.4, .36, 0, .7], thorn: [0xff2048, 1.2, .32, 0, .8], shard: [0xff2060, 1.3, .32, 0, .8], ember: [0xff4a18, 1.7, .44, 0, .8],
};

export function makeFx(scene, SHOT) {
  const dim = new Batch(phone ? 220 : 420, false, 1), lum = new Batch(phone ? 360 : 700, true, 2); scene.add(dim.mesh, lum.mesh);
  let ents = [], scars = [], flashes = [], ghosts = [], warm = 2;
  const lights = Array.from({ length: phone ? 2 : 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 9, 1.4); scene.add(l); return l; });

  /* ---------- đạn: mỗi phần của mỗi loại đạn là một lô ---------- */
  const kinds = {}, CAP = 260, o3 = new THREE.Object3D(), mx = new THREE.Matrix4(), free = [];
  for (const k in SHOT) { if (SOLID.includes(k)) continue; const root = SHOT[k](), parts = []; root.updateMatrixWorld(true); root.traverse(m => { if (!m.isMesh) return; const im = new THREE.InstancedMesh(m.geometry, m.material.clone(), CAP); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = !m.material.isMeshBasicMaterial || k === 'orb' && !parts.length; im.count = 0; scene.add(im); parts.push({ im, m: m.matrixWorld.clone() }); }); kinds[k] = { parts, n: 0 }; }

  const fx = {
    // Một tấm hình bay: s0 → s1 là cỡ lúc đầu và lúc cuối
    add(e) { const l = ents; if (l.length > (phone ? 260 : 520)) l.shift(); l.push({ y: .8, vx: 0, vy: 0, vz: 0, drag: 0, rot: 0, vr: 0, a: 1, t: 0, life: .4, cell: GLOW, fade: 1, ...e, c: rgb(e.c) }); },
    glow(x, y, z, c, from, to, life, a = 1) { fx.add({ x, y, z, c, s0: from, s1: to, life, a }); },
    smoke(x, z, n, size, c = 0x6b625c, a = .5, y = .4) { if (phone) n = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const q = rnd(0, TAU), v = rnd(.3, 1) * size; fx.add({ cell: SMOKE, dim: 1, x: x + Math.sin(q) * size * .25, y: y + rnd(0, .3), z: z + Math.cos(q) * size * .25, vx: Math.sin(q) * v, vz: Math.cos(q) * v, vy: rnd(.5, 1.4), drag: 2.4, c, a: a * rnd(.7, 1), s0: size * .5, s1: size * rnd(1.1, 1.7), rot: rnd(0, TAU), vr: rnd(-.8, .8), life: rnd(.55, 1.05) }); } },
    flame(x, y, z, size = .5) { const d = Math.random() < .6; fx.add({ dim: d, cell: d ? SMOKE : GLOW, x: x + rnd(-.18, .18), y, z: z + rnd(-.18, .18), c: d ? (Math.random() < .5 ? 0xff5a10 : 0xff9020) : 0xff7a20, vy: rnd(1, 2), s0: size, s1: .05, a: d ? .9 : .5, rot: rnd(0, 6), life: rnd(.25, .45) }); },
    star(x, y, z, c, size, life = .1, a = 1) { fx.add({ cell: STAR, x, y, z, c, s0: size, s1: size * .55, rot: rnd(0, TAU), life, a }); },
    // Chùm tia văng theo hướng đòn đánh
    burst(x, y, z, c, a, n, speed = 9, spread = .7) { for (let i = 0; i < n; i++) { const q = a + rnd(-spread, spread), v = speed * rnd(.45, 1.1); fx.add({ cell: TAIL, flat: 1, x, y: y + rnd(-.15, .2), z, vx: Math.sin(q) * v, vz: Math.cos(q) * v, drag: 7, c, rot: q, s0: .16, s1: .05, long: rnd(.5, .9), life: rnd(.13, .24), a: .95 }); } },
    ray(x, z, c, size = 1.4, life = 1) { fx.add({ cell: RAY, x, y: 1.15, z, c, s0: size, s1: size * 1.25, tall: 1.7, life, a: .75 }); },
    scar(kind, x, z, size, c, life = 9) { size = Math.min(size, 5); const old = scars.find(s => s.cell === kind && Math.hypot(s.x - x, s.z - z) < (s.size + size) * .22); if (old) { old.t = Math.min(old.t, .3); old.size = Math.max(old.size, size); return; }   // cháy chồng chỗ cũ thì làm mới vết cũ, không đậm thêm
      if (scars.length > (phone ? 14 : 30)) scars.shift(); scars.push({ cell: kind, x, z, size, c: rgb(c), rot: rnd(0, TAU), t: 0, life, a: kind === SCORCH ? .62 : kind === FROST ? .6 : .42 }); },
    light(x, z, c, power, life, y = 1.3) { flashes.push({ x, y, z, c, power, t: 0, life }); if (flashes.length > 24) flashes.shift(); },
    boom(x, z, size, c) {
      fx.light(x, z, c, 34 + size * 14, .42, 1.6); fx.glow(x, .8, z, 0xffffff, size * 1.5, size * 2.1, .1); fx.glow(x, .8, z, c, size * 1.4, size * 3.2, .34, .55); fx.star(x, .9, z, 0xfff2c8, size * 2.4, .12);
      for (let i = 0; i < (phone ? 5 : 9); i++) { const q = rnd(0, TAU), v = rnd(.5, 1.7) * size; fx.add({ dim: i % 3 > 0, cell: i % 3 ? SMOKE : GLOW, rot: q, x, y: .6, z, vx: Math.sin(q) * v, vz: Math.cos(q) * v, vy: rnd(.6, 2.4), drag: 3, c: i % 3 ? c : 0xffc060, s0: size * rnd(.7, 1.05), s1: size * .2, life: rnd(.26, .5), a: i % 3 ? 1 : .7 }); }
      fx.smoke(x, z, 7, size * .85, 0x4a423e, .55); fx.scar(SCORCH, x, z, size * 1.9, 0x0d0907);
    },
    ice(x, z, size) { fx.scar(FROST, x, z, size * 2, 0xd4f3ff, 6); fx.light(x, z, 0x6fd0ff, 26, .35); fx.star(x, .8, z, 0xc8f2ff, size * 1.6, .16); fx.smoke(x, z, 4, size * .5, 0xcfeeff, .3, .2); },
    dust(x, z, n = 1, size = .4) { fx.smoke(x, z, n, size, 0xa89a88, .3, .08); },
    // Bóng mờ của nhân vật khi lướt
    ghost(root, color) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .34, depthWrite: false }); root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh || o.material.transparent || !o.visible) return; const own = o.isSkinnedMesh && freeze(o), q = new THREE.Mesh(own || o.geometry, m); if (own) (g.own ??= []).push(own); q.matrixAutoUpdate = false; q.matrix.copy(o.matrixWorld); g.add(q); }); scene.add(g); ghosts.push({ g, m, t: 0 }); if (ghosts.length > (phone ? 3 : 10)) drop(0); },
    proxy() { return free.pop() ?? new THREE.Object3D(); }, release(o) { if (!o.isMesh && free.length < 300) free.push(o); },
    clear() { ents = []; scars = []; flashes = []; while (ghosts.length) drop(0); },
    count: () => ({ ents: ents.length, scars: scars.length, ghosts: ghosts.length }),

    /* ---------- mỗi khung hình ---------- */
    frame(dt, { cam, time, shots, torches, zones, lamp = 0xff8a30, air, fog }) {
      const keep = []; for (const e of ents) { e.t += dt; const k = e.t / e.life; if (k >= 1) continue; keep.push(e); const d = Math.exp(-e.drag * dt); e.vx *= d; e.vy *= d; e.vz *= d; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; e.rot += e.vr * dt; const s = e.s0 + (e.s1 - e.s0) * (1 - (1 - k) ** 2); (e.dim ? dim : lum).put(e.cell + (e.flat ? FLAT : 0), e.x, e.y, e.z, s, e.long ? e.long * (1 - k * .6) : s * (e.tall ?? 1), e.rot, e.c, e.a * (1 - k)); } ents = keep;
      scars = scars.filter(s => (s.t += dt) < s.life); for (const s of scars) dim.put(s.cell + FLAT, s.x, .028, s.z, s.size * Math.min(1, .6 + s.t * 5), s.size * Math.min(1, .6 + s.t * 5), s.rot, s.c, s.a * Math.min(1, (s.life - s.t) / 2.5));
      for (let i = ghosts.length - 1; i >= 0; i--) { const g = ghosts[i]; g.t += dt; g.m.opacity = .34 * (1 - g.t / .28); if (g.t >= .28) drop(i); }
      // đạn: thân, quầng sáng trên sàn, vệt đuôi
      const want = []; for (const k in kinds) kinds[k].n = 0;
      for (const s of shots) {
        const k = kinds[s.shot], h = SHINE[s.shot]; if (k && k.n < CAP) { o3.position.copy(s.o.position); o3.rotation.copy(s.o.rotation); o3.updateMatrix(); for (const p of k.parts) p.im.setMatrixAt(k.n, mx.multiplyMatrices(o3.matrix, p.m)); k.n++; } if (!h) continue;
        const c = rgb(s.c ?? h[0]); if (h[1]) { lum.put(GLOW + FLAT, s.x, .05, s.z, h[1], h[1], 0, c, h[2]); lum.put(GLOW, s.x, .78, s.z, h[1] * .5, h[1] * .5, 0, c, h[2]); }
        if (h[4] && !s.back) { const v = Math.hypot(s.vx, s.vz) || 1, l = Math.min(h[4] * (s.foe ? 1 : 1.25), s.t * v), a = Math.atan2(s.vx, s.vz); lum.put(TAIL + FLAT, s.x - s.vx / v * l * .5, .72, s.z - s.vz / v * l * .5, .34, l, a, c, h[1] ? .6 : .22); }
        if (h[3]) want.push({ x: s.x, y: 1.1, z: s.z, c: s.c ?? h[0], p: h[3] });
      }
      for (const k in kinds) for (const p of kinds[k].parts) { p.im.count = kinds[k].n; p.im.visible = kinds[k].n > 0 || warm > 0; if (kinds[k].n) { p.im.instanceMatrix.clearUpdateRanges(); p.im.instanceMatrix.addUpdateRange(0, kinds[k].n * 16); p.im.instanceMatrix.needsUpdate = true; } } if (warm > 0) warm--;
      for (const z of zones) { const c = rgb(z.kind === 'heal' ? 0xffd870 : z.c), a = Math.min(1, z.t) * (.2 + Math.sin(time * 3) * .04); lum.put(GLOW + FLAT, z.x, .06, z.z, z.R * 2.6, z.R * 2.6, 0, c, a); if (z.kind === 'heal') want.push({ x: z.x, y: 1.4, z: z.z, c: 0xffd070, p: 9 * Math.min(1, z.t) }); else if (z.kind === 'blaze') { if (Math.random() < dt * 34) { const q = rnd(0, TAU), d = Math.sqrt(Math.random()) * z.R * .85; fx.flame(z.x + Math.sin(q) * d, .15, z.z + Math.cos(q) * d, .75); } want.push({ x: z.x, y: .9, z: z.z, c: 0xff7a20, p: 10 * Math.min(1, z.t) }); } else if (Math.random() < dt * 9) { const q = rnd(0, TAU), d = Math.sqrt(Math.random()) * z.R * .8; fx.smoke(z.x + Math.sin(q) * d, z.z + Math.cos(q) * d, 1, 1, z.kind === 'spore' ? 0xa070c0 : 0x6fae2c, .32, .15); } }
      for (const t of torches) { const d = Math.abs(t.x - cam.x); if (d < 17 && Math.abs(t.z - cam.z) < 14) { const f = .3 + Math.sin(time * 12 + t.x * 3) * .04; lum.put(GLOW, t.x, 1.5, t.z, 1.5, 1.5, 0, rgb(lamp), f); lum.put(GLOW + FLAT, t.x, .045, t.z + .5, 3.6, 3, 0, rgb(lamp), f * .55); } }
      // Không khí từng khu: bụi sáng, đom đóm và lá rơi, tuyết, tàn lửa
      const mod = (v, n) => (v % n + n) % n, M = air === 'ice' ? 90 : air ? 56 : 40, cnt = phone ? M * .4 : M; for (let i = 0; i < cnt; i++) {
        const wind = air === 'ice' ? .9 : .1, x = cam.x + mod(i * 7.31 + time * (wind + i % 5 * .06) - cam.x, 28) - 14, z = cam.z + mod(i * 11.7 + time * (air === 'ice' ? .35 : .07) - cam.z, 22) - 11, up = mod(i * .37 + time * (air === 'fire' ? .9 + i % 4 * .3 : air === 'ice' ? -1.3 - i % 3 * .3 : .05), air === 'fire' || air === 'ice' ? 5 : 2.4), tw = Math.sin(time * 1.3 + i);
        if (air === 'ice') dim.put(GLOW, x + Math.sin(time + i) * .3, .1 + up, z, .13, .13, 0, rgb(0xffffff), .75); else if (air === 'fire') lum.put(GLOW, x + Math.sin(time * 2 + i) * .3, .1 + up, z, .11, .11, 0, rgb(i % 3 ? 0xff7a20 : 0xffc040), .8 * (1 - up / 5));
        else if (air === 'forest' && i % 3 === 0) dim.put(SPLAT, x + tw * .6, mod(i * .9 - time * .55, 5), z, .2, .1, time * 1.5 + i, rgb(i % 2 ? 0x9ab84a : 0xd8a040), .85); else lum.put(GLOW, x, .6 + up, z, air ? .16 : .09, air ? .16 : .09, 0, rgb(air ? 0xc8ff70 : 0xffdca0), .34 + tw * (air ? .34 : .22));
      }
      if (fog) for (let i = 0; i < (phone ? 9 : 18); i++) { const x = cam.x + mod(i * 9.7 + time * (.25 + i % 4 * .09) - cam.x, 34) - 17, z = cam.z + mod(i * 13.3 + time * .08 - cam.z, 26) - 13; dim.put(GLOW, x, .7 + i % 3 * .4, z, 9 + i % 4, 3.6, 0, rgb(fog), .13 + Math.sin(time * .5 + i) * .04); }   // sương là là trên mặt đất
      flashes = flashes.filter(f => (f.t += dt) < f.life); for (const f of flashes) want.push({ ...f, p: f.power * (1 - f.t / f.life) ** 2 });
      want.sort((a, b) => b.p - a.p); lights.forEach((l, i) => { const w = want[i]; l.intensity = w ? w.p : 0; if (w) { l.position.set(w.x, w.y, w.z); l.color.set(w.c); } });
      dim.done(); lum.done();
    },
  };
  function drop(i) { const [g] = ghosts.splice(i, 1); scene.remove(g.g); g.m.dispose(); for (const o of g.g.own ?? []) o.dispose(); }
  return fx;
}

/* ---------- vệt chém: đậm ở mũi kiếm, tan dần về đuôi ---------- */
const arcs = new Map();
export function arcGeo(arc, side, inner) {
  const key = arc.toFixed(2) + side + inner; if (arcs.has(key)) return arcs.get(key); const n = 26, pos = [], col = [], ix = [], rows = [[inner, 0], [inner + (1 - inner) * .55, .5], [.96, 1], [1.03, 0]];
  for (let i = 0; i <= n; i++) { const k = i / n, t = -arc / 2 + arc * (side > 0 ? k : 1 - k); for (const [r, a] of rows) { pos.push(Math.cos(t) * r, 0, -Math.sin(t) * r); col.push(1, 1, 1, a * k ** 1.5); } if (i < n) for (let j = 0; j < 3; j++) { const p = i * 4 + j; ix.push(p, p + 4, p + 1, p + 1, p + 4, p + 5); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix); arcs.set(key, g); return g;
}
export { clamp };
