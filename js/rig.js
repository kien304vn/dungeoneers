// Nhân vật có xương: đọc js/cast.js, trộn chuyển động. Mẫu CC0 của KayKit (Kay Lousberg) và Quaternius.
import * as THREE from 'three';
import { RIG, CAST } from './cast.js';

const raw = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
export const hasRig = k => !!CAST[k];

/* ---------- chuyển động: mỗi đoạn là các khung đều nhau ---------- */
const clips = new Map();
function clip(rig, name) {
  const key = rig + name; if (clips.has(key)) return clips.get(key); const d = RIG[rig].clips[name]; if (!d) { clips.set(key, null); return null; }
  const c = { n: d.n, d: d.d, hit: d.hit ?? [.3, .55], q: raw(d.q, Int16Array), t0: d.t0, tj: d.tj, t: raw(d.t, Int16Array), sj: d.sj, s: raw(d.s, Int16Array) }; clips.set(key, c); return c;
}
const buf = n => ({ q: new Float32Array(n * 4), t: new Float32Array(n * 3), s: new Float32Array(n * 3) });
const tmp = buf(64);
// Lật động tác trái phải (khung xương KayKit đối xứng hai bên), để tay trái đánh y như tay phải
function mirror(c, k, out, mask, flip) {
  const J = out.q.length / 4, a = { q: tmp.q.subarray(0, J * 4), t: tmp.t.subarray(0, J * 3), s: tmp.s.subarray(0, J * 3) }; sample(c, k, a);
  for (let j = 0; j < J; j++) if (!mask || mask[j]) { const f = flip[j], i = j * 4, g = f * 4; out.q[i] = a.q[g]; out.q[i + 1] = -a.q[g + 1]; out.q[i + 2] = -a.q[g + 2]; out.q[i + 3] = a.q[g + 3]; out.t[j * 3] = -a.t[f * 3]; out.t[j * 3 + 1] = a.t[f * 3 + 1]; out.t[j * 3 + 2] = a.t[f * 3 + 2]; for (let p = 0; p < 3; p++) out.s[j * 3 + p] = a.s[f * 3 + p]; }
}
function sample(c, k, out, mask) {                    // k: 0..1. mask: chỉ ghi các khớp được chọn
  const f = Math.max(0, Math.min(1, k)) * (c.n - 1), a = Math.min(Math.floor(f), c.n - 2), w = f - a, J = out.q.length / 4;
  for (let j = 0; j < J; j++) if (!mask || mask[j]) {
    let i = (a * J + j) * 4, e = i + J * 4, x = c.q[i] + (c.q[e] - c.q[i]) * w, y = c.q[i + 1] + (c.q[e + 1] - c.q[i + 1]) * w, z = c.q[i + 2] + (c.q[e + 2] - c.q[i + 2]) * w, v = c.q[i + 3] + (c.q[e + 3] - c.q[i + 3]) * w; const l = 1 / (Math.sqrt(x * x + y * y + z * z + v * v) || 1);
    out.q[j * 4] = x * l; out.q[j * 4 + 1] = y * l; out.q[j * 4 + 2] = z * l; out.q[j * 4 + 3] = v * l; for (let p = 0; p < 3; p++) { out.t[j * 3 + p] = c.t0[j * 3 + p]; out.s[j * 3 + p] = 1; }
  }
  const put = (js, src, dst) => { const m = js.length; for (let i = 0; i < m; i++) { const j = js[i]; if (mask && !mask[j]) continue; for (let p = 0; p < 3; p++) { const u = src[(a * m + i) * 3 + p], v = src[((a + 1) * m + i) * 3 + p]; dst[j * 3 + p] = (u + (v - u) * w) / 4000; } } }; put(c.tj, c.t, out.t); put(c.sj, c.s, out.s);
}

/* ---------- hình ---------- */
const geos = new Map();
// Nhuộm theo nhóm màu của mẫu: skin da, hair tóc, light vải sáng, grey giáp sắt, leather da thuộc, gold vải vàng, green, violet
const VREF = { skin: .92, hair: .6, light: .86, grey: .54, leather: .63, gold: .7, green: .46, violet: .43 };
function hue(r, g, b, onHead) {
  const v = Math.max(r, g, b), d = v - Math.min(r, g, b), s = v ? d / v : 0; if (v < .2) return; const h = !d ? 0 : 60 * (v === r ? ((g - b) / d + 6) % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4);
  if (s < .22) return h > 20 && h < 75 && v > .5 ? 'light' : 'grey'; if (h > 130 && h < 180 && s > .6) return 'green'; if (h > 225 && h < 270) return 'violet'; if (h > 8 && h < 40 && v > .82) return 'skin'; if (h > 36 && h < 56) return 'gold'; if (h > 5 && h < 32) return onHead ? 'hair' : 'leather';
}
function geometry(kind, team, robe, dye) {               // robe: nhuộm cả áo trên người, không chỉ áo choàng
  const key = kind + (team ?? '') + '/' + (robe ?? '') + (dye ? JSON.stringify(dye) : ''); if (geos.has(key)) return geos.get(key); const d = CAST[kind].g, g = new THREE.BufferGeometry(), c = Float32Array.from(raw(d.c, Uint8Array), v => (v / 255) ** 2.2);
  if (team !== undefined) { const t = new THREE.Color(team); for (let i = 0; i < c.length; i += 3) if (c[i] > c[i + 1] * 2.6 && c[i] > c[i + 2] * 2.2 && c[i] > .12) { const l = c[i] * 1.5; c[i] = t.r * l; c[i + 1] = t.g * l; c[i + 2] = t.b * l; } }   // áo choàng đỏ đổi theo màu đội
  if (dye) { const o = raw(d.c, Uint8Array), J = raw(d.j, Uint8Array), W = raw(d.w, Uint8Array), hd = RIG[CAST[kind].rig].names.indexOf('head'), t = Object.fromEntries(Object.entries(dye).map(([k, x]) => [k, new THREE.Color(x)])); for (let v = 0; v < c.length / 3; v++) { const i = v * 3; let k = 0; for (let n = 1; n < 4; n++) if (W[v * 4 + n] > W[v * 4 + k]) k = n; const g = hue(o[i] / 255, o[i + 1] / 255, o[i + 2] / 255, J[v * 4 + k] === hd), q = t[g]; if (!q) continue; const l = Math.min(1.5, (Math.max(o[i], o[i + 1], o[i + 2]) / 255 / VREF[g]) ** 1.8); c[i] = q.r * l; c[i + 1] = q.g * l; c[i + 2] = q.b * l; } }
  if (dye?.stone !== undefined) {                      // hóa đá: bỏ màu gốc, chỉ giữ đậm nhạt; moss: rêu bám mặt trên
    const S = new THREE.Color(dye.stone), G = new THREE.Color(dye.moss ?? 0), P = raw(d.p, Int16Array), Y = raw(d.n, Int8Array); for (let i = 0; i < c.length; i += 3) { const r = Math.sin(P[i] * .013 + P[i + 1] * .021 + P[i + 2] * .017), l = (.42 + .75 * Math.sqrt(c[i] * .3 + c[i + 1] * .59 + c[i + 2] * .11)) * (1 + r * .1), m = dye.moss !== undefined && Y[i + 1] > 62 && r > -.15 ? .75 : 0; c[i] = (S.r * (1 - m) + G.r * m) * l; c[i + 1] = (S.g * (1 - m) + G.g * m) * l; c[i + 2] = (S.b * (1 - m) + G.b * m) * l; }
  }
  if (robe !== undefined) { const t = new THREE.Color(robe), J = raw(d.j, Uint8Array), W = raw(d.w, Uint8Array), names = RIG[CAST[kind].rig].names; for (let v = 0; v < c.length / 3; v++) { let k = 0; for (let i = 1; i < 4; i++) if (W[v * 4 + i] > W[v * 4 + k]) k = i; const i = v * 3; if (/^(spine|chest|hips)$/.test(names[J[v * 4 + k]]) && Math.max(c[i], c[i + 1], c[i + 2]) < Math.min(c[i], c[i + 1], c[i + 2]) * 2.2) { const l = Math.min(1, .5 + c[i + 1] * 1.6); c[i] = t.r * l; c[i + 1] = t.g * l; c[i + 2] = t.b * l; } } }
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(raw(d.p, Int16Array), v => v / 2000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(raw(d.n, Int8Array), v => v / 120), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(raw(d.j, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(raw(d.w, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(raw(d.i, Uint16Array), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3); geos.set(key, g); return g;
}
const base = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 });
const UP = /spine|chest|arm|wrist|hand|head|^Torso|Neck|Shoulder|Head|Arm/;
export function makeRig(kind, scale, team, robe, dye) {
  const C = CAST[kind], R = RIG[C.rig], root = new THREE.Group(), yaw = new THREE.Group(), m = base.clone(), g = geometry(kind, team, robe, dye), mesh = new THREE.SkinnedMesh(g, m), inv = []; if (dye?.moss !== undefined) { m.flatShading = true; m.roughness = .95; }
  const bones = R.names.map((n, i) => { const b = new THREE.Bone(), [x, y, z, a, s, d, w] = C.b[i]; b.name = n; inv.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(a, s, d, w), new THREE.Vector3(1, 1, 1)).invert()); return b; });
  R.par.forEach((p, i) => (p < 0 ? yaw : bones[p]).add(bones[i])); mesh.castShadow = mesh.receiveShadow = true; yaw.add(mesh); root.add(yaw); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); mesh.boundingSphere = g.boundingSphere; root.scale.setScalar(scale);
  const u = { root, yaw, mesh, mats: [m], scale, rig: C.rig, kind, bones, at: {}, mask: R.names.map(n => UP.test(n)), armR: R.names.map(n => /(arm|wrist|hand|slot)\w*\.r$/.test(n)), armL: R.names.map(n => /(arm|wrist|hand|slot)\w*\.l$/.test(n)), flip: R.names.map((n, i) => { const o = R.names.indexOf(n.endsWith('.l') ? n.slice(0, -1) + 'r' : n.endsWith('.r') ? n.slice(0, -1) + 'l' : n); return o < 0 ? i : o; }), low: buf(bones.length), phase: Math.random(), fresh: true }; bones.forEach((b, i) => u.at[b.name] = i);
  // Chỗ cầm vũ khí. Quái không có khớp cầm thì đặt ở đầu cẳng tay
  const h = u.hand = new THREE.Group(), slot = u.at['handslot.r'], arm = u.at['LowerArm.R'];
  if (slot !== undefined) { h.rotation.x = Math.PI; bones[slot].add(h); }
  else if (arm !== undefined) {
    const P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, o = new THREE.Vector3(...C.b[arm]), far = [], v = new THREE.Vector3(); let top = 0; for (let i = 0; i < P.count; i++) if (I.getX(i) === arm && W.getX(i) > .7) { v.fromBufferAttribute(P, i); const d = v.distanceTo(o); far.push([d, v.clone()]); top = Math.max(top, d); }
    const c = new THREE.Vector3(); let n = 0; for (const [d, p] of far) if (d > top * .62) { c.add(p); n++; } if (n) c.divideScalar(n); h.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2); h.position.copy(c); h.updateMatrix(); h.applyMatrix4(inv[arm]); bones[arm].add(h);
  }
  const left = u.at['handslot.l']; if (left !== undefined) { u.off = new THREE.Group(); u.off.rotation.x = Math.PI; bones[left].add(u.off); }   // tay trái: vũ khí thứ hai khi nổi giận
  return u;
}
// Gắn thêm đồ lên đầu, tọa độ tính theo dáng đứng gốc
export function onHead(u, o, x, y, z) { const i = u.at.head ?? u.at.Head; o.position.set(x, y, z); o.updateMatrix(); o.applyMatrix4(u.mesh.skeleton.boneInverses[i]); u.bones[i].add(o); return o; }
export function onChest(u, o, x, y, z) { const i = u.at.chest; o.position.set(x, y, z); o.updateMatrix(); o.applyMatrix4(u.mesh.skeleton.boneInverses[i]); u.bones[i].add(o); return o; }
// Chép hình ở dáng hiện tại, dùng cho bóng mờ khi lướt
export function freeze(mesh) { const p = mesh.geometry.attributes.position, a = new Float32Array(p.count * 3), v = new THREE.Vector3(), g = new THREE.BufferGeometry(); mesh.skeleton.update(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); mesh.applyBoneTransform(i, v); v.toArray(a, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(mesh.geometry.index); return g; }

const q = new THREE.Quaternion();
function set(m, dt, speed) {
  const k = m.fresh ? 1 : 1 - Math.exp(-dt * speed), o = m.low; m.fresh = false;
  m.bones.forEach((b, j) => { q.fromArray(o.q, j * 4); b.quaternion.slerp(q, k); const i = j * 3; b.position.x += (o.t[i] - b.position.x) * k; b.position.y += (o.t[i + 1] - b.position.y) * k; b.position.z += (o.t[i + 2] - b.position.z) * k; b.scale.x += (o.s[i] - b.scale.x) * k; b.scale.y += (o.s[i + 1] - b.scale.y) * k; b.scale.z += (o.s[i + 2] - b.scale.z) * k; });
}
export function fall(m, k, dt) { const c = clip(m.rig, 'Death_A') ?? clip(m.rig, 'Death'); m.inner && (m.inner.position.y = 0); m.yaw.scale.setScalar(1); sample(c, k, m.low); set(m, dt, 30); }

/* ---------- chọn dáng ---------- */
const LEG = new THREE.Quaternion(), UPZ = new THREE.Vector3(0, 0, 1);
const gunMouth = m => m.gun === 'lips';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), TWO = ['hammer', 'great', 'dark', 'bonesword', 'fang', 'spear', 'drake', 'greatblade', 'dawn', 'broom', 'mistscythe'], BOW = ['bow', 'crossbow', 'venom', 'star', 'rootbow', 'longbow', 'phoenix'], STAB = ['spear', 'drake', 'bread'];
export const FLY = { bomber: .75, bat: .85, crystal: .35, dragon: .55, mistdragon: .55, ghost: .5, lampghost: .5 }, HOP = ['slime', 'slimelet', 'lavaslime'];
export function poseRig(u, dt) {
  const m = u.model, R = m.rig, sp = Math.hypot(u.vx, u.vz), wind = u.wind || 0, C = n => clip(R, n), now = performance.now() / 1000; u.walk = (u.walk || 0) + sp * dt * (R === 'kk' ? 2.05 : R === 'wolf' ? 2.6 : 2.7) / m.scale; m.phase = (m.phase + dt) % 1000;
  if (wind < .1 && (u.pw || 0) > .5) u.st = .34; u.pw = wind; u.st = Math.max(0, (u.st || 0) - dt); if ((u.kick || 0) > (u.pk || 0) + .3 && !(u.swing > 0)) u.st = Math.max(u.st, .3); u.kick = Math.max(0, (u.kick || 0) - dt * (u.hero || u.mate ? 6 : 4)); u.pk = u.kick;
  const hitting = u.swing > 0 ? 1 - u.swing / u.swingMax : u.st > 0 ? 1 - u.st / .34 : -1, loop = c => (m.phase / c.d) % 1, air = (u.y || 0) > .05, cyc = ((u.walk / (Math.PI * 2)) % 1 + 1) % 1;
  let low, lk, up = null, uk = 0, left = false, pair = false, face = u.aim, speed = 20; const strike = (c, lead = .06, tail = .12) => { up = c; const a = Math.max(0, c.hit[0] - lead), b = Math.min(1, c.hit[1] + tail); uk = hitting >= 0 ? a + (b - a) * (1 - (1 - hitting) ** 1.6) : a * wind; speed = 42; };
  if (R === 'kk') {
    low = C(sp < .5 ? 'Idle' : 'Running_A'); lk = sp < .5 ? loop(low) : cyc;
    if (sp > .5) { const a = wrap(Math.atan2(u.vx, u.vz) - u.aim), b = Math.abs(a); if (b > 2.2) { low = C('Walking_Backwards'); } else if (b > .95) low = C(a > 0 ? 'Running_Strafe_Left' : 'Running_Strafe_Right'); }
    const gun = m.gun, dual = !!m.dual, two = !dual && TWO.includes(gun), bow = !dual && BOW.includes(gun);
    if (u.ride) { low = C('Sit_Chair_Idle'); lk = loop(low); }   // ngồi trên lưng thú
    else if (u.dash && u.blitz > 0) { low = C('Running_A'); lk = .28; face = Math.atan2(u.vx, u.vz); speed = 45; }   // lao tới chém, không lộn vòng
    else if (u.dash) { m.roll = (m.roll ?? 0) + dt / .24; low = C('Dodge_Forward'); lk = Math.min(1, m.roll); face = Math.atan2(u.vx, u.vz); speed = 45; } else m.roll = 0;
    u.kr = Math.max(0, (u.kr || 0) - dt * 6); u.kl = Math.max(0, (u.kl || 0) - dt * 6); m.rant = u.kick > .9 ? .5 : Math.max(0, (m.rant || 0) - dt);
    if (u.ride) { if (u.kick > .05) { up = C('1H_Ranged_Shoot'); uk = (1 - u.kick) * .35; speed = 34; } }   // chỉ tay ra lệnh cho thú, không cầm vũ khí
    else if (u.blitz > 0) { up = C('1H_Melee_Attack_Slice_Horizontal'); uk = .3 + .4 * (1 - u.blitz / .34); speed = 45; } else if (u.claw > 0) { strike(C('1H_Melee_Attack_Slice_Diagonal')); left = (u.swingSide || 1) < 0; }
    else if (u.dash); else if (gun === 'lips') { if (m.rant > 0 && C('Taunt')) { up = C('Taunt'); uk = loop(up); } } else if (air) { low = C('Jump_Idle'); lk = loop(low); if (u.melee) { up = C('2H_Melee_Attack_Chop'); uk = .3; } }
    else if (u.melee) { if (hitting >= 0 || wind > 0) { strike(C(STAB.includes(gun) ? '2H_Melee_Attack_Stab' : u.spin ? '2H_Melee_Attack_Spin' : dual || gun === 'fist' || gun === 'claw' ? '1H_Melee_Attack_Slice_Diagonal' : two ? (u.swingSide || 1) > 0 ? '2H_Melee_Attack_Slice' : '2H_Melee_Attack_Chop' : (u.swingSide || 1) > 0 ? '1H_Melee_Attack_Slice_Diagonal' : '1H_Melee_Attack_Slice_Horizontal')); left = dual ? u.hnd === 2 : (gun === 'fist' || gun === 'claw') && (u.swingSide || 1) < 0; } else if (two) { up = C('2H_Melee_Idle'); uk = loop(up); } }
    else if (gun && !u.hero && !u.mate && !bow) { if (hitting >= 0) { up = C('Spellcast_Shoot'); uk = hitting * .5; speed = 34; } else if (wind > 0) { up = C('Spellcasting'); uk = loop(up); } }
    else if (gun && dual) pair = true;   // hai tay hai súng: mỗi tay giật riêng, xem bên dưới
    else if (gun) { up = C(bow ? '2H_Ranged_Aiming' : '1H_Ranged_Aiming'); uk = loop(up); speed = 30; if (hitting >= 0 || u.kick > .05) { up = C(bow ? '2H_Ranged_Shoot' : '1H_Ranged_Shoot'); uk = (hitting >= 0 && !u.hero && !u.mate ? hitting : 1 - u.kick) * .35; } }
    if (u.pour && sp < .5) { up = C('1H_Ranged_Aiming'); uk = loop(up); speed = 20; }   // cầm bình tưới
    if (m.roar > 0) { m.roar -= dt; if (hitting < 0 && !u.dash) { up = C('Spellcast_Raise'); uk = 1 - m.roar / .5; speed = 30; } }   // gầm lên lúc nổi giận
  } else if (['wolf', 'bull', 'stag'].includes(R)) {
    low = C(sp > 3 ? 'Gallop' : sp > .4 ? 'Walk' : 'Idle_2'); lk = sp > .4 ? cyc : loop(low); if (hitting >= 0) { low = C('Gallop_Jump'); lk = .15 + hitting * .75; speed = 30; } else if (wind > 0) { low = C('Attack') ?? C('Attack_Headbutt'); lk = low.hit[0] * wind * .9; }
  } else if (C('Weapon')) {
    low = C(sp > 3.2 ? 'Run' : sp > .4 ? 'Walk' : 'Idle'); lk = sp > .4 ? cyc : loop(low); if (air) { low = C('Jump_Idle'); lk = loop(low); } else if (hitting >= 0 || wind > 0) strike(C(u.id % 2 || m.gun ? 'Weapon' : 'Punch'), .03, .16);
  } else if (C('Fast_Flying')) {
    low = C(sp > 2.6 ? 'Fast_Flying' : 'Flying_Idle'); lk = loop(low); if (hitting >= 0 || wind > 0) { const c = C(m.kind === 'dragon' && (u.swing > 0) || m.kind === 'crystal' ? 'Punch' : 'Headbutt'); strike(c, .02, .2); if (m.kind === 'bat' || m.kind === 'bomber') { low = up; lk = uk; up = null; } }
  } else {
    low = C(sp > .4 && !HOP.includes(m.kind) ? 'Walk' : 'Idle'); lk = sp > .4 ? cyc : loop(low); if (hitting >= 0 || wind > .3 && !HOP.includes(m.kind)) { low = C('Bite_Front'); lk = hitting >= 0 ? .3 + hitting * .7 : wind * .25; speed = 34; }
  }
  sample(low, lk, m.low); if (up) { const k = u.ride || (sp > .5 || gunMouth(m)) && !u.dash ? m.mask : null; if (left) { mirror(up, uk, m.low, k, m.flip); if (!u.spin) sample(up, Math.min(1, up.hit[1] + .12), m.low, m.armR); } else sample(up, uk, m.low, k); }   // tay trái đánh thì tay phải còn giữ thế vừa chém xong
  if (pair) for (const [k, l] of [[u.kr, 0], [u.kl, 1]]) { const c = C(k > .05 ? '1H_Ranged_Shoot' : '1H_Ranged_Aiming'), at = k > .05 ? (1 - k) * .35 : loop(c); speed = 38; if (l) mirror(c, at, m.low, m.armL, m.flip); else sample(c, at, m.low, m.armR); }
  if (u.ride) for (const [n, s] of [['upperleg.l', 1], ['upperleg.r', -1]]) { const i = m.at[n] * 4; q.fromArray(m.low.q, i).premultiply(LEG.setFromAxisAngle(UPZ, s * .62)); q.toArray(m.low.q, i); }
  set(m, dt, speed);
  m.yaw.rotation.y += wrap(face - m.yaw.rotation.y) * (u.dash ? 1 : Math.min(1, dt * 26)); let y = (u.y || 0) + (u.ride ? u.rideY || 0 : 0); if (FLY[m.kind]) y += FLY[m.kind] + Math.sin(now * 2.4 + (u.id || 0)) * .08;
  if (HOP.includes(m.kind)) { const hop = sp > 2.6 ? 1 : 0; u.h = (u.h || 0) + (hop - (u.h || 0)) * Math.min(1, dt * 14); const k = 1 + u.h * .24 - wind * .32; m.yaw.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); y += u.h * .45; } else if (!u.hero && !u.mate) { const k = 1 - wind * .07; m.yaw.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); }
  m.root.position.set(u.x, y, u.z);
}
