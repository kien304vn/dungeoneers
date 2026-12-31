// Sinh hầm ngục ngẫu nhiên, dựng hình và xử lý va chạm. Ô thứ i có tâm tại tọa độ i.
import * as THREE from 'three';
import { tex, rugTex, circleTex, crackTex, surface, shape, skin, lamp, prop, rnd, box } from './models.js';

const PX = 27, PZ = 23, G = 3;
export const MW = G * PX + 6, MH = G * PZ + 6;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Mỗi tầng một khu. decor: vật nhỏ trên sàn, top: vật trên tường. lamp: màu đèn. Khu tự nhiên không có thảm và cờ
const CASTLE = { ground: 'floor', side: 'brick', top: 'top', pillar: 'pillar', wallUp: 'bonewall', spike: 'bonespike', lamp: 0xff8a30, sun: 0xffe2b0, sky: 0xcfd8ff, earth: 0x6b5442, light: 2.8, back: 0x0d0b10 };
export const THEMES = [
  { ...CASTLE, ban: ['ban_blue'], near: ['candles', 'keg'], name: 'Sảnh hiệp sĩ', ground: 'plank', floor: 0xffe6c8, wall: 0xa8907c, rug: ['#8f2b2b', '#4e1518'] },
  { ...CASTLE, ban: ['ban_red', 'ban_red2'], near: ['candles', 'keg', 'rubble', 'stackbox'], trap: ['saw'], tile: ['boost'], name: 'Hầm lâu đài', floor: 0xb9b2ae, wall: 0x9a94a6, rug: ['#8f2b2b', '#4e1518'] },
  { ...CASTLE, ban: ['ban_green'], near: ['grave1', 'grave2', 'coffin', 'skullcandle', 'grave1'], trap: ['totem'], tile: ['bog', 'web'], tomb: true, name: 'Mộ cổ rêu phong', floor: 0x9db08e, wall: 0x7d9080, rug: ['#2f6b4c', '#173527'] },
  { wild: 'forest', trap: ['snare'], tile: ['bog', 'web'], name: 'Rừng nguyền', ground: 'grass', side: 'hedge', top: 'moss', floor: 0xc9d2b4, wall: 0xb4c8a0, pillar: 'trunk', wallTop: ['pine1', 'pine2', 'oak1', 'dead3'], decor: ['fern', 'rock1'], torch: 'shroomlamp', wallUp: 'rootwall', spike: 'rootspike', lamp: 0x6dffb0, sun: 0xfff0b8, sky: 0xd4f0d0, earth: 0x4e6a3a, light: 2.7, back: 0x0a120c, ring: ['rgba(72,60,40,.6)', '#b8d86a'] },
  { wild: 'ice', trap: ['icicle'], tile: ['boost'], name: 'Hang băng', ground: 'ice', side: 'icewall', top: 'snow', floor: 0xa4b8cc, wall: 0xa8bcd4, pillar: 'icepillar', wallTop: ['spire', 'snow1', 'snow2'], decor: ['rockice', 'snowrock'], torch: 'icelamp', wallUp: 'icewall', spike: 'icespike', lamp: 0x58c8ff, sun: 0xdcebff, sky: 0xb8d4ff, earth: 0x4a6486, light: 2.3, back: 0x080d18, ring: ['rgba(40,80,125,.55)', '#c8f2ff'] },
  { wild: 'fire', trap: ['vent'], tile: ['boost'], name: 'Lòng núi lửa', ground: 'ash', side: 'rock', top: 'char', floor: 0xc0b0aa, wall: 0xa8949a, pillar: 'basalt', wallTop: ['crag', 'dead1', 'dead2'], decor: ['cinder', 'rockfire'], spike: 'bonespike', lamp: 0xff6a20, sun: 0xffc896, sky: 0xffc8b0, earth: 0x9a4a2c, light: 3.1, back: 0x140706, ring: ['rgba(40,16,16,.6)', '#ff8a30'] },
  { ...CASTLE, ban: ['ban_dark'], near: ['skullcandle', 'post', 'rubble', 'candles'], trap: ['jet', 'saw'], tile: ['boost', 'web'], tomb: true, name: 'Điện Hắc Vương', floor: 0xb08f8a, wall: 0x7c6470, rug: ['#5a2470', '#2c1038'] },
  // Tầng khó sau Hắc Kỵ Vương
  { wild: 'ruin', fog: 0xcfe6f2, trap: ['totem'], tile: ['web'], name: 'Phế tích golem', ground: 'floor', side: 'brick', top: 'moss', floor: 0xa9bab4, wall: 0x8fa29c, pillar: 'pillar', wallTop: ['oak1', 'pine2', 'pine1'], decor: ['fern', 'rock1'], torch: 'icelamp', wallUp: 'icewall', spike: 'icespike', lamp: 0x7fe8ff, sun: 0xdcecff, sky: 0xc4dce8, earth: 0x55685e, light: 2.3, back: 0x0a1215, ring: ['rgba(58,76,72,.6)', '#9fe8ff'] },
  // Ba khu ẩn, vào từ phòng bí mật
  { wild: 'forest', fog: 0x9ab86a, trap: ['snare'], tile: ['bog', 'bog', 'web'], name: 'Đầm lầy', ground: 'grass', side: 'hedge', top: 'moss', floor: 0x94a470, wall: 0x74885a, pillar: 'trunk', wallTop: ['dead1', 'dead3', 'dead2', 'oak1'], decor: ['fern', 'rock1'], torch: 'shroomlamp', wallUp: 'rootwall', spike: 'rootspike', lamp: 0xa8ff5a, sun: 0xdce8a4, sky: 0xacc89c, earth: 0x46542a, light: 2.1, back: 0x080d06, ring: ['rgba(60,70,30,.6)', '#a8d84a'] },
  { wild: 'cave', trap: ['saw'], tile: ['boost', 'boost'], name: 'Hang mỏ', ground: 'ash', side: 'rock', top: 'char', floor: 0xccb08a, wall: 0xa88e6c, pillar: 'basalt', wallTop: ['crag', 'rock1', 'rockice'], decor: ['rock1', 'rockice'], wallUp: 'bonewall', spike: 'bonespike', lamp: 0xffb050, sun: 0xffdfa8, sky: 0xd0b894, earth: 0x64482e, light: 2.4, back: 0x0c0805, ring: ['rgba(70,50,28,.6)', '#ffd060'] },
  { wild: 'grave', fog: 0xa8b4dc, trap: ['totem'], tile: ['web'], tomb: true, name: 'Nghĩa địa', ground: 'grass', side: 'brick', top: 'moss', floor: 0x98a2b4, wall: 0x7c8498, pillar: 'pillar', wallTop: ['dead1', 'dead2', 'dead3', 'pine2'], decor: ['grave1', 'grave2'], torch: 'icelamp', wallUp: 'bonewall', spike: 'bonespike', lamp: 0x8fa8ff, sun: 0xb4c4ff, sky: 0x96a6d4, earth: 0x343a52, light: 2.1, back: 0x07080f, ring: ['rgba(50,54,74,.6)', '#a8b8ff'] },
  // Màn ma, nằm giữa núi lửa và Hắc Kỵ Vương
  { wild: 'haunt', fog: 0xb8a4f0, trap: ['totem'], tile: ['web'], tomb: true, name: 'Lâu đài ma', ground: 'floor', side: 'brick', top: 'moss', floor: 0x9c90bc, wall: 0x84749c, pillar: 'pillar', wallTop: ['dead1', 'dead2', 'dead3'], decor: ['grave1', 'grave2', 'candles'], torch: 'icelamp', wallUp: 'bonewall', spike: 'bonespike', lamp: 0xa06bff, sun: 0xb8a8ff, sky: 0x9084c8, earth: 0x30284a, light: 2, back: 0x08060f, ring: ['rgba(58,44,84,.6)', '#c8a8ff'] },
];
// LAST: hạ trùm tầng này là thắng. HARDEST: tầng khó, đi tiếp hay không tùy người chơi. HIDE: các khu ẩn
export const LAST = 6, HARDEST = 7, HIDE = [8, 9, 10], HAUNT = 11;
export const idx = (x, z) => z * MW + x;
// Số ngẫu nhiên theo hạt giống: cùng hạt giống thì mọi máy dựng ra cùng một hầm
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// kind: 'duel' chỉ có phòng vào và phòng trùm, 'hide' là khu ẩn: hai phòng quái rồi tới kho báu
function layout(floor, R, kind) {
  if (!floor) return [{ gx: 1, gz: 1, type: 'start', cx: 3 + PX + 13, cz: 3 + PZ + 11, links: [], gates: [], seen: true, hw: 11, hh: 8, done: true }, { gx: 2, gz: 1, type: 'garden', cx: 3 + PX + 38, cz: 3 + PZ + 14, links: [], gates: [], seen: true, hw: 9, hh: 7, done: true }];   // tầng 0: sảnh hai tầng và khu vườn phía đông
  const pick = a => a[Math.floor(R() * a.length)], long = kind === 'hide' ? 4 : 5;
  if (kind === 'duel') { const mk = (gz, type, hw, hh) => ({ gx: 1, gz, type, cx: 3 + PX + 13, cz: 3 + gz * PZ + 11, links: [], gates: [], seen: false, hw, hh, done: type === 'start' }), a = mk(1, 'boss', 7 + Math.min(floor, 3), 5 + Math.min(floor, 3)), b = mk(2, 'start', 5, 4); a.links.push(b); b.links.push(a); return [b, a]; }
  for (;;) {
    const path = [[Math.floor(R() * G), Math.floor(R() * G)]], has = (x, z) => path.some(p => p[0] === x && p[1] === z);
    const free = (x, z) => x >= 0 && z >= 0 && x < G && z < G && !has(x, z);
    while (path.length < long) {
      const [x, z] = path.at(-1), o = DIRS.map(d => [x + d[0], z + d[1]]).filter(p => free(...p));
      if (!o.length) break; path.push(pick(o));
    }
    if (path.length < long) continue;
    const side = path.slice(1, long - 1).flatMap((p, i) => DIRS.map(d => [p[0] + d[0], p[1] + d[1], i + 1])).filter(p => free(p[0], p[1]));
    if (!side.length) continue;
    const types = kind === 'haunt' ? ['start', 'fight', 'fight', 'fight', 'vault'] : kind === 'hide' ? ['start', 'fight', 'fight', 'vault'] : ['start', 'fight', 'fight', 'fight', 'boss'];
    const room = ([gx, gz], type) => ({
      gx, gz, type, cx: 3 + gx * PX + 13, cz: 3 + gz * PZ + 11, links: [], gates: [], seen: false,
      hw: type === 'secret' ? 3 : type === 'vault' ? 8 : type === 'boss' ? 7 + Math.min(floor, 3) : type === 'fight' ? 7 + Math.floor(R() * 3) : 5, hh: type === 'secret' ? 3 : type === 'vault' ? 6 : type === 'boss' ? 5 + Math.min(floor, 3) : type === 'fight' ? 5 + Math.floor(R() * 3) : 4,
      done: !['fight', 'boss', 'vault'].includes(type),
    });
    const rooms = path.map((p, i) => room(p, types[i])), t = pick(side), extra = kind ? null : room(t, 'treasure');
    if (extra) rooms.push(extra);
    const link = (a, b) => { a.links.push(b); b.links.push(a); };
    for (let i = 0; i < long - 1; i++) link(rooms[i], rooms[i + 1]);
    if (!extra) return rooms; link(rooms[t[2]], extra);
    // Phòng bí mật: nằm sau một bức tường nứt, tầng nào cũng có thể có trừ tầng khó
    const nook = side.filter(p => p[0] !== t[0] || p[1] !== t[1]); if (nook.length && floor <= LAST && R() < .6) { const q = pick(nook), s = room(q, 'secret'); rooms.push(s); link(rooms[q[2]], s); }
    return rooms;
  }
}

export const GAC = .75;                              // sàn gác của sảnh cao bao nhiêu
const padGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function buildLevel(floor, scene, seed, kind = '') {
  const R = seeded(seed), choose = a => a[Math.floor(R() * a.length)];
  const theme = THEMES[floor], wild = theme.wild, rooms = layout(floor, R, kind), root = new THREE.Group(); scene.add(root);
  const cell = new Uint8Array(MW * MH), props = new Map(), gates = new Map(), torches = [], spikes = [], traps = [], ice = new Set(), lava = new Set(), tiles = new Map(), fixed = new Set();
  const at = (x, z) => x >= 0 && z >= 0 && x < MW && z < MH ? cell[idx(x, z)] : 0;
  const add = (o, x, z) => { o.position.set(x, 0, z); root.add(o); return o; };

  for (const r of rooms) for (let x = r.cx - r.hw; x <= r.cx + r.hw; x++) for (let z = r.cz - r.hh; z <= r.cz + r.hh; z++) cell[idx(x, z)] = 1;
  const gate = (r, x, z, alongX) => { const o = add(prop.gate(alongX), x, z); o.position.y = -1.7; o.visible = false; const g = { room: r, x, z, o, up: 0 }; r.gates.push(g); gates.set(idx(x, z), g); };
  for (const a of rooms) for (const b of a.links) {
    if (b.gx > a.gx) {
      for (let x = a.cx + a.hw + 1; x < b.cx - b.hw; x++) for (let k = -1; k < 2; k++) cell[idx(x, a.cz + k)] = 1;
      for (let k = -1; k < 2; k++) { gate(a, a.cx + a.hw + 1, a.cz + k, false); gate(b, b.cx - b.hw - 1, a.cz + k, false); }
    }
    if (b.gz > a.gz) {
      for (let z = a.cz + a.hh + 1; z < b.cz - b.hh; z++) for (let k = -1; k < 2; k++) cell[idx(a.cx + k, z)] = 1;
      for (let k = -1; k < 2; k++) { gate(a, a.cx + k, a.cz + a.hh + 1, true); gate(b, a.cx + k, b.cz - b.hh - 1, true); }
    }
  }

  // Phòng bí mật bị che kín cho tới khi tường nứt vỡ. dark: các ô bị che, mouth: ba ô tường nứt
  const sec = rooms.find(r => r.type === 'secret'), dark = new Set(), mouth = []; if (sec) {
    const p = sec.links[0], dx = Math.sign(sec.gx - p.gx), dz = Math.sign(sec.gz - p.gz), from = dx ? p.hw : p.hh, to = dx ? Math.abs(sec.cx - p.cx) - sec.hw : Math.abs(sec.cz - p.cz) - sec.hh;
    for (let x = sec.cx - sec.hw; x <= sec.cx + sec.hw; x++) for (let z = sec.cz - sec.hh; z <= sec.cz + sec.hh; z++) dark.add(idx(x, z));
    for (let i = from + 1; i < to; i++) for (let k = -1; k < 2; k++) { const x = p.cx + dx * i + (dz ? k : 0), z = p.cz + dz * i + (dx ? k : 0); if (i === from + 1) mouth.push([x, z]); dark.add(idx(x, z)); }
    sec.dx = dx; sec.dz = dz;
  }
  const shown = (x, z) => at(x, z) && !dark.has(idx(x, z)), depth = (x, z, f) => { let d = 9; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) if (f(x + a, z + b)) d = Math.min(d, Math.max(Math.abs(a), Math.abs(b))); return d; };
  const out = x => !floor && x > rooms[0].cx + 12; if (!floor) for (let x = rooms[0].cx + 12; x < rooms[1].cx - rooms[1].hw; x++) for (let k = -1; k < 2; k++) cell[idx(x, rooms[1].cz + k)] = 1;   // out: ô ngoài trời

  // Sàn: một lưới duy nhất, tối dần sát tường (bóng góc nướng vào màu đỉnh)
  const sheet = (yes, ground, color) => { const pos = [], uv = [], col = [], ind = [], nor = [];
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) if (at(x, z) && yes(x)) {
    const n = pos.length / 3, v = rnd(.93, 1.05);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const w = !at(x + a, z) + !at(x, z + b) + !at(x + a, z + b);
      pos.push(x + a / 2, 0, z + b / 2); uv.push((x + a / 2) / 4, -(z + b / 2) / 4); nor.push(0, 1, 0);
      const k = v * (1 - .17 * w); col.push(k, k, k);
    }
    ind.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  fg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.setIndex(ind);
  const fl = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: surface(ground), bumpMap: surface(ground), bumpScale: 2, color, vertexColors: true, roughness: .88 }));
  fl.receiveShadow = true; root.add(fl); return fg; }, lawn = !floor && sheet(out, 'grass', 0xdce6c0), fg = sheet(x => !out(x), theme.ground, theme.floor);

  // Tường
  const wall = [];
  for (let z = 0; z < MH; z++) for (let x = 0; x < MW; x++) if (!at(x, z)) {
    const d = depth(x, z, at); if (d <= 4) wall.push([x, z, sec ? depth(x, z, shown) : d, d]);
  }
  const LIT = [0, 1.12, .62, .36, .18], veil = []; if (sec) for (const k of dark) { const x = k % MW, z = Math.floor(k / MW); if (!mouth.some(m => m[0] === x && m[1] === z)) veil.push([x, z, depth(x, z, shown), 1]); }
  const mx = new THREE.Matrix4(), c = new THREE.Color(), build = (wall, A, B, color) => {
  const side = new THREE.MeshStandardMaterial({ map: surface(A), bumpMap: surface(A), bumpScale: 2, color, roughness: .9 });
  const top = new THREE.MeshStandardMaterial({ map: surface(B), color, roughness: .9 });
  const wm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.5, 1), [side, side, top, top, side, side], wall.length);
  wall.forEach(([x, z, d], i) => { { const tall = !floor && !out(x) && z < rooms[0].cz - rooms[0].hh ? 1.7 : 1; mx.makeScale(1, tall, 1).setPosition(x, .75 * tall + (d > 1 ? rnd(-.05, .02) : .04), z); } wm.setMatrixAt(i, mx); wm.setColorAt(i, c.setScalar((LIT[d] ?? 0) * rnd(.94, 1.05))); });
  wm.castShadow = wm.receiveShadow = true; root.add(wm); return wm; }, hedge = !floor && build(wall.filter(w => out(w[0])), 'hedge', 'moss', 0xc4d8b0), wm = build(wall.filter(w => !out(w[0])), theme.side, theme.top, theme.wall), cover = veil.length ? build(veil, theme.side, theme.top, theme.wall) : null;

  // Vẽ theo lô: hàng trăm cây, băng, đá chỉ tốn vài lần vẽ
  const own = [], crowd = (name, list) => { if (!list.length) return; for (const p of ['b', 'g']) { const g = shape(name, p); if (!g) continue; const im = new THREE.InstancedMesh(g, p === 'b' ? skin : lamp, list.length), o = new THREE.Object3D(); list.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.y = rnd(0, 6.28); o.scale.set(s, s * rnd(.9, 1.15), s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = p === 'b'; im.receiveShadow = true; root.add(im); own.push(im); } };
  if (wild) {                                        // cây to không đứng sát mép phía nam phòng để khỏi che tầm nhìn
    const tops = theme.wallTop.map(() => []); for (const [x, z, d] of wall) { const south = at(x, z - 1) || at(x, z - 2) || at(x, z - 3); if (d > 3 || south || Math.random() > (d === 1 ? .16 : .3)) continue; tops[Math.floor(Math.random() * tops.length)].push([x + rnd(-.25, .25), 1.42, z + rnd(-.25, .25), rnd(.7, 1.1) * (d === 1 ? .7 : 1)]); }
    theme.wallTop.forEach((n, i) => crowd(n, tops[i]));
  }
  // Sảnh: gác gỗ phía bắc, hai cầu thang hai bên, thảm đỏ chạy từ cửa tới cổng
  const hall = r => {
    const { cx, cz } = r, wood = new THREE.MeshStandardMaterial({ map: surface('plank'), roughness: .8, color: 0xf2cfa6 }), stone = new THREE.MeshStandardMaterial({ map: surface('brick'), color: 0xa8907c, roughness: .9 }); own.push(wood, stone);
    const face = (w, h, x, y, z, m, flatly) => { const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 4, u.getY(i) * h / (flatly ? 4 : 1.5)); if (flatly) g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; root.add(o); own.push(g); return o; };
    face(23, 3, cx, GAC, cz - 7, wood, true); face(13, 1, cx, GAC, cz - 5, wood, true); face(13, GAC, cx, GAC / 2, cz - 4.5, stone); for (const a of [-1, 1]) { face(2, 1, cx + a * 10.5, GAC, cz - 5, wood, true); face(2, GAC, cx + a * 10.5, GAC / 2, cz - 4.5, stone); add(prop.stairs(3, GAC, 2), cx + a * 8, cz - 5.5); for (const [len, x] of [[4.2, 4.4], [2, 10.5]]) { const o = add(prop.rail(len), cx + a * x, cz - 4.62); o.position.y = GAC; } for (const s of [-1, 1]) { const o = add(prop.rail(1), cx + a * 8 + s * 1.54, cz - 5); o.position.y = GAC; o.rotation.y = Math.PI / 2; } }
    for (let x = -11; x <= 11; x++) if (Math.abs(Math.abs(x) - 8) > 1) fixed.add(idx(cx + x, cz - 5)); for (const x of [-10, -6, 6, 10]) fixed.add(idx(cx + x, cz - 4));
    const rug = (w, h, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: rugTex(...theme.rug), roughness: 1 })); own.push(m.geometry, m.material.map, m.material); m.rotation.x = -Math.PI / 2; m.position.set(cx + x, .015, cz + z); m.receiveShadow = true; root.add(m); return m; }; rug(6, 9.5, 0, 3.4);
    rug(8.8, 1.8, 7.4, 3); for (const z of [1, 5]) { add(prop.planter(), cx + 11, cz + z); fixed.add(idx(cx + 11, cz + z)); }
    { const g = rug(20, 1.3, 0, -7); g.position.y = GAC + .012; }
    for (const [n, x, z] of [['barrel', -11, -3], ['stackbox', 11, -3], ['keg', -11, 1], ['candles', -11, 5], ['stackbox', 6, 8], ['barrel', 11, 8], ['keg', 9, 8]]) { add(prop.decor(n), cx + x, cz + z); fixed.add(idx(cx + x, cz + z)); }
  };
  // Vườn ngoài trời: đường đất từ cổng leo vào giữa, luống hai bên, hàng rào, ao, hoa dại, cây to ở góc
  const garden = r => {
    const { cx, cz } = r, put = (o, x, z, a = 0) => { add(o, cx + x, cz + z).rotation.y = a; return o; }, block = (...l) => { for (const [x, z] of l) fixed.add(idx(cx + x, cz + z)); }, path = new Set(), pond = new Set();
    for (let x = -13; x < 9; x++) for (let z = -1; z < 2; z++) path.add(idx(cx + x, cz + z)); for (let x = 5; x < 8; x++) { path.add(idx(cx + x, cz - 2)); path.add(idx(cx + x, cz - 3)); path.add(idx(cx + x, cz + 2)); } pool(path, surface('dirt'), .016, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 1, depthWrite: false }));
    for (let x = -6; x < -1; x++) for (let z = 6; z < 8; z++) { pond.add(idx(cx + x, cz + z)); block([x, z]); } pool(pond, null, .03, new THREE.MeshStandardMaterial({ color: 0x2b8fd0, vertexColors: true, transparent: true, opacity: .9, roughness: .05, metalness: .1, depthWrite: false }));
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { put(prop.rail(2.9), -6 + i * 3, s * 5); block([-7 + i * 3, s * 5], [-6 + i * 3, s * 5], [-5 + i * 3, s * 5]); }
    put(prop.scarecrow(), 3, -5, .15); put(prop.hive(), -5, -6.4); put(prop.hay(), 8, 6, .3); put(prop.hay(), 3, 6.6, -.4); put(prop.planter(), -9, -2); put(prop.planter(), -9, 2); block([3, -5], [-5, -6], [8, 6], [3, 7], [-9, -2], [-9, 2]);
    crowd('oak1', [[cx - 8, 0, cz - 6, 1.05], [cx - 1.5, 0, cz - 6.8, .8], [cx + 8.4, 0, cz - 6.6, .95]]); block([-8, -6], [-1, -7], [-2, -7], [8, -7]); crowd('rock1', [[-6.7, 6.6, .5], [-1.1, 7.1, .55], [8.6, -2.6, .5], ...Array.from({ length: 13 }, (_, i) => [-6.4 + i * .41, 5.62 + (i % 3) * .05, .24 + (i * 7 % 4) * .05]), ...[6, 6.5].flatMap(z => [[-6.5, z, .3], [-1.35, z, .28]])].map(([x, z, s]) => [cx + x, 0, cz + z, s]));
    for (const [x, z, k] of [[-5.3, 6.5, 0xff9fc4], [-4.6, 7, 0], [-2.3, 6.3, 0xffffff], [-3, 7.1, 0]]) put(prop.lily(k), x, z, x); for (const [x, z] of [[-6.3, 7.1], [-1.5, 6.4], [-5.9, 5.9]]) put(prop.reed(), x, z);
    const ferns = [], buds = []; for (let i = 0; i < 260 && buds.length < 90; i++) { const x = cx + rnd(-r.hw - .3, r.hw + .3), z = cz + rnd(-r.hh - .3, r.hh + .3), c = idx(Math.round(x), Math.round(z)); if (path.has(c) || pond.has(c) || fixed.has(c) || x > cx + 4 && x < cx + 8 && z < cz - 3 || Math.abs(z - cz) > 1.8 && Math.abs(z - cz) < 4.4 && x > cx - 7.6 && x < cx + 1.6) continue; if (i % 9 === 0) ferns.push([x, 0, z, rnd(.45, .8)]); else buds.push([x, z]); } crowd('fern', ferns);
    { const bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.07, 1), new THREE.MeshStandardMaterial({ roughness: .6 }), buds.length), sm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.014, .02, .2, 5), new THREE.MeshStandardMaterial({ color: 0x4a8a34 }), buds.length); buds.forEach(([x, z], i) => { const s = rnd(.8, 1.4); mx.makeScale(s, s * .7, s).setPosition(x, .2, z); bm.setMatrixAt(i, mx); bm.setColorAt(i, c.set([0xffffff, 0xffd84a, 0xff8fb8, 0xb48aff][i % 4])); mx.makeScale(1, 1, 1).setPosition(x, .1, z); sm.setMatrixAt(i, mx); }); bm.castShadow = true; root.add(bm, sm); own.push(bm, sm, bm.geometry, sm.geometry, bm.material, sm.material); }
    const top = [[], []]; for (const [x, z, d] of wall) if (out(x) && x > cx - r.hw - 1 && d > 1 && z < cz + r.hh && Math.random() < .34) top[Math.random() * 2 | 0].push([x + rnd(-.25, .25), 1.42, z + rnd(-.25, .25), rnd(.75, 1.1)]); crowd('oak1', top[0]); crowd('pine1', top[1]);
    const a = prop.arbor(); put(a, -13, 0, Math.PI / 2);
  };
  // Tường nứt: ba khối liền nhau, vết nứt đen lớn ở mặt trên và mặt hướng vào phòng
  const crackWall = i => {
    const g = new THREE.Group(), bx = new THREE.BoxGeometry(1, 1.5, 1), a = new THREE.MeshStandardMaterial({ map: surface(theme.side), color: theme.wall, roughness: .9 }), b = new THREE.MeshStandardMaterial({ map: surface(theme.top), color: theme.wall, roughness: .9 }), m = new THREE.Mesh(bx, [a, a, b, b, a, a]); m.position.y = .77; m.castShadow = m.receiveShadow = true; g.add(m); own.push(bx, a, b); if (i !== 1) return g;
    const ink = new THREE.MeshBasicMaterial({ map: crackTex, color: 0x120b08, transparent: true, opacity: .92, depthWrite: false }), wide = new THREE.PlaneGeometry(3.4, 1.5), flat = new THREE.PlaneGeometry(3.6, 1.7).rotateX(-Math.PI / 2); own.push(ink, wide, flat);
    const f = new THREE.Mesh(wide, ink), t = new THREE.Mesh(flat, ink); f.position.set(-sec.dx * .515, .77, -sec.dz * .515); f.rotation.y = Math.atan2(-sec.dx, -sec.dz); t.position.y = 1.53; if (sec.dx) t.rotation.y = Math.PI / 2; g.add(f, t); return g;
  };
  mouth.forEach(([x, z], i) => props.set(idx(x, z), { kind: 'crack', x, z, hp: 9, o: add(crackWall(i), x, z) }));
  const small = [], pads = [], late = [];
  for (const r of rooms) {
    if (r.type === 'garden') { late.push(r); continue; }
    if (r === sec) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), new THREE.MeshStandardMaterial({ map: circleTex('rgba(46,32,78,.65)', '#b98bff'), roughness: 1, transparent: true, depthWrite: false })); own.push(m.geometry, m.material.map, m.material); m.rotation.x = -Math.PI / 2; m.position.set(r.cx, .015, r.cz); root.add(m); continue; }
    const zN = r.cz - r.hh - .5;                    // mặt tường phía bắc
    for (let x = r.cx - r.hw + 1; x < r.cx + r.hw; x++) if (!at(x, r.cz - r.hh - 1)) {
      const k = Math.abs(x - r.cx);
      if (k % 6 === 3) { const t = add(theme.torch ? prop.lamp(theme.torch) : prop.torch(), x, zN); t.position.y = floor ? 0 : GAC; torches.push({ x, z: zN + .35, o: t }); }
      else if (!wild && k % 6 === 5 && k < r.hw) add(prop.banner(theme.ban[Math.floor(k / 6) % theme.ban.length]), x, zN).position.y = floor ? 0 : GAC;
      if (!wild && r.type !== 'start' && k % 3 === 1 && Math.random() < .55) { const o = add(prop.decor(theme.near[Math.floor(Math.random() * theme.near.length)]), x, zN + .42); o.scale.setScalar(.85); o.rotation.y = rnd(-.15, .15); }
    }
    if (!floor) hall(r); else if (r.type !== 'fight') {
      const w = r.type === 'boss' || r.type === 'vault' ? 8 : 5, m = new THREE.Mesh(new THREE.PlaneGeometry(w, wild ? w : w * .75), new THREE.MeshStandardMaterial({ map: wild ? circleTex(...theme.ring) : rugTex(...theme.rug), roughness: 1, transparent: !!wild, depthWrite: !wild })); own.push(m.geometry, m.material.map, m.material);
      m.rotation.x = -Math.PI / 2; m.position.set(r.cx, .015, r.cz); m.receiveShadow = true; root.add(m);
    }
    const block = (kind, x, z) => { if (at(x, z) && !props.has(idx(x, z))) props.set(idx(x, z), { kind, x, z, hp: kind === 'pillar' ? 1e9 : ['crate', 'barrel', 'tomb'].includes(kind) ? 8 : 3, o: add(prop[kind === 'pillar' ? theme.pillar : kind](), x, z) }); };
    if (r.type === 'fight' || r.type === 'boss' || r.type === 'vault') {
      const n = r.type === 'fight' ? 3 : 1;          // xếp đối xứng bốn góc, chừa lối vào cửa
      for (let i = 0; i < n; i++) {
        const dx = 3 + Math.floor(R() * (r.hw - 3)), dz = 2 + Math.floor(R() * (r.hh - 2)), kind = n === 1 || i === 0 ? 'pillar' : choose(['crate', 'barrel', 'crate', 'barrel', 'tnt', 'tnt', 'gas', 'icekeg', 'keg4', 'keg8', ...theme.tomb ? ['tomb', 'tomb', 'tomb'] : []]);
        for (const a of [-1, 1]) for (const b of [-1, 1]) { block(kind, r.cx + a * dx, r.cz + b * dz); if (kind === 'crate' && dx + 1 < r.hw) block('crate', r.cx + a * (dx + 1), r.cz + b * dz); }
      }
      if (r.type === 'fight' && R() < .75) {        // bẫy chông, đối xứng qua giữa phòng
        const dx = 1 + Math.floor(R() * (r.hw - 2)), dz = Math.floor(R() * (r.hh - 1)), wide = R() < .5;
        for (const a of [-1, 1]) for (const b of dz ? [-1, 1] : [1]) for (let k = 0; k < 2; k++) { const x = r.cx + a * (dx + (wide ? k : 0)), z = r.cz + b * (dz + (wide ? 0 : k)); if (at(x, z) && Math.abs(z - r.cz) <= r.hh && !props.has(idx(x, z)) && !spikes.some(s => s.x === x && s.z === z)) spikes.push({ x, z, o: add(prop.spike(), x, z), up: 0 }); }
      }
      // Sàn riêng của khu: mặt băng trơn, hồ dung nham. Chừa giữa phòng và lối thẳng từ cửa
      if (wild === 'ice' || wild === 'fire') {
        const set = wild === 'ice' ? ice : lava, n = wild === 'ice' ? 2 : r.type === 'boss' ? 1 : 1 + (R() < .5);
        for (let i = 0; i < n; i++) { const w = 2 + Math.floor(R() * 3), h = 2 + Math.floor(R() * 2), dx = 3 + Math.floor(R() * Math.max(1, r.hw - 3 - w)), dz = 2 + Math.floor(R() * Math.max(1, r.hh - 1 - h));
          for (const a of [-1, 1]) for (const b of [-1, 1]) for (let p = 0; p < w; p++) for (let q = 0; q < h; q++) { if (w > 2 && h > 2 && (p === 0 || p === w - 1) && (q === 0 || q === h - 1)) continue; const x = r.cx + a * (dx + p), z = r.cz + b * (dz + q), c = idx(x, z); if (Math.abs(x - r.cx) < r.hw && Math.abs(z - r.cz) < r.hh && !props.has(c) && !spikes.some(s => s.x === x && s.z === z)) set.add(c); } }
      }
      // Bẫy riêng của khu, đặt theo hạt giống nên máy nào cũng giống nhau
      if (r.type === 'fight') for (const kind of theme.trap) {
        const free = (x, z) => at(x, z) && !props.has(idx(x, z)) && !lava.has(idx(x, z)) && !ice.has(idx(x, z)) && !spikes.some(s => s.x === x && s.z === z) && !traps.some(t => t.kind !== 'saw' && Math.hypot(t.x - x, t.z - z) < 1.6) && Math.abs(x - r.cx) < r.hw && Math.abs(z - r.cz) < r.hh;
        const set = (x, z, o) => traps.push({ kind, room: r, x, z, t: 0, k: 0, o: add(kind === 'saw' ? prop.saw(o.len) : prop[kind](), x, z), ...o });
        if (kind === 'saw') for (const s of [-1, 1]) { const rows = []; for (let dz = 2; dz < r.hh; dz++) { let a = 0, best = [0, 0]; for (let x = r.cx - r.hw + 1; x <= r.cx + r.hw; x++) { if (x < r.cx + r.hw && free(x, r.cz + s * dz)) { a++; if (a > best[1]) best = [x, a]; } else a = 0; } if (best[1] >= 5) rows.push([dz, best[0] - best[1] + 1, best[0]]); } if (rows.length) { const [dz, a, b] = choose(rows); set((a + b) / 2, r.cz + s * dz, { len: b - a, v: 2.6 + R(), t: R() * 3 }); } if (theme.trap.length > 1) break; }
        else if (kind === 'jet') { const dz = 1 + Math.floor(R() * Math.max(1, r.hh - 2)); for (const s of [-1, 1]) for (let i = -3; i <= 3; i += 2) if (free(r.cx + i, r.cz + s * dz)) set(r.cx + i, r.cz + s * dz, { t: (i + 3) * .28 + (s > 0 ? 1.7 : 0) }); }
        else { const n = { totem: 2, snare: 6, icicle: 6, vent: 4 }[kind]; for (let i = 0, k = 0; i < 60 && k < n; i++) { const x = r.cx + Math.round((R() * 2 - 1) * (r.hw - 1)), z = r.cz + Math.round((R() * 2 - 1) * (r.hh - 1)); if (free(x, z) && Math.hypot(x - r.cx, z - r.cz) > 1.5 && Math.abs(x - r.cx) > 1 && Math.abs(z - r.cz) > 1) { set(x, z, { t: R() * 4, a: R() * 6 }); if (kind === 'totem') fixed.add(idx(x, z)); k++; } } }
      }
      // Ô sàn đặc biệt: dải tăng tốc, mạng nhện, đầm lầy. Đối xứng qua giữa phòng
      if (r.type === 'fight') for (const kind of theme.tile) {
        if (R() > .65) continue; const free = (x, z) => { const c = idx(x, z); return at(x, z) && !props.has(c) && !lava.has(c) && !ice.has(c) && !fixed.has(c) && !tiles.has(c) && !spikes.some(s => s.x === x && s.z === z) && !traps.some(t => t.kind === 'saw' ? Math.abs(t.z - z) < 1 && Math.abs(t.x - x) <= t.len / 2 + 1 : Math.hypot(t.x - x, t.z - z) < 1.5) && Math.abs(x - r.cx) < r.hw && Math.abs(z - r.cz) < r.hh; };
        const [w, h] = kind === 'boost' ? R() < .5 ? [3, 1] : [1, 3] : kind === 'web' ? [2, 2] : [3 + Math.floor(R() * 2), 2 + Math.floor(R() * 2)];
        for (let i = 0; i < 24; i++) {
          const dx = 2 + Math.floor(R() * Math.max(1, r.hw - 1 - w)), dz = Math.floor(R() * Math.max(1, r.hh - h)), spots = []; for (const a of [-1, 1]) { const l = []; for (let p = 0; p < w; p++) for (let q = 0; q < h; q++) l.push([r.cx + a * (dx + p), r.cz + a * (dz + q)]); spots.push(l); }
          if (!spots.flat().every(p => free(...p))) continue;
          for (const l of spots) { for (const [x, z] of l) tiles.set(idx(x, z), kind); const x = (l[0][0] + l.at(-1)[0]) / 2, z = (l[0][1] + l.at(-1)[1]) / 2; if (kind === 'boost') for (const [x, z] of l) pads.push([kind, x, z, w > h ? Math.PI / 2 : 0, 1]); else if (kind === 'web') pads.push([kind, x, z, R() * 6, 2.5]); }
          break;
        }
      }
      if (wild) for (let i = 0; i < 14; i++) { const e = i % 2 ? [rnd(-r.hw, r.hw), Math.sign(rnd(-1, 1)) * (r.hh - rnd(-.2, .7))] : [Math.sign(rnd(-1, 1)) * (r.hw - rnd(-.2, .7)), rnd(-r.hh, r.hh)], x = r.cx + e[0], z = r.cz + e[1], c = idx(Math.round(x), Math.round(z)); if (!props.has(c) && !lava.has(c) && !ice.has(c) && !tiles.has(c) && !fixed.has(c)) small.push([x, 0, z, rnd(.6, 1)]); }
      else for (let i = 0; i < 3; i++) add(prop.bones(), r.cx + rnd(-r.hw + 1, r.hw - 1), r.cz + rnd(-r.hh + 1, r.hh - 1));
    } else if (floor) for (const a of [-1, 1]) { block('barrel', r.cx + a * r.hw, r.cz + r.hh); block(choose(['crate', 'barrel']), r.cx + a * r.hw, r.cz - r.hh); }
  }

  if (wild) theme.decor.forEach((n, i) => crowd(n, small.filter((_, k) => k % 3 === 2 === (i === 1)).map(([x, y, z, s]) => [x, y, z, i ? s * .6 : s])));
  const pool = (set, map, y, o) => {                 // mặt hồ: mép lượn, nối liền các ô cạnh nhau
    if (!set.size) return null; const p = [], u = [], c = [], I = [], has = (x, z) => set.has(idx(x, z));
    for (const k of set) { const x = k % MW, z = Math.floor(k / MW), n = p.length / 3, N = 8; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const a = i / N - .5, b = j / N - .5; let e = Math.sin((x + a) * 5.3 + (z + b) * 2.1) * .08 + Math.sin((z + b) * 6.1 - (x + a) * 1.7) * .08; for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) if (has(x + q, z + w)) e += Math.max(0, 1 - ((a - q) ** 2 + (b - w) ** 2) / 1.69) ** 2; p.push(x + a, y, z + b); u.push((x + a) / 3, (z + b) / 3); const v = Math.max(0, Math.min(1, (e - .76) / .1)), s = map ? Math.max(.12, Math.min(1, (e - .86) / .22)) : 1; c.push(s, s * (map ? s : 1), s * (map ? s : 1), v); } for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = n + i * (N + 1) + j; I.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); own.push(g, o);
    const m = new THREE.Mesh(g, o); m.receiveShadow = true; root.add(m); if (map) o.map = map; return m;
  };
  late.forEach(garden);
  pool(ice, null, .02, new THREE.MeshStandardMaterial({ color: 0x4fb4ec, vertexColors: true, transparent: true, opacity: .85, roughness: .06, metalness: .15, depthWrite: false }));
  const hot = pool(lava, surface('lava'), .02, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, toneMapped: false, depthWrite: false }));

  pool(new Set([...tiles].filter(([, k]) => k === 'bog').map(([c]) => c)), surface('mud'), .018, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .35, depthWrite: false }));
  const padMat = {}; for (const [kind, x, z, a, s] of pads) {
    const m = padMat[kind] ??= new THREE.MeshBasicMaterial({ map: surface(kind), transparent: true, opacity: kind === 'boost' ? .9 : .8, depthWrite: false, toneMapped: kind !== 'boost' }); if (!own.includes(m)) own.push(m);
    if (kind === 'boost') { padMat.base ??= new THREE.MeshBasicMaterial({ color: 0x0f4a5c, transparent: true, opacity: .62, depthWrite: false }); if (!own.includes(padMat.base)) own.push(padMat.base); const b = new THREE.Mesh(padGeo, padMat.base); b.position.set(x, .016, z); root.add(b); }
    const o = new THREE.Mesh(padGeo, m); o.position.set(x, .024, z); o.rotation.y = a; o.scale.set(s, 1, s); root.add(o);
  }
  const all = [...props.values()]; all.forEach((p, i) => p.i = i);
  const L = {
    all, spikes, traps, theme, ice, lava, hot, tiles, boost: pads.some(p => p[0] === 'boost') ? surface('boost') : null, walls: new Set(), secret: sec, mouth: mouth[1] && { x: mouth[1][0], z: mouth[1][1] }, open: false, seed, floor, rooms, root, torches, gates, props, cell,
    solid(x, z) {
      if (!at(x, z)) return true;
      const i = idx(x, z), g = gates.get(i);
      return props.has(i) || fixed.has(i) || L.walls.has(i) || !!(g && g.room.locked);
    },
    // Tường nứt đã vỡ: bỏ lớp che, tường quanh phòng bí mật sáng lên như mọi phòng khác
    reveal() { if (!sec || L.open) return; L.open = true; root.remove(cover); wall.forEach(([, , h, d], i) => { if (h !== d) wm.setColorAt(i, c.setScalar(LIT[d] * rnd(.94, 1.05))); }); wm.instanceColor.needsUpdate = true; },
    // Đẩy hình tròn ra khỏi các ô đặc. Trả về true nếu có chạm.
    push(u) {
      let hit = false; const cx = Math.round(u.x), cz = Math.round(u.z);
      for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) if (L.solid(x, z)) {
        const qx = Math.max(x - .5, Math.min(u.x, x + .5)), qz = Math.max(z - .5, Math.min(u.z, z + .5)), dx = u.x - qx, dz = u.z - qz, d = Math.hypot(dx, dz);
        if (d < u.r && d > 1e-6) { u.x = qx + dx / d * u.r; u.z = qz + dz / d * u.r; hit = true; }
      }
      return hit;
    },
    sees(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .3); for (let i = 1; i < n; i++) if (L.solid(Math.round(a.x + (b.x - a.x) * i / n), Math.round(a.z + (b.z - a.z) * i / n))) return false; return true; },
    lift: floor ? null : (x, z) => { const dx = Math.abs(x - rooms[0].cx), dz = z - rooms[0].cz; return dz <= -5.5 ? GAC : dz < -3.5 && Math.abs(dx - 8) < 1.6 ? GAC * (-3.5 - dz) / 2 : 0; },   // độ cao mặt sàn, chỉ sảnh có gác
    roomAt(x, z, m = 0) { return rooms.find(r => Math.abs(x - r.cx) <= r.hw + .5 - m && Math.abs(z - r.cz) <= r.hh + .5 - m); },
    // Bản đồ khoảng cách tới người chơi để quái đi vòng vật cản
    flow: new Int16Array(MW * MH),
    updateFlow(ps, r) {
      L.flow.fill(-1); const q = ps.map(p => [Math.round(p.x), Math.round(p.z)]); for (const c of q) L.flow[idx(...c)] = 0;
      for (let i = 0; i < q.length; i++) { const [x, z] = q[i], d = L.flow[idx(x, z)]; for (const [a, b] of DIRS) { const nx = x + a, nz = z + b; if (Math.abs(nx - r.cx) > r.hw || Math.abs(nz - r.cz) > r.hh || L.flow[idx(nx, nz)] >= 0 || L.solid(nx, nz)) continue; L.flow[idx(nx, nz)] = d + 1; q.push([nx, nz]); } }
    },
    path(u) {
      const x = Math.round(u.x), z = Math.round(u.z); let best = L.flow[idx(x, z)], to = null; if (best < 0) best = 9999;
      for (const [a, b] of DIRS) { const f = L.flow[idx(x + a, z + b)]; if (f >= 0 && f < best) { best = f; to = [x + a - u.x, z + b - u.z]; } }
      return to;
    },
    spot(r, ps, min = 4) { for (let i = 0; i < 200; i++) { const x = r.cx + Math.floor(rnd(-r.hw + 1, r.hw)), z = r.cz + Math.floor(rnd(-r.hh + 1, r.hh)); if (!L.solid(x, z) && ps.every(p => Math.hypot(x - p.x, z - p.z) > min)) return { x, z }; } return { x: r.cx, z: r.cz }; },
    destroy() { scene.remove(root); fg.dispose(); wm.dispose(); cover?.dispose(); if (lawn) { lawn.dispose(); hedge.dispose(); } for (const o of own) o.dispose(); },
  };
  return L;
}
