// Vòng lặp game, chiến đấu, quái, HUD.
import * as THREE from 'three';
import { makeUnit, eliteLook, mugs, makeWeapon, model, caps, poseUnit, prop, weaponIcons, portraits, WEAR, cage, closet, wraith, crackTex, waveTex, tex, M, mat, rnd, pick, ball, box, cone, cyl } from './models.js';
import { buildLevel, idx, THEMES, LAST, HARDEST, HIDE, HAUNT } from './dungeon.js';
import { sfx, startAudio, toggleMute, setMood, setVol, SOUNDS } from './audio.js';
import { makeFx, arcGeo, phone, SOLID, SCORCH, FROST, SPLAT, TAIL } from './fx.js';
import { openNet, fits } from './net.js';
import { save, edit, earn, bank, flush, pay, noPrep } from './save.js';
import { fall, FLY, onHead } from './rig.js';

const $ = id => document.getElementById(id), TAU = Math.PI * 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), ang = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ========== BẢNG CÂN BẰNG: chỉnh số ở đây ========== */
export const WEAPONS = {
  // rar: độ hiếm 0 trắng, 1 xanh lá, 2 xanh dương, 3 tím, 4 cam. fx: trạng thái gây ra
  sword:    { name: 'Kiếm hiệp sĩ', rar: 0, melee: true, dmg: 5, cd: .36, range: 2.1, arc: 2.3, mana: 0, kb: 5 },
  hammer:   { name: 'Búa chiến', rar: 1, fx: 'stun', melee: true, dmg: 13, cd: .78, range: 2.4, arc: 3.4, mana: 0, kb: 11, quake: true },
  bow:      { name: 'Cung gỗ', rar: 0, dmg: 4, cd: .32, speed: 18, mana: 1, shot: 'arrow', kb: 3, snd: 'bow' },
  crossbow: { name: 'Nỏ ba mũi', rar: 1, dmg: 4, cd: .52, speed: 20, mana: 2, shot: 'arrow', n: 3, spread: .17, kb: 3, snd: 'bow' },
  axe:      { name: 'Rìu ném', rar: 2, dmg: 7, cd: .5, speed: 13, mana: 2, shot: 'axe', pierce: true, kb: 4, snd: 'throw' },
  fire:     { name: 'Trượng lửa', rar: 3, fx: 'burn', dmg: 9, cd: .62, speed: 12, mana: 4, shot: 'fire', boom: 2.1, kb: 6, snd: 'fire' },
  ice:      { name: 'Đũa băng', rar: 2, fx: 'cold', dmg: 2.4, cd: .13, speed: 16, mana: 1, shot: 'ice', jitter: .12, kb: .8, snd: 'ice', col: 0x70d0ff },
  dagger:   { name: 'Dao găm', rar: 0, melee: true, dmg: 3.4, cd: .2, range: 1.75, arc: 1.7, mana: 0, kb: 2 },
  flame:    { name: 'Kiếm lửa', rar: 3, fx: 'burn', melee: true, dmg: 6.5, cd: .38, range: 2.3, arc: 2.5, mana: 1, kb: 5, col: 0xff8a30 },
  frost:    { name: 'Kiếm băng', rar: 3, fx: 'freeze', melee: true, dmg: 6, cd: .46, range: 2.3, arc: 2.4, mana: 1, kb: 4, col: 0x8fe0ff },
  venom:    { name: 'Cung độc', rar: 2, fx: 'poison', dmg: 4.5, cd: .36, speed: 19, mana: 2, shot: 'venom', kb: 2, snd: 'bow', col: 0x9dff4a },
  thunder:  { name: 'Trượng sét', rar: 3, fx: 'shock', dmg: 5.5, cd: .4, speed: 21, mana: 3, shot: 'spark', kb: 2, snd: 'zap', col: 0xffe45c },
  star:     { name: 'Cung tinh tú', rar: 4, dmg: 4.6, cd: .46, speed: 15, mana: 3, shot: 'star', n: 3, spread: .34, home: true, kb: 2, snd: 'star', col: 0x9fd0ff },
  // Vũ khí của trùm: chỉ rơi khi hạ trùm, không cần dung hợp nên ngốn nhiều mana. wave: vung kiếm phóng thêm đạn
  scepter:  { name: 'Trượng Tư Tế', boss: 1, rar: 4, fx: 'poison', dmg: 7, cd: .56, speed: 11, mana: 7, shot: 'hex', boom: 1.5, home: true, kb: 3, snd: 'hex', col: 0x9dff4a },
  bonesword: { name: 'Đại kiếm xương', boss: 1, rar: 4, fx: 'fear', melee: true, dmg: 9, cd: .54, range: 2.7, arc: 2.7, mana: 4, kb: 7, col: 0x9fe8ff, wave: { shot: 'bone', n: 3, spread: .28, speed: 14, dmg: 4, kb: 2 } },
  dark:     { name: 'Hắc Vương kiếm', boss: 1, rar: 4, fx: 'burn', melee: true, dmg: 11, cd: .5, range: 2.7, arc: 2.6, mana: 5, kb: 8, col: 0xff5030, wave: { shot: 'moon', n: 1, spread: 0, speed: 13, dmg: 7, kb: 4, fx: 'burn', pierce: true } },
  rootbow:  { name: 'Cung Cổ Thụ', boss: 1, rar: 4, fx: 'poison', dmg: 6.5, cd: .42, speed: 19, mana: 6, shot: 'venom', n: 2, spread: .12, pierce: true, kb: 3, snd: 'bow', col: 0xb8ff6a },
  icescepter: { name: 'Quyền trượng băng', boss: 1, rar: 4, fx: 'freeze', dmg: 4.2, cd: .5, speed: 16, mana: 7, shot: 'ice', n: 5, spread: .16, kb: 2, snd: 'ice', col: 0x9fe8ff },
  fang:     { name: 'Nanh Rồng', boss: 1, rar: 4, fx: 'burn', melee: true, dmg: 10, cd: .52, range: 2.7, arc: 2.6, mana: 5, kb: 7, col: 0xff8a30, wave: { shot: 'fire', n: 3, spread: .3, speed: 13, dmg: 5, kb: 3, fx: 'burn', boom: 1.2 } },
  // Bản 3. how: câu mách cách dùng khi nhặt. Thêm món mới thì luôn thêm ở cuối vì chơi chung gửi số thứ tự
  spear:    { name: 'Giáo dài', how: 'đâm xa xuyên cả hàng, trúng thì quái dễ tổn thương', rar: 1, fx: 'weak', melee: true, thrust: .5, dmg: 6.5, cd: .46, range: 3.5, arc: .3, mana: 0, kb: 6 },
  shuriken: { name: 'Phi tiêu', how: 'nảy tường 3 lần', rar: 1, dmg: 3.4, cd: .25, speed: 17, mana: 1, shot: 'shuriken', bounce: 3, spin: 22, kb: 1.5, snd: 'throw', col: 0xcfe0ff },
  flask:    { name: 'Bình lửa', how: 'ném vào chỗ con trỏ, nổ rồi để lại lửa', rar: 2, fx: 'burn', lob: true, dmg: 10, cd: .85, mana: 4, boom: 1.9, kb: 6, snd: 'throw', col: 0xff8a30 },
  longbow:  { name: 'Trường cung', how: 'giữ để tụ lực, đủ lực bắn xuyên', rar: 2, charge: .75, dmg: 5, full: 19, cd: .22, speed: 17, fast: 28, mana: 2, shot: 'arrow', kb: 4, snd: 'bow' },
  greatblade: { name: 'Đại đao tụ khí', how: 'giữ để tụ lực, đủ lực chém xoay quanh mình', rar: 3, melee: true, charge: .7, dmg: 8, full: 21, cd: .4, range: 2.5, arc: 2.5, mana: 1, kb: 8, col: 0x7fe0ff },
  ray:      { name: 'Trượng tia sáng', how: 'giữ để chiếu tia xuyên quái', rar: 3, beam: 9, dmg: 3.2, cd: .16, mana: 1, kb: .5, snd: 'beam', col: 0xffe070 },
  orbs:     { name: 'Sách hộ thân', how: 'cầu phép xoay quanh người, chặn đạn', rar: 3, orbit: 1.9, dmg: 5, cd: .6, mana: 6, n: 3, shot: 'ward', kb: 3, snd: 'orbs', col: 0x8fb4ff },
  prism:    { name: 'Trượng lăng kính', how: 'đạn tách đôi hai lần', rar: 2, dmg: 5.5, cd: .44, speed: 14, mana: 2, shot: 'prism', split: 2, kb: 2, snd: 'star', col: 0xd89cff },
  moonblade: { name: 'Kiếm trăng', how: 'chém ra lưỡi liềm bay xa', rar: 3, melee: true, dmg: 6, cd: .42, range: 2.3, arc: 2.4, mana: 1, kb: 4, col: 0x9fc4ff, wave: { shot: 'moon', n: 1, spread: .3, speed: 14, dmg: 5, kb: 2, pierce: true, col: 0x9fc4ff } },
  carrot:   { name: 'Cà rốt', how: 'nảy từ con này sang con khác', rar: 1, dmg: 4.6, cd: .42, speed: 16, mana: 1, shot: 'carrot', hop: 3, spin: 16, kb: 3, snd: 'throw', col: 0xff9a40 },
  fish:     { name: 'Cá hồi', how: 'cú tát thứ ba làm choáng', rar: 1, melee: true, combo: 3, dmg: 3.6, cd: .3, range: 2.1, arc: 2.3, mana: 0, kb: 7, col: 0xa8d8f0, snd: 'slap' },
  guitar:   { name: 'Đàn guitar', how: 'gảy ra sóng âm, hợp âm thứ tư quét sạch đạn', rar: 2, combo: 4, strum: 2.9, dmg: 5.2, cd: .46, mana: 2, kb: 8, snd: 'strum', col: 0xffc060 },
  drake:    { name: 'Thương Rồng', how: 'đâm xa và phun cầu lửa', rar: 5, fx: 'burn', melee: true, thrust: .6, dmg: 11, cd: .46, range: 3.9, arc: .3, mana: 2, kb: 7, col: 0xff6a30, wave: { shot: 'fire', n: 1, spread: .2, speed: 15, dmg: 7, kb: 4, fx: 'burn', boom: 1.4, col: 0xff8a30 } },
  phoenix:  { name: 'Cung Phượng Hoàng', how: 'giữ để tụ lực, đủ lực tên tách thành đàn lửa', rar: 5, fx: 'burn', charge: .65, dmg: 10, full: 33, cd: .22, speed: 17, fast: 24, mana: 3, shot: 'phoenix', split: 2, kb: 4, snd: 'bow', col: 0xffa030 },
  dawn:     { name: 'Kiếm Nhật Nguyệt', how: 'ba lưỡi liềm nảy tường, hai cầu sáng hộ thân', rar: 6, melee: true, dmg: 10, cd: .44, range: 2.7, arc: 2.6, mana: 2, kb: 7, col: 0xff8ae8, orbit: 1.7, ward: 2, wave: { shot: 'moon', n: 3, spread: .34, speed: 14, dmg: 4, kb: 3, pierce: true, bounce: 2, life: 1.1, col: 0xff8ae8 } },
  // Bộ đồ bẩn bựa. mess: nổ văng bẩn. pop: nổ xong văng thêm đạn. boomer: bay một lúc rồi vòng về. mouth: đeo miệng. gold: đạn đặc biệt ở phát cuối của combo
  plunger:  { name: 'Cây thụt bồn cầu', how: 'bắn cục phân phát nổ, dính là trúng độc', rar: 2, fx: 'poison', dmg: 6.5, cd: .55, speed: 13, mana: 2, shot: 'poo', boom: 1.7, mess: 'poo', spin: 6, kb: 5, snd: 'plunge', col: 0xb07a3a },
  bigplunger: { name: 'Cây thụt khổng lồ', how: 'cục phân bự nổ văng ra sáu cục nhỏ', rar: 5, fx: 'poison', dmg: 27, cd: 1, speed: 10, mana: 5, shot: 'bigpoo', r: .42, boom: 2.9, mess: 'poo', spin: 3, kb: 10, snd: 'plunge', col: 0xc08a3a, pop: { n: 6, shot: 'poo', speed: 8, life: .34, dmg: 6, boom: 1.2, mess: 'poo', spin: 9, kb: 3, fx: 'poison', col: 0xb07a3a } },
  lips:     { name: 'Cái môi chửi', how: 'gắn vào miệng, chửi ra chữ xuyên quái làm quái sợ bỏ chạy, câu thứ tư làm choáng', rar: 3, fx: 'fear', mouth: true, combo: 4, dmg: 5.4, cd: .36, speed: 11, mana: 1, shot: 'word', r: .42, life: .95, pierce: true, kb: 6, snd: 'curse', col: 0xff6ab0 },
  horse:    { name: 'Ngựa cầu vồng', how: 'phun cầu vồng từ mông, dội tường năm lần', rar: 4, dmg: 7, cd: .5, speed: 15, mana: 3, shot: 'rainbow', r: .34, life: 1.9, bounce: 5, pierce: true, kb: 2, snd: 'neigh', col: 0xff9ad8 },
  bananas:  { name: 'Nải chuối', how: 'chuối bay vòng về, rơi vỏ làm quái trượt té', rar: 2, dmg: 4, cd: .55, speed: 13, mana: 2, shot: 'banana', n: 3, spread: .36, boomer: .42, peel: true, pierce: true, spin: 18, kb: 2, snd: 'throw', col: 0xffe04a },
  chicken:  { name: 'Gà mái đẻ trứng', how: 'đẻ trứng liên thanh, trứng thứ tám là trứng vàng nổ to', rar: 3, combo: 8, dmg: 2.5, cd: .14, speed: 16, mana: 1, shot: 'egg', jitter: .13, kb: 1, snd: 'cluck', col: 0xfff0c0, gold: { shot: 'goldegg', dmg: 14, boom: 1.9, kb: 6, col: 0xffc428 } },
  slipper:  { name: 'Dép tổ ong của mẹ', how: 'tự tìm quái, vả xong bay sang con khác', rar: 3, dmg: 7, cd: .52, speed: 15, mana: 2, shot: 'slipper', home: true, hop: 2, slap: 'slap', spin: 20, kb: 8, snd: 'throw', col: 0xf4e6b8 },
  durian:   { name: 'Sầu riêng', how: 'ném vào chỗ con trỏ, nổ văng gai và bốc mùi', rar: 3, fx: 'poison', lob: true, toss: 'durian', mess: 'durian', zone: 'stink', dmg: 12, cd: .9, mana: 4, boom: 2, kb: 7, snd: 'throw', col: 0xc8d04a, pop: { n: 10, shot: 'spine', speed: 13, life: .45, dmg: 3.5, kb: 2, col: 0xd8e060 } },
  // Đồ thường, dễ gặp ở mọi rương. slap: tiếng lúc trúng mặt. reflect: đánh bật đạn ngược lại
  book:     { name: 'Cuốn kinh', how: 'chọi vào mặt quái rồi sách tự bay về tay', rar: 0, dmg: 6.4, cd: .45, speed: 16, mana: 1, shot: 'book', r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 8, snd: 'throw', col: 0xffe6a0 },
  sling:    { name: 'Ná cao su', how: 'sỏi nảy tường một lần', rar: 0, dmg: 3.4, cd: .32, speed: 19, mana: 1, shot: 'pebble', bounce: 1, kb: 2, snd: 'bow', col: 0xd8dee8 },
  broom:    { name: 'Chổi quét nhà', how: 'quét rộng, đẩy quái văng xa', rar: 0, melee: true, dmg: 4.4, cd: .44, range: 2.5, arc: 3.3, mana: 0, kb: 12, col: 0xf2d47a },
  pan:      { name: 'Chảo gang', how: 'đánh bật đạn ngược về phía quái', rar: 0, melee: true, reflect: true, dmg: 6, cd: .5, range: 1.9, arc: 2.2, mana: 0, kb: 8, snd: 'pan' },
  bread:    { name: 'Ổ bánh mì', how: 'cứng như đá, đâm xuyên cả hàng', rar: 0, melee: true, thrust: .45, dmg: 4.6, cd: .34, range: 2.7, arc: .3, mana: 0, kb: 4, col: 0xf6d49a },
  wand:     { name: 'Đũa phép học trò', how: 'đạn sao tự tìm quái', rar: 0, dmg: 3.4, cd: .3, speed: 14, mana: 1, shot: 'star', home: true, kb: 1.5, snd: 'star', tint: 0xffc830, col: 0xffd84a },
  javelin:  { name: 'Lao gỗ', how: 'phóng xuyên cả hàng', rar: 0, dmg: 6.4, cd: .56, speed: 21, mana: 1, shot: 'javelin', pierce: true, kb: 4, snd: 'throw' },
  // Bộ dội tường, tia sáng dội, giật điện. grow: mỗi lần dội mạnh thêm bao nhiêu. rebound: dội cả vào quái. volt: số con sét nhảy qua. tesla: cầu sét tự giật quái ở gần
  ball:     { name: 'Bóng cao su', how: 'dội tường và dội cả vào quái, càng dội càng đau', rar: 1, dmg: 4, cd: .42, speed: 15, mana: 1, shot: 'ball', r: .22, bounce: 6, grow: .2, rebound: true, spin: 9, bsnd: 'hop', life: 2.8, kb: 4, snd: 'throw', col: 0xff8a50 },
  sawblade: { name: 'Đĩa cưa', how: 'xuyên quái, dội tường tám lần, càng dội càng đau', rar: 3, dmg: 5.5, cd: .55, speed: 16, mana: 2, shot: 'sawblade', r: .34, bounce: 8, grow: .15, pierce: true, spin: 26, life: 3, kb: 2, snd: 'throw', col: 0xcfe0ff },
  mirror:   { name: 'Gương soi', how: 'giữ để chiếu tia sáng, tia dội tường hai lần', rar: 1, beam: 11, bounce: 2, dmg: 2.1, cd: .2, mana: 1, kb: .4, snd: 'beam', col: 0x9fe8ff, edge: 0x2a80ff },
  sunray:   { name: 'Trượng Mặt Trời', how: 'giữ để chiếu tia nắng cháy, dội tường năm lần', rar: 5, fx: 'burn', beam: 24, bounce: 5, dmg: 4, cd: .14, mana: 1, kb: .5, snd: 'beam', col: 0xffc040, edge: 0xff5a10 },
  eel:      { name: 'Cá chình điện', how: 'quất trúng là giật, điện lan sang con bên cạnh', rar: 1, fx: 'shock', melee: true, dmg: 3.4, cd: .36, range: 2.2, arc: 2.2, mana: 0, kb: 3, col: 0xffe860, snd: 'slap' },
  volt:     { name: 'Roi sét', how: 'sét đánh ngay vào quái rồi nhảy qua năm con', rar: 3, fx: 'jolt', volt: 5, reach: 6, dmg: 7, cd: .42, mana: 2, kb: 2, snd: 'zap', col: 0xffe860 },
  storm:    { name: 'Trượng cầu sấm', how: 'cầu sét bay chậm, dội tường, giật mọi con ở gần', rar: 4, fx: 'jolt', tesla: 3, dmg: 6, tick: 2.2, cd: 1.1, speed: 5.5, mana: 5, shot: 'storm', r: .36, bounce: 4, bsnd: 'zap', pierce: true, life: 3.2, kb: 1, snd: 'zap', col: 0xffe860 },
  // Món khởi đầu của Thánh kỵ sĩ. daze: tụ đủ lực thì trúng ai cũng choáng
  flail:    { name: 'Chùy xích', how: 'giữ để tụ lực, đủ lực xoay quanh mình làm choáng', rar: 0, melee: true, charge: .9, daze: true, dmg: 4, full: 15, cd: .5, range: 2.2, arc: 2.2, mana: 0, kb: 8, col: 0xffe08a },
  // Đồ độc quyền của vườn (farm): chỉ thu hoạch mới có, rương và máy quay không ra, không dung hợp
  saber:    { name: 'Kiếm ánh sáng', farm: 1, how: 'chém bật đạn ngược về phía quái, không tốn mana', rar: 3, melee: true, reflect: true, dmg: 5.6, cd: .33, range: 2.3, arc: 2.4, mana: 0, kb: 4, snd: 'moon', col: 0x5dff8a },
  corn:     { name: 'Súng bắp rang', farm: 1, how: 'bắn bỏng ngô liên thanh', rar: 2, dmg: 1.9, cd: .11, speed: 16, mana: 1, shot: 'popcorn', jitter: .2, spin: 14, life: .7, kb: 1, snd: 'pop', col: 0xffe58a },
  melon:    { name: 'Dưa hấu', farm: 1, how: 'ném vào chỗ con trỏ, nổ văng hạt, vỏ làm quái trượt té', rar: 2, lob: true, toss: 'melon', mess: 'melon', zone: 'peel', dmg: 10, cd: .9, mana: 3, boom: 1.9, kb: 6, snd: 'throw', col: 0xff5a5a, pop: { n: 9, shot: 'pip', speed: 13, life: .4, dmg: 2.5, kb: 1, col: 0xff5a5a } },
  duck:     { name: 'Vịt cao su', farm: 1, how: 'dội tường, dội cả vào quái, càng dội càng đau', rar: 1, dmg: 4.4, cd: .5, speed: 13, mana: 1, shot: 'duck', r: .24, bounce: 6, grow: .15, rebound: true, spin: 7, bsnd: 'slip', slap: 'slip', life: 2.8, kb: 6, snd: 'slip', col: 0xffd83a },
  pea:      { name: 'Cây đậu bắn', farm: 1, how: 'mỗi lần nhả ba hạt đậu', rar: 2, dmg: 2.1, cd: .42, speed: 17, mana: 1, shot: 'pea', n: 3, spread: .08, kb: 2, snd: 'pop', col: 0x8ae85a },
  // Bình là vũ khí: còn thuốc hay đã rỗng đều chọi được, bình tự bay về tay. fill: thuốc thứ mấy trong POTION, bình rỗng thì không có
  jar0:     { name: 'Bình máu nhỏ', farm: 1, jar: 1, fill: 0, how: 'chọi rồi bay về tay, uống thì bạn và bạn đồng hành hồi 3 máu', rar: 1, shot: 'vial0', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0xff5a5a },
  jar1:     { name: 'Bình máu lớn', farm: 1, jar: 1, fill: 1, how: 'chọi rồi bay về tay, uống thì bạn và bạn đồng hành hồi đầy máu', rar: 2, shot: 'vial1', dmg: 5, cd: .3, speed: 15, mana: 0, r: .26, boomer: .55, slap: 'bonk', spin: 12, kb: 8, snd: 'throw', col: 0xff4a84 },
  jar2:     { name: 'Bình mana nhỏ', farm: 1, jar: 1, fill: 2, how: 'chọi rồi bay về tay, uống thì hồi 70 mana', rar: 1, shot: 'vial2', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0x5aa0ff },
  jar3:     { name: 'Bình mana lớn', farm: 1, jar: 1, fill: 3, how: 'chọi rồi bay về tay, uống thì hồi đầy mana', rar: 2, shot: 'vial3', dmg: 5, cd: .3, speed: 15, mana: 0, r: .26, boomer: .55, slap: 'bonk', spin: 12, kb: 8, snd: 'throw', col: 0x7a7aff },
  jarS:     { name: 'Bình rỗng nhỏ', farm: 1, jar: 1, how: 'hết thuốc, vẫn chọi được', rar: 0, shot: 'vial', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0xd8f2ff },
  jarB:     { name: 'Bình rỗng lớn', farm: 1, jar: 1, how: 'hết thuốc, vẫn chọi được', rar: 0, shot: 'bigvial', dmg: 5, cd: .3, speed: 15, mana: 0, r: .26, boomer: .55, slap: 'bonk', spin: 12, kb: 8, snd: 'throw', col: 0xd8f2ff },
  jar4:     { name: 'Bình chạy nhanh', farm: 1, jar: 1, fill: 4, how: 'chọi rồi bay về tay, uống thì chạy nhanh gấp đôi trong 30 giây', rar: 2, shot: 'vial4', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0x8af06a },
  jar5:     { name: 'Bình hăng máu', farm: 1, jar: 1, fill: 5, how: 'chọi rồi bay về tay, uống thì chiêu hồi nhanh gấp đôi trong 90 giây', rar: 2, shot: 'vial5', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0xd08cff },
  jar6:     { name: 'Bình nước ớt', farm: 1, jar: 1, fill: 6, how: 'chọi rồi bay về tay, uống thì đánh đau hơn 30% và gây cháy trong 40 giây', rar: 2, shot: 'vial6', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0xff9a4e },
  jar7:     { name: 'Bình tí hon', farm: 1, jar: 1, fill: 7, how: 'chọi rồi bay về tay, uống thì người bé lại, đạn khó trúng trong 40 giây', rar: 2, shot: 'vial7', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0x8ff0e8 },
  jar8:     { name: 'Bình bong bóng', farm: 1, jar: 1, fill: 8, how: 'chọi rồi bay về tay, uống thì đỡ trọn 5 đòn kế tiếp', rar: 2, shot: 'vial8', dmg: 3, cd: .3, speed: 15, mana: 0, r: .26, boomer: .5, slap: 'bonk', spin: 15, kb: 5, snd: 'throw', col: 0xffb8ec },
  // Món khởi đầu của Người sói (own): không rơi từ rương, không vào album
  claw:     { name: 'Vuốt sói', own: 1, how: 'cào rất nhanh, phải áp sát', rar: 0, melee: true, dmg: 3.3, cd: .21, range: 1.75, arc: 2, mana: 0, kb: 2, col: 0xffd9a0 },
  skull:    { name: 'Trượng sọ', own: 1, how: 'hồn ma tự tìm quái', rar: 0, dmg: 3.4, cd: .3, speed: 14, mana: 1, shot: 'star', home: true, kb: 1.5, snd: 'soul', col: 0xc86bff },   // của Thầy gọi hồn
  mistscythe: { name: 'Lưỡi hái Sương', boss: 1, rar: 4, fx: 'freeze', melee: true, dmg: 10, cd: .52, range: 2.8, arc: 3, mana: 5, kb: 6, col: 0xa8e8ff, wave: { shot: 'moon', n: 3, spread: .34, speed: 12, dmg: 4.5, kb: 3, fx: 'cold', pierce: true, col: 0xa8e8ff } },   // của Rồng Sương
};
const farmed = Object.keys(WEAPONS).filter(w => WEAPONS[w].farm && !WEAPONS[w].jar), common = w => !WEAPONS[w].boss && !WEAPONS[w].farm && !WEAPONS[w].own;   // common: vũ khí có thể ra từ rương, máy quay, lò rèn
// Dung hợp: cầm đủ hai món đầu thì ghép thành món thứ ba. Món mạnh luôn ghép tiếp với một món nhặt được, nên không bao giờ cần ba tay
// Tay không: tự dùng khi hết mana. Không nằm trong danh sách vũ khí nên không rơi ra, không dung hợp
Object.defineProperty(WEAPONS, 'fist', { value: { name: 'Tay không', rar: 0, melee: true, bare: true, dmg: 3, cd: .34, range: 1.6, arc: 2, mana: 0, kb: 4 } });
export const MIX = [
  ['hammer', 'javelin', 'axe'], ['hammer', 'dagger', 'axe'], ['wand', 'fish', 'ice'], ['bow', 'fish', 'venom'], ['dagger', 'crossbow', 'venom'], ['sling', 'pan', 'flask'], ['bow', 'javelin', 'longbow'],
  ['wand', 'shuriken', 'prism'], ['book', 'wand', 'prism'], ['bow', 'pan', 'guitar'], ['broom', 'sling', 'plunger'], ['carrot', 'shuriken', 'bananas'],
  ['sword', 'hammer', 'flame'], ['sword', 'fish', 'frost'], ['ice', 'spear', 'frost'], ['sword', 'shuriken', 'moonblade'], ['dagger', 'shuriken', 'moonblade'], ['wand', 'hammer', 'thunder'], ['hammer', 'spear', 'greatblade'], ['book', 'shuriken', 'orbs'],
  ['fish', 'pan', 'lips'], ['bread', 'fish', 'lips'], ['bread', 'crossbow', 'chicken'], ['broom', 'shuriken', 'slipper'], ['carrot', 'spear', 'durian'], ['flask', 'wand', 'fire'], ['prism', 'wand', 'ray'],
  ['longbow', 'shuriken', 'star'], ['guitar', 'carrot', 'horse'], ['flame', 'spear', 'drake'], ['fire', 'crossbow', 'phoenix'], ['plunger', 'hammer', 'bigplunger'], ['moonblade', 'bonesword', 'dawn'], ['moonblade', 'fang', 'dawn'],
  ['ball', 'shuriken', 'sawblade'], ['axe', 'ball', 'sawblade'], ['ray', 'mirror', 'sunray'], ['prism', 'mirror', 'ray'], ['wand', 'eel', 'volt'], ['hammer', 'eel', 'thunder'], ['flail', 'eel', 'thunder'], ['flail', 'spear', 'greatblade'], ['thunder', 'ball', 'storm'], ['volt', 'ball', 'storm'],
];
export const mix = (a, b) => MIX.find(m => m[0] === a && m[1] === b || m[0] === b && m[1] === a)?.[2];
export const RAR = [['Thường', '#e8e2d4'], ['Tốt', '#6fce5a'], ['Hiếm', '#5aa9ff'], ['Rất hiếm', '#c27bff'], ['Sử thi', '#ff9d3c'], ['Huyền thoại', '#ff4b3e'], ['Thần thoại', '#ff6be0']];
const FX = ['', 'cold', 'burn', 'poison', 'shock', 'freeze', 'stun', 'icy', 'zap', 'jolt', 'fear', 'weak', 'howl'], FXN = { fear: 'có thể làm quái sợ bỏ chạy', weak: 'làm quái dễ tổn thương', cold: 'làm chậm', burn: 'gây cháy', poison: 'gây độc', shock: 'giật điện lan', jolt: 'giật điện', freeze: 'có thể đóng băng', stun: 'có thể gây choáng' };
// Chín nhân vật, mỗi người hai chiêu: chọn một ở tủ đồ (alt là chiêu thứ hai). gold: giá mua, không có thì mở sẵn. Chơi chung gửi số thứ tự nên người mới thêm ở cuối
export const CLASS = [
  { name: 'Hiệp sĩ', kind: 'hero', skill: 'Cuồng nộ', text: 'cầm hai vũ khí, tay phải đánh xong tay trái nối theo ngay, trong 4 giây. Cân bằng, dễ chơi.', cd: 16, alt: { skill: 'Dậm đất', text: 'dậm một cú 14 sát thương quanh mình, quái trúng thì choáng.', cd: 10 }, p: { hp: 6, maxHp: 6, guns: ['sword', 'bow'] } },
  { name: 'Pháp sư', kind: 'wizard', skill: 'Gọi sét', text: 'đánh 4 quái gần nhất và làm choáng. Nhiều mana.', cd: 8, alt: { skill: 'Vòng băng', text: 'đóng băng mọi quái ở gần trong 2 giây.', cd: 12 }, p: { hp: 5, maxHp: 5, mp: 230, maxMp: 230, guns: ['ice', 'dagger'] } },
  { name: 'Du hiệp', kind: 'rogue', skill: 'Mưa dao', text: 'phóng 14 dao tẩm độc quanh mình. Chạy nhanh, dễ chí mạng.', cd: 7, alt: { skill: 'Bom khói', text: 'quái trong khói nhận thêm 50% sát thương trong 4 giây, còn mình chạy nhanh.', cd: 11 }, p: { hp: 5, maxHp: 5, ar: 4, maxAr: 4, speed: 6.3, crit: .16, dashCd: .8, guns: ['dagger', 'bow'] } },
  { name: 'Nữ tu', kind: 'priest', skill: 'Ánh sáng', text: 'vòng sáng 6 giây, ai đứng trong được hồi tối đa 3 máu. Cứu người nhanh hơn.', cd: 15, alt: { skill: 'Áo sáng', text: 'cho mình và đồng đội đứng gần 3 giáp, đẩy lùi quái.', cd: 14 }, p: { hp: 6, maxHp: 6, mp: 190, maxMp: 190, guns: ['book', 'sword'] } },
  { name: 'Thánh kỵ sĩ', kind: 'paladin', skill: 'Khiên thánh', text: 'dựng khiên 4 giây, chặn mọi đòn và đổi đạn thành mana. Ít máu, giáp dày, đi chậm.', cd: 14, alt: { skill: 'Xung phong', text: 'lao khiên về phía trước, húc choáng quái và phá đạn trên đường.', cd: 8 }, p: { hp: 2, maxHp: 2, ar: 9, maxAr: 9, mp: 140, maxMp: 140, speed: 5, dashCd: 1.3, guns: ['flail', 'bow'] } },
  { name: 'Sát thủ', kind: 'assassin', gold: 400, skill: 'Lướt chém', text: 'lướt xuyên qua quái, chém 18 sát thương. Hạ được con nào thì chiêu hồi ngay. Nhanh, ít máu.', cd: 6, alt: { skill: 'Hóa bóng', text: 'trong 2,5 giây không trúng đòn, chạy nhanh và đòn nào cũng chí mạng.', cd: 14 }, p: { hp: 4, maxHp: 4, ar: 5, maxAr: 5, speed: 6.2, crit: .14, dashCd: .9, guns: ['dagger', 'javelin'] } },
  { name: 'Cung thủ tiên', kind: 'elf', gold: 500, skill: 'Tam tiễn', text: 'bắn liền ba mũi tên, mũi thứ ba nổ to. Đánh xa giỏi, giáp mỏng.', cd: 7, alt: { skill: 'Mưa tên', text: 'gọi mưa tên xuống chỗ ngắm trong 2,5 giây, quái trong mưa bị chậm.', cd: 11 }, p: { hp: 5, maxHp: 5, ar: 4, maxAr: 4, mp: 200, maxMp: 200, speed: 5.9, crit: .1, guns: ['bow', 'dagger'] } },
  { name: 'Người sói', kind: 'wolfman', gold: 650, skill: 'Cào điên cuồng', text: 'cào liên tục trong 1,6 giây, càng ít máu càng mạnh. Nhiều máu, ít giáp, đánh gần.', cd: 9, alt: { skill: 'Tiếng hú', text: 'quái ở gần sợ bỏ chạy, mình đánh đau hơn 30% trong 5 giây.', cd: 13 }, p: { hp: 8, maxHp: 8, ar: 3, maxAr: 3, mp: 120, maxMp: 120, speed: 5.9, guns: ['claw', 'sling'] } },
  { name: 'Thầy gọi hồn', kind: 'necro', gold: 800, skill: 'Bàn tay ma', text: 'đánh dấu 5 quái gần nhất, rồi tay ma trồi lên bóp mạnh. Nhiều mana, đi hơi chậm.', cd: 9, alt: { skill: 'Hút hồn', text: 'đánh mọi quái ở gần, mỗi con trả lại 10 mana.', cd: 10 }, p: { hp: 5, maxHp: 5, ar: 5, maxAr: 5, mp: 220, maxMp: 220, speed: 5.4, guns: ['skull', 'dagger'] } },
];
const SUIT = [0, 150, 300], skillOf = (c, s) => s ? CLASS[c].alt : CLASS[c], skillId = u => u.sk ? 10 + u.cls : u.cls;   // giá trang phục; chiêu thứ hai mang số từ 10
const DART = { dmg: 6, kb: 3, fx: 'poison' };
/* Thú cưỡi. Đang cưỡi thì cất vũ khí, chỉ dùng được ba thứ của thú: shot (chuột trái), skill (chuột phải), húc khi lướt.
   hp: sức của thú, đỡ đòn thay người cưỡi. seat: chỗ ngồi cao bao nhiêu, back: lùi thú ra sau người */
export const MOUNTS = {
  stag:  { name: 'Hươu rừng', how: 'chạy nhanh, bắn lá độc', scale: 1, seat: .74, back: .2, hp: 7, speed: 1.35, dash: .26, rush: 18, cd: .8, dmg: 8, kb: 8, snd: 'neigh',
    shot: { name: 'Lá độc', mana: 1, cd: .5, n: 3, spread: .17, speed: 17, shot: 'leaf', dmg: 2.9, r: .2, snd: 'bow', w: { kb: 2, fx: 'poison', col: 0x9dff4a } }, skill: { name: 'Bão lá', mana: 8, cd: 7, dmg: 6 } },
  wolf:  { name: 'Sói tuyết', how: 'phóng vuốt xuyên cả hàng', scale: 1.35, seat: .6, back: .24, tint: [1.9, 2.1, 2.5], hp: 8, speed: 1.25, dash: .24, rush: 17, cd: .65, dmg: 13, kb: 6, snd: 'roar',
    shot: { name: 'Vuốt gió', mana: 1, cd: .48, n: 1, spread: .4, speed: 15, shot: 'moon', dmg: 8.6, r: .7, life: .75, snd: 'swing', w: { kb: 4, pierce: true, fx: 'cold', col: 0xbfe6ff } }, skill: { name: 'Tru', mana: 8, cd: 9, dmg: 7 } },
  bull:  { name: 'Bò tót', how: 'trâu nhất, hất đá tảng nổ', scale: 1, seat: .76, back: .26, tint: [1, .58, .36], hp: 14, speed: 1.1, dash: .44, rush: 16, cd: 1.3, dmg: 18, kb: 14, fx: 'stun', smash: true, snd: 'stomp',
    shot: { name: 'Đá tảng', mana: 2, cd: .8, n: 1, spread: .3, speed: 13, shot: 'boulder', dmg: 14.5, r: .34, snd: 'throw', w: { kb: 9, boom: 1.5, spin: 9, col: 0xd8a060 } }, skill: { name: 'Động đất', mana: 8, cd: 9, dmg: 17 } },
  slime: { name: 'Slime béo', how: 'nhổ nhớt nảy tường', scale: 1.45, seat: .5, back: 0, tint: [.7, 1.1, 2.6], hp: 11, speed: 1.08, dash: .3, rush: 14, cd: .9, dmg: 9, kb: 10, fx: 'cold', snd: 'hop',
    shot: { name: 'Nhổ nhớt', mana: 1, cd: .3, n: 1, spread: .22, speed: 15, shot: 'goo', dmg: 5.7, r: .22, life: 1.7, snd: 'hop', w: { kb: 2, bounce: 3, fx: 'cold', col: 0x59c8ff } }, skill: { name: 'Nổ nhớt', mana: 8, cd: 8, dmg: 6 } },
};
const MK = Object.keys(MOUNTS);
// Bình máu chỉ có trong rương: bình nhỏ +3, bình lớn hồi đầy. Đang cưỡi mà thú bị thương thì thú được hồi, không thì hồi cho người
const thirsty = () => P.mount && P.mount.hp < MOUNTS[P.mount.k].hp ? 'mount' : P.hp < P.maxHp ? 'hero' : savers().some(q => q.hp < q.D.hp) ? 'pal' : null;
function drink(full) {
  const m = thirsty() === 'mount', o = m ? P.mount : P, max = m ? MOUNTS[P.mount.k].hp : P.maxHp, n = Math.min(full ? max : 3, max - o.hp), c = m ? 0xffb45a : 0x7be07b; o.hp += n;
  for (const q of savers()) { const v = Math.min(full ? 99 : 3, q.D.hp - q.hp); if (v > 0) { q.hp += v; num(q.x, q.z, `+${Math.ceil(v)} máu`, '#7be07b'); glow(q.x, .6, q.z, 0x7be07b, 1, 2.2, .4); } }
  if (n > 0) num(P.x, P.z, `+${Math.ceil(n)} máu${m ? ' thú' : ''}`, m ? '#ffc070' : '#7be07b', true); ring(P.x, P.z, c, full ? 2.6 : 1.6, .4); glow(P.x, .9, P.z, c, 1, full ? 4 : 2.6, .4); spark(P.x, .8, P.z, c, full ? 18 : 9, 3.5, .13, 3, .7); sfx('heal'); sfx('get');
}
const potionTip = t => { const w = thirsty(), n = t.full ? 'Bình máu đầy' : 'Bình máu +3'; return w ? `Uống ${n.toLowerCase()} · ${t.full ? 'hồi đầy' : 'hồi 3'} máu cho ${w === 'mount' ? MOUNTS[P.mount.k].name : w === 'pal' ? 'bạn đồng hành' : 'bạn'}` : `Cầm theo ${n.toLowerCase()} · thay ${WEAPONS[P.guns[slotFor(t.full ? 'jar1' : 'jar0')]].name}`; };
function flask(full) {
  const put = (g, geo, m, x = 0, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); o.castShadow = m !== glass; g.add(o); };
  const g = new THREE.Group(), h = g.w = new THREE.Group(), k = full ? 1.35 : 1, red = mat(full ? 0xff3d7a : 0xe0352f, .15, .1, full ? 0xb01048 : 0x90100c), glass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .28, roughness: .1, depthWrite: false }), trim = full ? mat(0xe2ae45, .3, .8) : mat(0x9a8468, .8);
  put(h, ball(.2), red); put(h, ball(.235), glass); put(h, cyl(.075, .09, .17, 10), glass, 0, .26); put(h, cyl(.1, .1, .045, 12), trim, 0, .32); put(h, cyl(.065, .055, .11, 8), mat(0x9a6a3c, .9), 0, .39);
  if (full) { const b = new THREE.Mesh(new THREE.TorusGeometry(.236, .026, 6, 24), trim); b.rotation.x = Math.PI / 2; h.add(b); } h.scale.setScalar(k * 1.25); h.position.y = .62; g.add(h);
  const c = full ? 0xff5a9a : 0xff5a4a, r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9 })); r.scale.setScalar(.5); r.position.y = .03; g.add(r);
  for (const [w, y, a] of [[.3, full ? 2.6 : 1.7, .5], [.05, full ? 2.3 : 1.4, .9]]) { const o = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ map: waveTex, color: c, transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false })); o.scale.set(w, y, w); g.add(o); } return g;
}
// Quái tinh anh: nhìn thân hình là biết điểm mạnh (hình ở eliteLook trong models.js), không có biểu tượng trên đầu
const ELITE = [null,                                 // c: màu
  { c: 0xff4a30 }, // 1 to khỏe: sừng và vai gai
  { c: 0x6fe04a }, // 2 nhanh: cánh gió
  { c: 0x4aa8ff }, // 3 có khiên: hai tấm khiên lớn
  { c: 0xb04aff }, // 4 hắc hóa: gai tím mọc đầy lưng
  { c: 0xe8f2ff }, // 5 phản đạn: mình phủ gương, lúc bật gương thì đạn dội ngược
  { c: 0x3fe0d0 }, // 6 tàng hình: áo choàng trùm đầu
  { c: 0xff5ad8 }, // 7 hút mana: xúc tu
  { c: 0xffa01e }, // 8 nối xích: vòng cổ sắt, bi sắt
  { c: 0xc8e81e }, // 9 bắn chất độc: mụn độc khắp người
  { c: 0xffd84a }, // 10 thánh giáp: cánh trắng, vòng sáng. Mình và đồng bọn đứng gần ít bị đau
  { c: 0x8fe04a }, // 11 cóc: phình to ba giây rồi phun cả trận mưa đạn
];
// Tầng 1 chỉ có loại dễ hiểu. Loại 8 luôn ra một cặp
const eliteKind = () => L.lv < 2 ? pick([1, 2, 3, 4, 9]) : 1 + Math.floor(rnd(0, 11));
const DRAIN = 3.4, HOLY = 3, ESIZE = [0, 1.62, 1.35, 1.45, 1.5, 1.3, 1.32, 1.1, 1.45, 1.3, 1.5, 1.5];   // cỡ người: cao gấp rưỡi quái thường, nhỏ hơn trùm
const ENEMIES = {
  goblin: { weapon: 'axe', hp: 11, speed: 3.6, r: .36, scale: 0.95, melee: true, gold: 2 },
  archer: { weapon: 'sbow', hp: 9, speed: 2.5, r: .36, scale: 0.95, gold: 3 },
  mage:   { weapon: 'staff', hp: 14, speed: 2.0, r: .4, scale: 0.95, gold: 4 },
  brute:  { hp: 34, speed: 2.1, r: .52, scale: 1.12, melee: true, gold: 6 },
  slime:  { hp: 20, speed: 0, r: .42, scale: 1.05, gold: 2 },
  slimelet: { hp: 7, speed: 0, r: .28, scale: .6, gold: 1 },
  bomber: { weapon: 'bomb', hp: 12, speed: 2.6, r: .36, scale: 1, gold: 4 },
  shaman: { weapon: 'totem', hp: 16, speed: 2.2, r: .38, scale: 1, gold: 5 },
  boss:   { boss: 'Hắc Kỵ Vương', weapon: 'great', hp: 620, speed: 2.5, r: .85, scale: 1.85, melee: true, gold: 60, col: 0xff5030, drop: 'dark' },
  skeleton: { weapon: 'blade', hp: 13, speed: 3.4, r: .36, scale: 0.98, melee: true, gold: 2 },
  gobking:  { boss: 'Tư Tế Goblin', weapon: 'scepter', hp: 210, speed: 2.5, r: .7, scale: 1.55, gold: 30, col: 0x9dff4a, drop: 'scepter' },
  skelking: { boss: 'Vua Xương', weapon: 'bonesword', hp: 320, speed: 2.7, r: .8, scale: 1.75, melee: true, gold: 45, col: 0x6fe0ff, drop: 'bonesword' },
  // Rừng nguyền. wild: quái của khu tự nhiên
  wolf:     { wild: 1, hp: 13, speed: 4.6, r: .42, scale: 1.1, gold: 2 },
  shroom:   { wild: 1, hp: 20, speed: 1.7, r: .42, scale: 1.12, gold: 3 },
  thorn:    { wild: 1, hp: 22, speed: 0, r: .44, scale: 0.95, gold: 4 },
  treant:   { wild: 1, boss: 'Vua Nấm Cổ Thụ', hp: 400, speed: 1.6, r: .95, scale: 1.4, gold: 55, col: 0xb8e04a, drop: 'rootbow' },
  // Hang băng
  bat:      { wild: 1, hp: 10, speed: 4.4, r: .36, scale: 1, gold: 2 },
  crystal:  { wild: 1, hp: 20, speed: 1.6, r: .42, scale: 1, gold: 4 },
  yeti:     { wild: 1, hp: 40, speed: 2.2, r: .55, scale: 1.2, gold: 7 },
  queen:    { wild: 1, boss: 'Nữ Hoàng Băng', weapon: 'icescepter', hp: 450, speed: 2.7, r: .7, scale: 1.7, gold: 65, col: 0x8fe4ff, drop: 'icescepter' },
  // Lòng núi lửa
  imp:      { wild: 1, hp: 14, speed: 3.4, r: .36, scale: 1.08, gold: 3 },
  lavaslime: { wild: 1, hp: 22, speed: 0, r: .45, scale: 1.15, gold: 4 },
  salam:    { wild: 1, hp: 25, speed: 2.8, r: .5, scale: 1.25, gold: 6 },
  dragon:   { wild: 1, boss: 'Rồng Dung Nham', hp: 540, speed: 2.4, r: 1.05, scale: 1.5, gold: 80, col: 0xff7a20, drop: 'fang' },
  // Phế tích golem
  golem:      { wild: 1, hp: 44, speed: 1.9, r: .56, scale: 1.2, gold: 7 },
  golemhorse: { wild: 1, hp: 30, speed: 3.2, r: .52, scale: 1, gold: 6 },
  golembeast: { wild: 1, hp: 27, speed: 2.8, r: .52, scale: .95, gold: 6 },
  mistdragon: { wild: 1, boss: 'Rồng Sương', hp: 600, speed: 2.6, r: 1.05, scale: 1.6, gold: 100, col: 0xa8e8ff, drop: 'mistscythe' },
  // Màn ma. ghost: lúc ẩn (e.on) thì đòn đánh bay xuyên qua, phải đợi hiện hình
  ghost:      { wild: 1, ghost: 1, hp: 13, speed: 3.4, r: .4, scale: 1.05, gold: 4 },
  lampghost:  { wild: 1, ghost: 1, hp: 15, speed: 2.6, r: .42, scale: 1.12, gold: 5 },
  pumpkin:    { wild: 1, weapon: 'blade', hp: 15, speed: 3.4, r: .38, scale: 1, melee: true, gold: 3 },
  // Quái lạ: luôn chỉ có 1 máu
  oldshroom:  { hp: 1, frail: 1, speed: .9, r: .44, scale: 1.05, gold: 5 },
};
const BOSS = ['gobking', 'skelking', 'treant', 'queen', 'dragon', 'boss', 'mistdragon'];         // trùm của từng tầng
// Càng xuống sâu càng khó. Mỗi cột là một tầng: máu quái, máu trùm, nhịp ra đòn. up: số tầng đã qua
const HARD = { hp: [1, 1.25, 1.55, 1.9, 2.35, 2.85, 3.3], boss: [1, 1.05, 1.15, 1.25, 1.32, 1.4, 1.5], pace: [1, 1.06, 1.13, 1.2, 1.28, 1.36, 1.44] }, hard = k => HARD[k][clamp(L.lv, 1, 7) - 1], deep = () => Math.max(0, L.lv - 1);   // L.lv: độ khó. Khu ẩn khó bằng tầng vừa rời đi
const bite = e => e.el && L.lv > 2 || e.d?.boss && L.lv > 3 ? 1 : 0;   // tinh anh từ tầng 3 và trùm từ tầng 4 đánh đau thêm 1
const BUFFS = [
  ['Trái tim sắt', 'Máu tối đa +2, không hồi máu', p => p.maxHp += 2],
  ['Giáp dày', 'Giáp tối đa +2', p => p.maxAr += 2],
  ['Suối phép', 'Mana tối đa +60', p => p.maxMp += 60],
  ['Tay thiện xạ', 'Vũ khí bắn thêm 1 đạn', p => p.extra++],
  ['Lưỡi gươm dài', 'Tầm cận chiến +25%, sát thương cận chiến +2', p => { p.reach *= 1.25; p.meleeUp += 2; }],
  ['Chân gió', 'Tốc độ +12%, lướt hồi nhanh hơn', p => { p.speed *= 1.12; p.dashCd *= .7; }],
  ['Mắt đại bàng', 'Tỉ lệ chí mạng +15%', p => p.crit += .15],
  ['Hút hồn', 'Hạ quái hồi 2 mana', p => p.leech += 2],
  ['Tinh thông', 'Chiêu hồi nhanh hơn 25%', p => p.skillCd *= .75],
  ['Giày sắt', 'Không bị bẫy, chông, khí độc và dung nham làm đau, không trượt băng', p => p.steel = 1],
  ['Nguyên tố', 'Cháy, độc, băng, điện mạnh gấp rưỡi', p => p.elem *= 1.5],
];

/* ========== CẢNH ========== */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.5;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0d0b10);
const camera = new THREE.PerspectiveCamera(38, 1, 1, 80);
const sky = new THREE.HemisphereLight(0xcfd8ff, 0x6b5442, 1.2); scene.add(sky);
function mood(t) { scene.background.set(t.back); sun.color.set(t.sun); sun.intensity = t.light; sky.color.set(t.sky); sky.groundColor.set(t.earth); for (const l of lamps) l.color.set(t.lamp); }
const sun = new THREE.DirectionalLight(0xffe2b0, 2.8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 15, bottom: -15, near: 1, far: 50 }); scene.add(sun, sun.target);
const lamps = Array.from({ length: phone ? 3 : 4 }, () => { const l = new THREE.PointLight(0xff8c3a, 0, 7.5, 1.6); scene.add(l); return l; });
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ========== HIỆU ỨNG ========== */
const PN = 700, parts = [], pm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), PN), dm = new THREE.Object3D(), cc = new THREE.Color();
pm.frustumCulled = false; pm.setColorAt(0, cc); scene.add(pm);
function spark(x, y, z, color, n, sp = 4, size = .1, up = 3, life = .5) {
  for (let i = 0; i < n && parts.length < PN; i++) { const a = rnd(0, TAU), s = rnd(.3, 1) * sp; parts.push({ x, y, z, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: rnd(.2, 1) * up, t: 0, life: life * rnd(.6, 1.2), size: size * rnd(.6, 1.3), c: color, rot: rnd(0, 3) }); }
}
const glow = (x, y, z, color, from, to, life, a = 1) => fx.glow(x, y, z, color, from, to, life, a);
const decals = [];                                  // vòng sóng, vệt chém, vòng gọi quái
function flat(geometry, color, x, z, life, fn, y = .06, add = true) { const o = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); o.position.set(x, y, z); scene.add(o); decals.push({ o, t: 0, life, fn }); return o; }
const ringGeo = new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2);
const ring = (x, z, color, size, life) => flat(ringGeo, color, x, z, life, (o, k) => { o.scale.setScalar(.3 + size * (1 - (1 - k) ** 2)); o.material.opacity = .95 * (1 - k); }, .06, false);
function slash(u, range, arc, side, color, roll = 0) {   // roll: nghiêng vệt chém, hai tay nghiêng ngược nhau thành chữ X
  for (const [c, a, r, inner, y] of [[color, .95, 1, .4, .75], [0xffffff, .55, .98, .84, .78]]) { const o = flat(arcGeo(arc, side, inner), c, u.x, u.z, .19, (m, k) => { m.material.opacity = a * (1 - k * k); m.position.set(u.x, y + Math.abs(roll) * .5, u.z); m.rotation.y = u.aim - Math.PI / 2 + (k - .75) * .9 * side; }, y, c === 0xffffff); o.material.vertexColors = true; o.rotation.order = 'YXZ'; o.rotation.x = roll; o.scale.setScalar(range * r); }
  for (const k of [.2, .5, .8]) { const a = u.aim + (k - .5) * arc * side; fx.add({ cell: TAIL, flat: 1, x: u.x + Math.sin(a) * range * .9, y: .76, z: u.z + Math.cos(a) * range * .9, vx: Math.cos(a) * side * 3, vz: -Math.sin(a) * side * 3, c: color, rot: a + side * TAU / 4, s0: .14, s1: .03, long: .7, life: .16, a: .8 }); }
}
let shake = 0, stop = 0, slow = 0; const camK = { x: 0, z: 0 }, cfg = { music: 70, fx: 80, shake: true };
const push = (a, k) => { camK.x += Math.sin(a) * k; camK.z += Math.cos(a) * k; }, near2 = (o, r = 14) => dist(o, P) < r;
function boom(x, z, size, color = 0xff8a30) {
  fx.boom(x, z, size, color); ring(x, z, color, size, .32);
  spark(x, .5, z, color, 16, size * 3.4, .16, 5, .55); spark(x, .4, z, 0x5a4a44, 8, size * 2, .22, 4, .7);
  if (near2({ x, z })) shake = Math.max(shake, .3); sfxAt({ x, z }, 'boom');
}
/* ---------- va chạm nặng: sàn nứt, sóng xung kích, đất đá văng, máy quay giật ---------- */
const waveGeo = new THREE.CylinderGeometry(1, .92, 1, 40, 1, true).translate(0, .5, 0), crackGeo = new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2); let zoom = 0;
const DIRT = { forest: 0x7a6040, ice: 0xc8e8f8, fire: 0x4c3a3a };
function crack(x, z, R, c, life = 5) {
  const a = rnd(0, TAU), one = (col, t, y, add, f) => { const o = flat(crackGeo, col, x, z, t, (m, k) => { m.scale.setScalar(R * Math.min(1, .5 + k * t * 9)); m.material.opacity = f(k); }, y, add); o.rotation.y = a; o.material.map = crackTex; };
  if (life > 0) one(0x1c120e, life, .03, false, k => .5 * Math.min(1, (1 - k) * 3)); one(c, .95, .034, true, k => (1 - k) ** 1.4);
}
function surge(x, z, R, c, tall = 1.2, life = .42) { const o = flat(waveGeo, c, x, z, life, (m, k) => { const s = R * (.25 + .95 * (1 - (1 - k) ** 3)); m.scale.set(s, tall * (1 - k * .75), s); m.material.opacity = .85 * (1 - k); }, .02); o.material.map = waveTex; }
function rubble(x, z, R, n) { const c = DIRT[L.theme.wild] ?? 0x8d847a; spark(x, .15, z, c, n, R * 2.6, .1 + R * .07, 4 + R * 1.4, .9); spark(x, .15, z, 0x5b5148, n >> 1, R * 3.4, .1, 5, .8); }
function quake(x, z, R, c) {
  crack(x, z, R * 1.05, c); surge(x, z, R * 1.15, c, .7 + R * .35); surge(x, z, R * .8, 0xffffff, .35 + R * .16, .26); rubble(x, z, R, Math.round(8 + R * 5));
  const n = phone ? 6 : 12; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.2, .2), v = R * rnd(2.2, 3.2); fx.add({ cell: 1, dim: 1, x: x + Math.sin(a) * R * .3, y: .3, z: z + Math.cos(a) * R * .3, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rnd(.2, .9), drag: 2.6, c: DIRT[L.theme.wild] ?? 0xa89a88, a: .6, s0: R * .35, s1: R * rnd(.7, 1), rot: a, vr: rnd(-1, 1), life: rnd(.5, .9) }); }
  fx.light(x, z, c, 34 + R * 16, .45, 1.6); fx.star(x, .7, z, 0xffffff, R * 2.1, .11); fx.glow(x, .5, z, c, R * 1.2, R * 3, .3, .7);
  if (near2({ x, z }, 13)) { shake = Math.max(shake, Math.min(.62, .24 + R * .11)); zoom = Math.max(zoom, Math.min(1, R * .3)); if (near2({ x, z }, 6)) stop = Math.max(stop, .045); }
}
// Hạt riêng của từng trùm
const SOUL = { gobking: ['glow', 0x9dff4a], skelking: ['glow', 0x6fe0ff], treant: ['smoke', 0xc77ad8], queen: ['ice', 0xbfeeff], dragon: ['flame', 0xff7a20], boss: ['flame', 0xff4020] };
function soul(e, x, y, z, size = .7) { const [k, c] = SOUL[e.kind] ?? ['glow', 0xffffff]; if (k === 'flame') return fx.flame(x, y, z, size); if (k === 'smoke') { fx.smoke(x, z, 1, size * .8, c, .45, y); return; } fx.add({ cell: k === 'ice' ? 2 : 0, x, y, z, c, vy: rnd(.6, 1.8), vx: rnd(-.6, .6), vz: rnd(-.6, .6), s0: size * (k === 'ice' ? .75 : .9), s1: .05, rot: rnd(0, 6), vr: 3, a: .8, life: rnd(.25, .5) }); }
const nums = Array.from({ length: 28 }, () => { const e = document.createElement('div'); e.className = 'num'; e.hidden = true; $('nums').append(e); return { e, t: 1 }; }); let ni = 0;
function num(x, z, text, color = '#fff', big = false) { const n = nums[ni = (ni + 1) % nums.length]; n.e.textContent = text; n.e.style.color = color; n.e.style.fontSize = big ? '27px' : '19px'; n.e.hidden = false; Object.assign(n, { x: x + rnd(-.25, .25), z, t: 0 }); }
const v3 = new THREE.Vector3(), toScreen = (x, y, z) => { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };

/* ========== TRẠNG THÁI ========== */
let state = 'menu', L, P, arena = null, overlay = false, enemies = [], shots = [], pickups = [], corpses = [], spawns = [], things = [], bombs = [], zones = [], marks = [], walls = [], trophy = false, cls = 0, room = null, boss = null, time = 0, flowAt = 0, kills = 0, uid = 1, clock = 0;
const keys = new Set(), mouse = { x: 0, y: 0, down: false };

const SHOT = {
  leaf: () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.OctahedronGeometry(.3), new THREE.MeshBasicMaterial({ color: 0x86e03c })), b = new THREE.Mesh(box(.035, .1, .62, .01), new THREE.MeshBasicMaterial({ color: 0xe2ffb0 })); a.scale.set(.55, .14, 1.15); g.add(a, b); return g; },
  boulder: () => { const g = new THREE.Group(), m = model('pebble'); m.scale.setScalar(3.4); g.add(m); return g; }, goo: () => { const o = new THREE.Mesh(ball(.2), new THREE.MeshBasicMaterial({ color: 0x59c8ff })); o.scale.z = 1.35; return o; },
  arrow: () => { const g = new THREE.Group(), a = new THREE.Mesh(cyl(.025, .025, .6, 6), M.bone), b = new THREE.Mesh(cone(.06, .16, 6), M.steel), c = new THREE.Mesh(box(.14, .02, .16, .01), hotRed); a.rotation.x = b.rotation.x = Math.PI / 2; b.position.z = .36; c.position.z = -.24; g.add(a, b, c); return g; },
  book: () => { const g = new THREE.Group(), m = model('book'); m.rotation.x = -Math.PI / 2; g.add(m); return g; }, pebble: () => model('pebble'), javelin: () => { const g = new THREE.Group(), m = model('javelin'); m.rotation.x = -Math.PI / 2; m.position.z = -.4; g.add(m); return g; },
  poo: () => { const g = new THREE.Group(), m = model('poo'); m.scale.setScalar(1.3); g.add(m); return g; }, bigpoo: () => { const g = new THREE.Group(), m = model('poo'); m.scale.setScalar(2.3); m.position.y = .1; g.add(m); return g; }, banana: () => model('banana'), egg: () => model('egg'), goldegg: () => model('goldegg'), spine: () => model('spine'), slipper: () => { const g = new THREE.Group(), m = model('slipper'); m.rotation.x = -Math.PI / 2; m.position.z = -.32; g.add(m); return g; },
  axe: () => { const g = new THREE.Group(), w = makeWeapon('axe'); w.rotation.x = -Math.PI / 2; g.add(w); return g; },
  fire: () => new THREE.Mesh(ball(.2), new THREE.MeshBasicMaterial({ color: 0xffa640 })),
  ice: () => { const o = new THREE.Mesh(ball(.1), new THREE.MeshBasicMaterial({ color: 0xa8ecff })); o.scale.z = 2.6; return o; },
  orb: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(ball(.22), foeRim), new THREE.Mesh(ball(.13), foeCore), new THREE.Mesh(ball(.275), foeEdge)); g.children[1].position.y = .16; return g; },
  venom: () => tipped(0x9dff4a), star: () => tipped(0x9fd0ff, .13), dart: () => { const g = new THREE.Group(), w = makeWeapon('dagger'); w.rotation.x = -Math.PI / 2; g.add(w); return g; },
  spark: () => { const o = new THREE.Mesh(ball(.13), new THREE.MeshBasicMaterial({ color: 0xffe860 })); o.scale.z = 2.4; return o; },
  hex: () => model('hexskull'), bone: () => { const g = new THREE.Group(), m = new THREE.Mesh(caps(.055, .3), M.bone); m.rotation.x = Math.PI / 2; g.add(m); for (const z of [-.2, .2]) for (const x of [-.055, .055]) { const b = new THREE.Mesh(ball(.07), M.bone); b.position.set(x, 0, z); g.add(b); } return g; },
  foebone: () => { const g = SHOT.bone(), r = new THREE.Mesh(ball(.2), foeRim), c = new THREE.Mesh(ball(.12), foeCore); c.position.y = .14; g.add(r, c); g.scale.setScalar(1.15); return g; },
  moon: () => { const o = new THREE.Mesh(moonGeo, new THREE.MeshBasicMaterial({ color: 0xff4a20, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); return o; },
  thorn: () => { const g = new THREE.Group(), c = new THREE.Mesh(cone(.1, .5, 6), thornMat), r = new THREE.Mesh(ball(.15), foeRim); c.rotation.x = Math.PI / 2; c.position.z = .12; r.position.z = -.12; g.add(c, r); return g; },
  shard: () => { const g = new THREE.Group(), r = new THREE.Mesh(ball(.17), foeRim); for (const s of [1, -1]) { const c = new THREE.Mesh(cone(.12, s > 0 ? .42 : .24, 5), shardMat); c.rotation.x = s * Math.PI / 2; c.position.z = s > 0 ? .2 : -.12; g.add(c); } r.scale.z = .8; g.add(r); return g; },
  ember: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(ball(.2), emberMat), new THREE.Mesh(ball(.11), foeCore), new THREE.Mesh(ball(.25), foeBack)); g.children[1].position.y = .14; return g; },
  shuriken: () => { const g = new THREE.Group(), w = makeWeapon('shuriken'); w.rotation.x = -Math.PI / 2; w.position.z = -.2; g.add(w); return g; }, carrot: () => { const g = new THREE.Group(), w = makeWeapon('carrot'); w.rotation.x = -Math.PI / 2; w.position.z = -.35; w.scale.setScalar(.85); g.add(w); return g; },
  ball: () => { const g = new THREE.Group(), w = makeWeapon('ball'); w.position.y = .2; g.add(w); return g; }, sawblade: () => { const g = new THREE.Group(), w = makeWeapon('sawblade'); w.rotation.x = -Math.PI / 2; w.position.z = -.3; g.add(w); return g; },
  storm: () => { const g = new THREE.Group(), m = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); g.add(new THREE.Mesh(ball(.2), m(0xfffbe0))); for (const [x, z] of [[0, 0], [1.1, .5], [2.1, -.6]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.32, .022, 5, 18), m(0xffd830)); t.rotation.set(x, 0, z); g.add(t); } return g; },
  ward: () => { const g = new THREE.Group(); g.add(new THREE.Mesh(ball(.17), new THREE.MeshBasicMaterial({ color: 0xe6eeff, toneMapped: false }))); return g; }, prism: () => { const o = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshBasicMaterial({ color: 0xe6b8ff })); o.scale.z = 2; return o; }, phoenix: () => { const g = tipped(0xffc040, .16); g.scale.setScalar(1.2); return g; },
  popcorn: () => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xfff4d0 }); for (const [x, y, z, r] of [[0, 0, 0, .1], [.08, .03, .04, .075], [-.07, .02, .05, .08], [.01, .07, -.06, .075]]) { const o = new THREE.Mesh(ball(r), m); o.position.set(x, y, z); g.add(o); } const c = new THREE.Mesh(ball(.05), new THREE.MeshBasicMaterial({ color: 0xffb428 })); c.position.y = .1; g.add(c); return g; },
  pea: () => new THREE.Mesh(ball(.13), new THREE.MeshBasicMaterial({ color: 0x8ae85a })), pip: () => { const o = new THREE.Mesh(ball(.07), new THREE.MeshBasicMaterial({ color: 0x3a1a14 })); o.scale.z = 1.8; return o; }, duck: () => { const g = new THREE.Group(), w = makeWeapon('duck'); w.position.y = .25; w.rotation.y = -Math.PI / 2; g.add(w); return g; },
  ...Object.fromEntries([0xff3a3a, 0xff2a6a, 0x3a8cff, 0x5a5aff, 0x6fe04a, 0xc86bff, 0xff7a1e, 0x7fe8e0, 0xffa8e8].map((c, i) => ['vial' + i, () => { const g = new THREE.Group(), w = prop.vial(c, i === 1 || i === 3); w.rotation.x = Math.PI / 2; w.position.z = -.22; g.add(w); return g; }])),
  vial: () => { const g = new THREE.Group(), w = prop.vial(undefined, false, true); w.rotation.x = Math.PI / 2; w.position.z = -.2; g.add(w); return g; }, bigvial: () => { const g = new THREE.Group(), w = prop.vial(undefined, true, true); w.rotation.x = Math.PI / 2; w.position.z = -.26; g.add(w); return g; },
  bolt: () => { const g = SHOT.arrow(), r = new THREE.Mesh(ball(.13), foeRim); r.position.z = .3; g.add(r); return g; },
};
const moonGeo = new THREE.RingGeometry(.62, 1, 24, 1, -.95, 1.9).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
const tipped = (c, r = .09) => { const g = SHOT.arrow(), m = new THREE.Mesh(ball(r), new THREE.MeshBasicMaterial({ color: c })); m.position.z = .38; g.add(m); return g; };
const WK = Object.keys(WEAPONS), NK = [...WK, 'fist'], EK = Object.keys(ENEMIES), r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
let coop = null, ev = [], seq = 0, runId = '', phase = 'play', pickT = 0, downT = 0, firstCard = null;
const mates = new Map(), touch = { on: false, id: null, x: 0, z: 0 };
const auth = () => !coop || coop.host, awake = () => [P, ...[...mates.values()].filter(m => m.ok && m.sd === L.seed)], waiting = () => !!coop && L.floor === 0, portalOpen = t => t?.way === 1 ? L.open && L.rooms.some(r => r.type === 'boss' && r.done) : L.floor > 0 || phase === 'open', standing = () => awake().filter(p => p.hp > 0);
const sfxAt = (o, n, v = 1, rate = 1) => { const d = dist(o, P); if (d < 17) sfx(n, v / (1 + (d / 8) ** 2), clamp((o.x - P.x) / 11, -1, 1), rate); };
const hotRed = mat(0xd23a34, .8), foeRim = new THREE.MeshBasicMaterial({ color: 0xff3357 }), foeCore = new THREE.MeshBasicMaterial({ color: 0xffffff }), foeEdge = new THREE.MeshBasicMaterial({ color: 0xffc2cf, side: THREE.BackSide }), foeBack = new THREE.MeshBasicMaterial({ color: 0xff2a3a, side: THREE.BackSide }), thornMat = new THREE.MeshBasicMaterial({ color: 0xd8ff7a }), shardMat = new THREE.MeshBasicMaterial({ color: 0xdff6ff }), emberMat = new THREE.MeshBasicMaterial({ color: 0xff8a20 });
// Chữ chửi: mỗi câu vẽ sẵn một lần, mỗi chữ cái một màu
const RUDE = ['ĐỒ NGỐC!', 'CÙI BẮP!', 'GÀ QUÁ!', 'XẤU QUẮC!', 'HÔI RÌNH!', 'NÍN ĐI!', 'DỞ ẸC!', 'ĐỒ ĂN HẠI!', '@#$%&!', 'LÊU LÊU!'], HUE = ['#ff4b4b', '#ff9d2e', '#ffe34a', '#6be05a', '#4ac4ff', '#b57bff', '#ff6be0'], rude = [];
function wordMesh() {
  const i = Math.floor(rnd(0, RUDE.length)); if (!rude[i]) { const c = document.createElement('canvas'), g = c.getContext('2d'), F = '900 84px "Be Vietnam Pro", "Segoe UI", sans-serif'; g.font = F; const w = c.width = Math.ceil(g.measureText(RUDE[i]).width) + 50; c.height = 150; g.font = F; g.textBaseline = 'middle'; g.lineJoin = 'round'; let x = 24; [...RUDE[i]].forEach((ch, k) => { const y = 82 + (k % 2 ? 7 : -7); g.lineWidth = 20; g.strokeStyle = '#1a0f1c'; g.strokeText(ch, x, y); x += g.measureText(ch).width; }); x = 24; [...RUDE[i]].forEach((ch, k) => { g.fillStyle = HUE[(k + i) % 7]; g.fillText(ch, x, 82 + (k % 2 ? 7 : -7)); x += g.measureText(ch).width; }); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; rude[i] = { g: new THREE.PlaneGeometry(w / 150 * .62, .62), t }; }
  const o = new THREE.Mesh(rude[i].g, new THREE.MeshBasicMaterial({ map: rude[i].t, transparent: true, depthWrite: false, toneMapped: false })); o.renderOrder = 4; return o;
}
// Dải cầu vồng: sáu màu, nhớ đường đã bay nên gập góc đúng chỗ dội tường
const BOW7 = [0xff3b3b, 0xff9a2a, 0xffe04a, 0x4fd05a, 0x3fa8ff, 0x9a5cff], RN = 22, bows = [];
function bowMesh() {
  const old = bows.pop(); if (old) { old.path.length = 0; old.geometry.setDrawRange(0, 0); return old; } const g = new THREE.BufferGeometry(), col = new Float32Array(RN * 36), ix = [], c = new THREE.Color();
  for (let i = 0; i < RN; i++) for (let b = 0; b < 6; b++) { c.set(BOW7[b]); for (const s of [0, 1]) c.toArray(col, (i * 12 + b * 2 + s) * 3); if (i < RN - 1) { const p = i * 12 + b * 2; ix.push(p, p + 1, p + 12, p + 1, p + 13, p + 12); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 36), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(ix); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); o.frustumCulled = false; o.renderOrder = 3; o.path = []; return o;
}
function bowStep(s) {
  const o = s.o, l = o.path, q = l[0]; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); if (!q || Math.hypot(q.x - s.x, q.z - s.z) > .2) { l.unshift({ x: s.x, z: s.z, a: Math.atan2(s.vx, s.vz) }); if (l.length > RN - 1) l.pop(); }
  const P3 = o.geometry.attributes.position, all = [{ x: s.x, z: s.z, a: Math.atan2(s.vx, s.vz) }, ...l]; all.forEach((p, i) => { const k = i / RN, w = .4 * (1 - k * .55), rx = Math.cos(p.a), rz = -Math.sin(p.a), y = .72 + Math.sin(i * .5 - s.t * 16) * .06; for (let b = 0; b < 6; b++) for (const e of [0, 1]) { const d = ((b + e) / 3 - 1) * w; P3.setXYZ(i * 12 + b * 2 + e, p.x + rx * d, y, p.z + rz * d); } });
  P3.needsUpdate = true; o.geometry.setDrawRange(0, Math.max(0, all.length - 1) * 36); o.material.opacity = Math.min(.95, (s.life - s.t) * 5); if (Math.random() < .5) fx.star(s.x + rnd(-.3, .3), rnd(.6, 1.1), s.z + rnd(-.3, .3), pick(BOW7), rnd(.4, .8), .2);
}
function shoot(o) { const solid = SOLID.includes(o.shot); o.o = solid ? o.shot === 'word' ? wordMesh() : o.shot === 'rainbow' ? bowMesh() : SHOT.moon() : fx.proxy(); o.vx = Math.sin(o.a) * o.speed; o.vz = Math.cos(o.a) * o.speed; o.t = 0; o.hit ??= new Set(); o.life ??= 2.4; o.bn ??= o.w?.bounce ?? 0; o.hop ??= o.w?.hop ?? 0; o.gen ??= o.w?.split ?? 0; if (o.shot === 'moon' && o.w?.col) o.o.material.color.set(o.c = o.w.col); o.o.rotation.set(0, o.a, 0); o.o.position.set(o.x, .75, o.z); if (solid) scene.add(o.o); shots.push(o); }
const fx = makeFx(scene, SHOT);
// Màu mảnh vỡ của từng loại quái
const BODY = { goblin: 0x7fb044, bomber: 0xa8c030, shaman: 0x5f8a34, gobking: 0x6f9c3c, archer: 0xe8dfc6, skeleton: 0xe8dfc6, skelking: 0xe8dfc6, mage: 0x7a4ac0, brute: 0x9a5a4a, slime: 0x6fd05a, slimelet: 0x6fd05a, boss: 0x8d2020, wolf: 0x6a7282, shroom: 0xd23a40, thorn: 0x5a9a4a, treant: 0xc22a30, bat: 0x6f78b8, crystal: 0xa9dcf2, yeti: 0xb4c6de, queen: 0xc4ecfa, imp: 0xb01c28, lavaslime: 0xff7a20, salam: 0xd9702a, dragon: 0xc23a24, golem: 0x98a4a6, oldshroom: 0xd8b48c, ghost: 0xe8eeff, lampghost: 0x8a74e0, pumpkin: 0xf08a1e, golemhorse: 0xa39c90, golembeast: 0x7f8a92, mistdragon: 0xbfe6f4 }, OOZE = ['thorn', 'goblin', 'bomber', 'shaman', 'slime', 'slimelet', 'gobking'];

/* ========== CHẾ ĐỘ CHƠI ==========
   mode 0 phiêu lưu, 1 đấu trùm liên tiếp, 2 thử thách mỗi ngày. Chủ phòng chọn, cả đội theo.
   back: tầng vừa rời để vào khu ẩn. dest: cổng vừa bước vào dẫn đi đâu: 0 tầng kế, 1 khu ẩn, 2 về sảnh nhận chiến thắng */
const MODES = ['Phiêu lưu', 'Đấu trùm liên tiếp', 'Thử thách mỗi ngày'];
let mode = 0, fled = 0, dest = 0, victor = false, beat = 0;
const today = () => Math.floor((Date.now() + 7 * 36e5) / 864e5);   // ngày theo giờ Việt Nam, để mọi máy đổi bản đồ cùng lúc
const dayMap = n => { let h = today() * 1000 + fled * 20 + n; h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return (h ^ h >>> 15) & 0x7fffffff; };
const nextOf = n => { const at = n > HARDEST ? fled : n; return n === HAUNT ? 6 : at === 5 && mode !== 1 ? HAUNT : at + 1; };   // sau núi lửa là màn ma rồi mới tới Hắc Kỵ Vương
const hideOf = () => HIDE[Math.abs(L.seed) % HIDE.length], mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const place = n => mode === 1 && n ? `Trùm ${n} / ${HARDEST}` : n === HAUNT ? 'Màn ma' : n > HARDEST ? 'Khu ẩn' : n === HARDEST ? 'Tầng khó' : `Tầng ${n}`;
function newGame(first = 1, sd) {
  if (P) { saddle(P, null); unpet(P); dropCrew(P); }
  P = { hero: true, id: 0, x: 0, z: 0, vx: 0, vz: 0, r: .34, aim: 0, hp: 7, maxHp: 7, ar: 5, maxAr: 5, mp: 160, maxMp: 160, gold: 0, speed: 5.6, guns: ['sword', 'bow'], cur: 0, cd: 0, dash: 0, dashCd: 1.1, dashWait: 0, rage: 0, rageWait: 0, safe: 0, chill: 0, hot: 0, calm: 0, extra: 0, reach: 1, meleeUp: 0, crit: .06, leech: 0, side: 1, cls, sk: save.alt[cls], skillCd: skillOf(cls, save.alt[cls]).cd, elem: 1, charge: 0, combo: 0, aimD: 4, steel: 0, fill: -1, fuse: null, mount: null, mcd: 0, mwait: 0, guard: 0, soaked: 0, clank: 0, burstWait: 0, haste: 0, mire: 0, bubble: 0, crew: [], ...structuredClone(CLASS[cls].p) };
  dress(); kills = beat = 0; clock = 0; victor = false; if (first !== null) loadFloor(first, sd); if (!first) gear(); if (first === null && L && !L.floor) setCrew();
}
let hero = null;
// Màu của bốn hiệp sĩ trong đội
const TEAM = [{ ring: 0x7fc4ff }, { cloth: 0x2f7d46, cape: 0xd9a227, ring: 0x7be07b }, { cloth: 0x7a3fa8, cape: 0x3b2a78, ring: 0xc98bff }, { cloth: 0xb5622a, cape: 0x1f6f78, ring: 0xffb05a }];
function knight(c, k, s = 0) { const m = makeUnit(CLASS[k].kind + (s ? '#' + s : ''), null, 1, k || s ? undefined : TEAM[c].cloth && TEAM[c]), o = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: TEAM[c].ring, transparent: true, opacity: .75, depthWrite: false })); o.scale.setScalar(.52); o.position.y = .03; m.root.add(o); m.foot = o; scene.add(m.root); return m; }
function dress() { if (hero) scene.remove(hero.root); hero = P.model = knight(coop ? coop.c : 0, P.cls, save.skin[P.cls]); hold(); }
// Cầm vũ khí. Món đeo miệng thì gắn vào mặt chứ không cầm tay
function wear(m, id, second) { const o = makeWeapon(id), k = second ? 'lip2' : 'lip'; m[k]?.removeFromParent(); m[k] = null; if (id === 'book') { const g = new THREE.Group(), k = second ? -1 : 1; o.rotation.set(Math.PI / 2, 0, k * Math.PI / 2); o.position.y = -.16; g.add(o); g.rotation.z = .35 * k; return g; } if (id === 'slipper') o.rotation.y = second ? Math.PI / 2 : -Math.PI / 2; else if (second && (id === 'horse' || id === 'chicken')) o.rotation.y = Math.PI; if (!WEAPONS[id].mouth) return o; const h = new THREE.Group(); h.add(o); if (second) { o.scale.setScalar(.8); o.rotation.z = .3; } m[k] = h; onHead(m, h, second ? .3 : 0, second ? 1.36 : 1.1, second ? .5 : .56); return null; }
function equip(m, id) { m.hand.clear(); const o = wear(m, id); if (o) m.hand.add(o); m.gun = id; }
function hold() { P.charge = P.combo = 0; P.follow = P.fuse = null; grip(); }
// Đủ mana thì cầm vũ khí, hết mana thì cất đi và đánh tay không
function grip() {
  const g = P.guns[P.cur], id = P.mp < WEAPONS[g].mana ? 'fist' : g; if (P.model.gun === id) return id; const was = P.model.gun; equip(P.model, id); P.melee = !!WEAPONS[id].melee; P.charge = 0; P.follow = null;
  if (id === 'fist' && state === 'play' && !P.mount) { sfx('empty'); num(P.x, P.z, 'Hết mana, đánh tay không', '#8fb8ff'); } if ((id === 'fist' || was === 'fist') && L) hudSlow(); return id;
}
function clearAll() { later = []; if (P) P.salvo = P.lunge = P.hunt = null; for (const f of forging) scene.remove(f.g); forging = []; for (const e of enemies) scene.remove(e.model.root); for (const c of corpses) scene.remove(c.model.root); for (const s of shots) { scene.remove(s.o); if (s.shot === 'rainbow') bows.push(s.o); } for (const p of pickups) scene.remove(p.o); for (const t of things) scene.remove(t.o); for (const d of decals) scene.remove(d.o); for (const b of bombs) scene.remove(b.o); for (const z of zones) scene.remove(z.o); for (const w of walls) if (w.o) scene.remove(w.o); walls = []; marks = []; bombs = []; zones = []; for (const c of chains) scene.remove(c.o); chains = []; kegs = []; enemies = []; corpses = []; shots = []; pickups = []; spawns = []; things = []; decals.length = 0; parts.length = 0; fx.clear(); slow = 0; boss = arena = null; $('boss').hidden = true; }
function loadFloor(n, sd = n && mode === 2 ? dayMap(n) : Math.random() * 2 ** 31 | 0) {
  const from = L?.floor; closeShop(); flush(); endPour(); P.charge = 0; clearAll(); L?.destroy(); L = buildLevel(n, scene, sd, n === HAUNT ? 'haunt' : n > HARDEST ? 'hide' : n && mode === 1 ? 'duel' : ''); L.lv = n > HARDEST ? fled || 3 : n; mood(L.theme); P.chill = P.hot = 0; if (n && (phase === 'wait' || phase === 'open')) phase = 'play'; if (coop && n) coop.ready = false; if (from === 0 && n === 1) { P.ar = P.maxAr; P.calm = 0; P.mp = P.maxMp; P.gold = kills = beat = clock = 0; } if (P.hp <= 0) P.hp = Math.ceil(P.maxHp / 2); P.rev = 0; const s = L.rooms[0]; P.x = s.cx + (coop ? (coop.c - 1.5) * .9 : 0); P.z = s.cz + 1; P.vx = P.vz = 0; P.mp = Math.min(P.maxMp, P.mp + 60); room = s; s.seen = true; cam.x = P.x; cam.z = P.z; for (const q of savers()) { q.x = P.x + (q.i ? .8 : -.8); q.z = P.z + .7; q.vx = q.vz = q.far = 0; }
  luck = [];
  for (const r of L.rooms) {
    if (r.type === 'treasure') luck.push(L.rooms.indexOf(r)), thing('chest', r.cx, r.cz, { ri: L.rooms.indexOf(r), rich: true, text: 'Mở rương báu' });
    if (r.type === 'secret') { const c = thing('chest', r.cx - 2, r.cz + 2, { ri: L.rooms.indexOf(r), weapon: true, text: 'Mở rương bí mật' }), t = addPortal(r.cx, r.cz - 1, 1); for (const q of [c, t]) { q.hid = true; q.o.visible = false; } }
  }
  if (mode === 1 && n) { P.mp = P.maxMp; if (n > 1) thing('potion', s.cx + 2, s.cz, { full: false }); }   // đấu trùm: không có quái thường để kiếm mana và máu
  if (!n) { addPortal(s.cx, s.cz - 3); buildHall(); } else if (from === 0 && state !== 'menu') useUp();
  if (n && from !== undefined && state !== 'menu') { $('warp').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 750, easing: 'ease-out' }); sfx('warp'); fx.light(P.x, P.z, 0x8f8bff, 40, .8); ring(P.x, P.z, 0x8fdcff, 2.4, .7); glow(P.x, .8, P.z, 0x9a7bff, 1, 5, .7); }
  say(n ? `${place(n)} · ${L.theme.name}` : L.theme.name); hudSlow(); if (n === HAUNT) { const l = L; setTimeout(() => { if (L === l) say('Ma đang ẩn thì đánh không trúng, đợi nó hiện hình'); }, 3200); }
}
// Tường nứt vỡ: phòng bí mật lộ ra
function unveil(quiet) {
  if (L.open) return; L.reveal(); for (const p of [...L.props.values()]) if (p.kind === 'crack') removeProp(p, true); for (const t of things) if (t.hid) { t.hid = false; t.o.visible = true; } hudSlow(); if (quiet) return;
  const { x, z } = L.mouth; sfxAt(L.mouth, 'slam'); sfx('clear'); boomDust(x, z); say('Tìm thấy phòng bí mật'); if (dist(P, L.mouth) < 12) shake = Math.max(shake, .35);
}
function boomDust(x, z) { fx.dust(x, z, 12, 1.3); fx.smoke(x, z, 7, 1.4, 0x8a8078, .5); spark(x, .8, z, 0x9a9088, 34, 6, .22, 5, .9); fx.light(x, z, 0xb98bff, 40, .9, 2); ring(x, z, 0xb98bff, 2.8, .5); }
let hinted = null;
const phased = e => !!(e.d?.ghost && e.on);           // ma đang ẩn: mọi đòn đều xuyên qua
function stepSecret(dt) {
  if (!L.secret || L.open || arena || state !== 'play') return; const d = dist(P, L.mouth); if (d < 11 && Math.random() < dt * 2.5) spark(L.mouth.x + rnd(-1.2, 1.2) * !!L.secret.dz, 1.5, L.mouth.z + rnd(-1.2, 1.2) * !!L.secret.dx, 0xb8aea0, 1, .5, .09, .6, .8);
  if (d < 3.2 && hinted !== L) { hinted = L; say('Bức tường này bị nứt, thử đánh vỡ xem'); }
}
function thing(kind, x, z, o) { const t = { kind, x, z, ...o, o: kind === 'weapon' ? weaponStand(o.id) : kind === 'mount' ? o.m.root : kind === 'potion' ? flask(o.full) : prop[kind](o.rich) }; t.o.position.set(x, 0, z); scene.add(t.o); things.push(t); return t; }
function weaponStand(id) { const g = new THREE.Group(), w = makeWeapon(id); w.rotation.z = 2.4; w.position.y = .45; const h = g.w = new THREE.Group(); h.add(w); h.position.y = .35; g.add(h); const r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: RAR[WEAPONS[id].rar][1], transparent: true, opacity: .9 })); r.scale.setScalar(.6); r.position.y = .03; g.add(r); { const k = WEAPONS[id].rar; for (const [w, h, a, add] of [[.34, 2.2 + k * .55, .5 + k * .05], [.2, 2 + k * .5, .6 + k * .05], [.05, 1.8 + k * .45, .5, 1]]) { const o = new THREE.Mesh(waveGeo, new THREE.MeshBasicMaterial({ map: waveTex, color: RAR[k][1], transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false })); if (!add) o.material.color.multiplyScalar(k ? .8 : 1); o.scale.set(w, h, w); g.add(o); } } return g; }
let sayT = 0; function say(t) { $('msg').textContent = t; $('msg').style.opacity = 1; sayT = 2; }

/* ========== PHÒNG VÀ ĐỢT QUÁI ========== */
function lockFx(r, at) {                            // cổng sập: ai còn ở ngoài thì được kéo vào
  r.locked = r.seen = true; arena = r; if (L.roomAt(P.x, P.z, .3) !== r) { P.x = at.x + rnd(-.6, .6); P.z = at.z + rnd(-.6, .6); L.push(P); glow(P.x, .8, P.z, 0x7fc4ff, 1, 3, .35); } sfx('gate'); shake = Math.max(shake, .15); for (const g of r.gates) g.o.visible = true; hudSlow();
  if (r.type === 'boss') say(ENEMIES[BOSS[L.floor - 1]].boss); for (const g of r.gates) fx.dust(g.x, g.z, 2, .7);
}
function enterRoom(r, by) {
  r.at = { x: r2(by.x), z: r2(by.z) }; lockFx(r, r.at);
  if (r.type === 'boss') { r.waves = 0; spawns.push({ kind: BOSS[L.floor - 1], x: r.cx, z: r.cz - 3, t: 1.4 }); ring(r.cx, r.cz - 3, 0xff3030, 3, 1.3); }
  else { r.waves = 2 + (r.type !== 'vault' && L.lv > 1 && Math.random() < .25 + L.lv * .125 ? 1 : 0); wave(r); }
}
const POOL = [['goblin', 'goblin', 'archer', 'slime'], ['goblin', 'archer', 'mage', 'brute', 'slime', 'bomber', 'shaman'], ['wolf', 'wolf', 'shroom', 'thorn'], ['bat', 'bat', 'crystal', 'yeti'], ['imp', 'imp', 'lavaslime', 'salam'], ['archer', 'mage', 'brute', 'goblin', 'skeleton', 'bomber', 'shaman'],
  ['golem', 'golem', 'golemhorse', 'golembeast', 'golembeast'], ['shroom', 'thorn', 'slime', 'shaman', 'goblin', 'slime'], ['crystal', 'bat', 'brute', 'bomber', 'goblin', 'lavaslime'], ['skeleton', 'skeleton', 'mage', 'archer', 'bat'],
  ['ghost', 'ghost', 'lampghost', 'pumpkin', 'pumpkin', 'skeleton', 'mage']];   // tầng khó, ba khu ẩn, rồi màn ma
function wave(r) {
  r.waves--; const vault = r.type === 'vault', n = (vault ? 1 : 3) + Math.min(L.lv, LAST) + Math.floor(rnd(0, 2)) + awake().length - 1, pool = POOL[L.floor - 1], lucky = vault || Math.random() < .08 + deep() * .014; let healer = 0;   // tinh anh hiếm: mỗi đợt nhiều nhất một con, trung bình nửa con tới một con mỗi tầng
  for (let i = 0; i < n; i++) { let k = i === 0 && L.floor === 1 && r === L.rooms[3] ? 'brute' : pick(pool); if (k === 'shaman' && healer++) k = 'goblin'; const el = i === 1 && lucky ? eliteKind() : 0; if (i === 2 && L.floor > 1 && Math.random() < .22) k = 'oldshroom'; if (el && ENEMIES[k].ghost) k = 'pumpkin'; summon(k, L.spot(r, awake()), el); if (el === 8) { summon(k === 'shaman' ? 'goblin' : k, L.spot(r, awake()), 8); i++; } }
}
function summon(kind, s, el = 0) { spawns.push({ kind, x: s.x, z: s.z, t: .9, el }); summonFx(s); }
function summonFx(s) { sfxAt(s, 'summon', .8); fx.smoke(s.x, s.z, 2, .7, 0x5a3048, .4, .1); flat(ringGeo, 0xff4030, s.x, s.z, .9, (o, k) => { o.scale.setScalar(.75 - k * .3); o.rotation.y = k * 5; o.material.opacity = .4 + k * .6; }); }
function spawn(s) {
  const d = ENEMIES[s.kind], up = hard(d.boss ? 'boss' : 'hp') * (1 + (awake().length - 1) * (d.boss ? .75 : .4));   // đông người thì quái trâu hơn
  const el = s.el || 0, big = el ? el === 1 ? 1.4 : 1.2 : 1, hp = d.frail ? 1 : d.hp * up * (el === 1 ? 2.2 : el ? 1.4 : 1);
  const e = { id: s.id ?? uid++, kind: s.kind, d, el, x: s.x, z: s.z, vx: 0, vz: 0, kx: 0, kz: 0, r: el ? Math.min(.6, d.r * big) : d.r, hp, maxHp: hp, burn: 0, poison: 0, stun: 0, frozen: 0, dot: .5, aim: ang(s, P), melee: !!d.melee, act: 'idle', at: 0, wait: rnd(.5, 1.4), cold: 0, born: time, orbit: pick([-1, 1]), model: el ? makeUnit('el' + el, d.weapon ?? (d.melee ? 'axe' : 'staff'), ESIZE[el]) : makeUnit(s.kind, d.weapon, d.scale) }; met(s.kind, el);
  if (el) { const c = ELITE[el].c, o = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false })), g = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .45 })); o.scale.setScalar(.72); o.position.y = .04; g.scale.setScalar(2.3); g.position.y = .7; e.model.root.add(o, g);
    const q = e.model.mesh.geometry; if (!q.boundingBox) q.computeBoundingBox(); e.halo = [o, g, ...eliteLook(e.model, el)];
    const disc = (R, a) => { const n = new THREE.Group(); for (const [geo, k] of [[ringGeo, a * 3.4], [discGeo, a]]) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: k, depthWrite: false })); m.scale.setScalar(R / e.model.scale); m.position.y = .035; n.add(m); } e.model.root.add(n); }; if (el === 7) disc(DRAIN, .1); if (el === 10) disc(HOLY, .13);
    if (el === 5) { const n = e.kit = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: .62, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU, p = new THREE.Mesh(box(.62, 1.15, .05, .02), m), f = new THREE.Mesh(box(.7, 1.23, .03, .02), new THREE.MeshBasicMaterial({ color: 0x5a9ae0, toneMapped: false })); p.add(f); f.position.z = -.03; p.position.set(Math.sin(a) * .78, .8, Math.cos(a) * .78); p.rotation.y = a; n.add(p); } n.visible = false; e.model.root.add(n); }
    if (el === 10) { const h = new THREE.Mesh(new THREE.TorusGeometry(.26, .035, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffe89a, toneMapped: false })); h.rotation.x = Math.PI / 2; h.position.y = q.boundingBox.max.y + .08; e.model.root.add(h); }
    if (el === 3) { e.bub = new THREE.Mesh(ball(.95), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending })); e.bub.position.y = .75; e.model.root.add(e.bub); } }
  scene.add(e.model.root); enemies.push(e); glow(s.x, .8, s.z, 0xff5030, 1, 2.4, .3); spark(s.x, .4, s.z, 0x6a3a50, 8, 3); fx.smoke(s.x, s.z, 3, e.r * 2, 0x6a5060, .5);
  if (d.boss) { boss = e; quake(s.x, s.z, 3.6, d.col); $('boss').hidden = false; $('boss').firstChild.textContent = d.boss; sfx('roar'); shake = .5; ring(e.x, e.z, d.col, 5, .7); fx.light(e.x, e.z, d.col, 60, .9, 2); fx.scar(SCORCH, e.x, e.z, 5, 0x0d0907, 14); fx.smoke(e.x, e.z, 10, 2.2, 0x5a4a50, .55); }
  return e;
}
function doneFx(r) {
  r.locked = false; r.done = true; arena = null; if (P.hp <= 0) revive(2); sfx('clear'); sfx('gate'); if (r.type === 'boss') beat++; say(r.type === 'boss' ? ENEMIES[BOSS[L.floor - 1]].boss + ' đã ngã xuống' : r.type === 'vault' ? 'Kho báu là của bạn' : 'Đã dọn sạch phòng'); openPortal(r); hudSlow();
}
// Hạ trùm (trừ trùm cuối) thì cổng dịch chuyển mới hiện ra
// Hạ Hắc Kỵ Vương thì có hai cổng: về sảnh nhận chiến thắng, hoặc xuống tầng khó. Khu ẩn: dọn xong kho báu là có cổng ra
function openPortal(r) {
  if (r.type !== 'boss' && r.type !== 'vault' || things.some(t => t.kind === 'portal' && t.way !== 1)) return; const at = (x, way) => { const z = r.cz - 1; for (const p of [...L.props.values()]) if (Math.abs(p.x - x) < 3 && Math.abs(p.z - z) < 2.5) removeProp(p, true); addPortal(x, z, way); ring(x, z, 0xb060ff, 3, .6); glow(x, .8, z, 0xb060ff, 1, 5, .6); };
  if (mode === 1 && L.floor >= HARDEST) return; if (L.floor === LAST && mode !== 1) { victor = trophy = true; edit(s => s.best.won++); at(r.cx - 4, 2); at(r.cx + 4, 0); } else at(r.cx, L.floor === HARDEST ? 2 : 0);
  if (HIDE.includes(L.floor)) edit(s => s.best.nook++);
}
const wayName = t => !L.floor ? 'hầm ngục' : t.way === 1 ? THEMES[hideOf()].name : t.way === 2 ? 'Về sảnh' : THEMES[nextOf(L.floor)]?.name;
// Cổng: cứ bước vào vòng phép là dịch chuyển. Cả đội vào đủ thì đi ngay, thiếu người thì đếm ngược.
function addPortal(x, z, way = 0) { const t = thing('portal', x, z, { way, on: 0, out: new Set(), n: 0, all: 1, cd: 12, hold: 0 }); for (const s of [-2, 2]) L.walls.add(idx(x + s, z - 1)); return t; }
function stepPortal(dt) { for (const t of things.filter(t => t.kind === 'portal')) if (stepGate(t, dt)) return; }
function stepGate(t, dt) {
  if (t.hid || !portalOpen(t)) return; if (!t.on) { sfxAt(t, 'portal'); fx.light(t.x, t.z, 0x8f7bff, 45, 1.4, 1.8); ring(t.x, t.z, 0x8fdcff, 3.4, .8); glow(t.x, 1.4, t.z - 1, 0x9a7bff, 2, 8, .9); shake = Math.max(shake, .2); if (!L.floor) say('Cổng đã mở, bước vào!'); if (t.way === 1) say('Cổng tới ' + wayName(t) + ' đã mở'); }
  t.on = Math.min(1, t.on + dt * 1.1); const all = standing(); for (const p of all) if (!L.floor || dist(p, t) > 1.25) t.out.add(p.peer ?? 0);   // cổng trùm hiện ngay dưới chân ai thì người đó phải bước ra đã
  t.n = 0; t.all = all.length; t.under = !t.out.has(0); if (t.on < 1 || state !== 'play') return;
  for (const p of all) if (dist(p, t) <= 1.25 && t.out.has(p.peer ?? 0)) { t.n++; if (Math.random() < .5) spark(p.x + rnd(-.4, .4), .1, p.z + rnd(-.4, .4), 0x9fdcff, 1, .3, .1, 6, .7); }
  if (!auth()) return; if (!t.n) { t.hold = 0; t.cd = 12; return; } t.hold = t.n >= t.all ? t.hold + dt : 0; t.cd = Math.max(0, t.cd - dt);
  if (t.hold > .6 || t.cd <= 0) { leave(t.way); return true; }
}
function leave(way) { if (way === 2) return end(true); dest = way; if (L.floor && !way) startPick(); else nextFloor(); }
function clearRoom(r) {
  doneFx(r); if (r.type === 'boss' && mode === 1 && L.floor >= HARDEST) { const l = L; setTimeout(() => { if (state === 'play' && L === l && auth()) end(true); }, 2600); return; }
  if (r.type === 'boss' || r.type === 'vault') return void addChest(L.rooms.indexOf(r), r.cx, r.cz + 2);
  const s = L.solid(r.cx, r.cz) ? L.spot(r, [], 0) : { x: r.cx, z: r.cz }; addChest(L.rooms.indexOf(r), s.x, s.z);
}
function addChest(ri, x, z) { glow(x, .6, z, 0xf3c65a, 1, 3, .5); const b = L.rooms[ri]?.type === 'boss' && ENEMIES[BOSS[L.floor - 1]].drop; if (L.rooms[ri]?.type === 'vault') return thing('chest', x, z, { ri, rich: true, prize: true, text: 'Mở kho báu' }); if (!b) luck.push(ri); return thing('chest', x, z, { ri, rich: !!b, drop: b, text: b ? 'Mở rương của trùm' : 'Mở rương', weapon: Math.random() < .4 }); }
const OWNED = .35;                                  // tỉ lệ rương trùm ra vũ khí độc quyền của nó
// Mỗi người nhận phần đồ riêng của mình, không phải tranh nhau
function openChest(t) { if (t.used) return; t.used = true; t.open = 0; t.o.empty(); sfx('chest'); fx.ray(t.x, t.z - .1, 0xffd870, t.rich ? 2.2 : 1.5, 1.3); fx.light(t.x, t.z + .4, 0xffd060, t.rich ? 40 : 24, .9); for (let i = 0; i < 7; i++) fx.star(t.x + rnd(-.8, .8), rnd(.5, 1.8), t.z + rnd(-.4, .4), 0xffe9a0, rnd(.3, .7), rnd(.2, .7)); glow(t.x, .7, t.z, 0xffd870, 1, 3.4, .5); // Rương trùm luôn có một vũ khí: 35% là món độc quyền của con trùm đó, còn lại ngẫu nhiên. Rương báu 70% vũ khí, còn lại chỉ có một đống tiền. Rương thường 40% vũ khí, 25% bình máu, 35% chỉ có tiền
  const p = Math.random(), gun = t.drop || t.prize || (t.rich ? p < .7 : t.weapon), cash = !gun && (t.rich || p >= .42);
  if (gun) thing('weapon', t.x, t.z + 1.1, { id: t.drop && Math.random() < OWNED && !P.guns.includes(t.drop) ? t.drop : randomWeapon(t.rich) });
  if (t.prize) { drop('coin', t.x, t.z, 30); if (L.floor === HIDE[0]) drop('seed', t.x, t.z, 3); if (L.floor === HIDE[1]) drop('coin', t.x, t.z, 25); if (L.floor === HIDE[2]) thing('potion', t.x + 1.2, t.z + .7, { full: true }); drop('mana', t.x, t.z, 6); return; }   // đầm lầy có hạt giống, hang mỏ nhiều vàng, nghĩa địa có bình máu lớn
  if (cash) { drop('coin', t.x, t.z, t.rich ? 34 : 14); num(t.x, t.z, 'Đầy vàng!', '#ffd860', true); return; }
  drop('coin', t.x, t.z, t.rich ? 12 : 5); drop('mana', t.x, t.z, 6); if (!t.rich ? !gun : Math.random() < .5) thing('potion', t.x + (t.rich ? 1.2 : 0), t.z + (t.rich ? .7 : 1.1), { full: Math.random() < (t.rich ? .4 : .2) });
}
const pickBy = (list, w8) => { let s = rnd(0, list.reduce((a, w) => a + w8(w), 0)); return list.find(w => (s -= w8(w)) <= 0) ?? list[0]; };
// Rương chủ yếu ra nguyên liệu, hay ra món ghép được với thứ đang cầm. Đồ mạnh nhặt sẵn chỉ là may mắn
function randomWeapon(rich) {
  const n = forged().length, lucky = Math.random() < (rich ? .2 + n * .01 : .04 + n * .004), ok = w => common(w) && !P.guns.includes(w);
  if (!lucky && (rich || Math.random() < .6)) { const pairs = []; for (const w of WK) if (WEAPONS[w].rar < 2 && ok(w)) for (const g of P.guns) { const out = mix(w, g); if (out) pairs.push([w, WEAPONS[out].rar]); } if (pairs.length) return pickBy(pairs, p => p[1])[0]; }
  return pickBy(WK.filter(w => ok(w) && (lucky ? (WEAPONS[w].rar === 2 || save.forge.includes(w)) && (rich || WEAPONS[w].rar < 5) : WEAPONS[w].rar < 2)), w => { const k = WEAPONS[w].rar; return [3, 3, 4, 2, 1, .8, .8][k] * (k > 1 ? 1 + deep() * (k > 4 ? 2 : .45) : 1); });
}
// Nhặt vào tay nào: giữ lại món ghép được với đồ mới, không thì thay món được trả lại sau khi dung hợp, không nữa thì thay món đang cầm
function slotFor(id) { const o = P.cur ^ 1; return mix(P.guns[P.cur], id) ? o : mix(P.guns[o], id) ? P.cur : P.fill === o ? o : P.cur; }
let forging = [], luck = [];   // luck: các rương vừa hiện, chờ gieo xem có thú cưỡi đi kèm không
function fuse() {
  if (state !== 'play' || overlay || P.hp <= 0 || P.fuse || P.mount) return; const [a, b] = P.guns, out = mix(a, b); if (!out) return;
  P.fuse = { t: .8, out }; P.safe = Math.max(P.safe, 1); fuseFx(P, a, b, out); emit('y', WK.indexOf(a), WK.indexOf(b), WK.indexOf(out));
}
function forge() {
  const { out } = P.fuse, w = WEAPONS[out]; P.guns = [out, CLASS[P.cls].p.guns.find(g => !WEAPONS[g].rar)]; P.cur = 0; P.fill = 1; hold(); say(`${w.name} · ${RAR[w.rar][0]}`); hudSlow();
}
// Hai món bay vòng quanh đầu, chụm lại rồi lóe sáng thành món mới
function fuseFx(p, a, b, out) {
  const g = new THREE.Group(), it = [a, b].map(id => { const h = new THREE.Group(), o = makeWeapon(id); o.position.y = -.2; h.add(o); g.add(h); return h; }); scene.add(g); forging.push({ p, g, it, out, t: 0 }); sfxAt(p, 'fuse');
}
function forgeStep(dt) {
  forging = forging.filter(f => {
    const { p, g } = f, c = new THREE.Color(RAR[WEAPONS[f.out].rar][1]).getHex(); f.t += dt; if (p.hp <= 0 || p === P && !P.fuse && f.t < .7) { scene.remove(g); return false; }
    const k = Math.min(1, f.t / .8), r = 1.15 * (1 - k ** 3); g.position.set(p.x, 1.75 + k * .35, p.z);
    f.it.forEach((h, i) => { const q = f.t * (5 + k * 16) + i * Math.PI; h.position.set(Math.sin(q) * r, 0, Math.cos(q) * r); h.rotation.y = q; h.rotation.z = f.t * 6; h.scale.setScalar(1 - k * .35); if (Math.random() < dt * 40) spark(p.x + h.position.x, g.position.y, p.z + h.position.z, c, 1, .6, .1, 2, .5); });
    if (k < 1) return true;
    scene.remove(g); glow(p.x, 1.9, p.z, 0xffffff, 1.2, 4, .3); glow(p.x, 1.2, p.z, c, 1, 5.5, .6); fx.star(p.x, 2, p.z, 0xffffff, 4, .22); fx.ray(p.x, p.z, c, 2.6, 1.4); fx.light(p.x, p.z, c, 60, 1.1, 2); ring(p.x, p.z, c, 3.8, .7); ring(p.x, p.z, 0xffffff, 2.2, .4); spark(p.x, 1.6, p.z, c, 26, 6, .15, 5); if (p === P) shake = Math.max(shake, .28); return false;
  });
}
function drop(kind, x, z, n = 1) { for (let i = 0; i < n; i++) { const o = kind === 'coin' ? model('coin').children[0] : kind === 'seed' ? prop.seed() : kind === 'fert' ? prop.loot('bag2') : new THREE.Mesh(ball(.11), M.ice); o.castShadow = true; scene.add(o); const a = rnd(0, TAU), s = rnd(1, 3.5); pickups.push({ kind, x, z, y: .4, r: .15, vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: rnd(2, 4), o, t: 0 }); } }
const onPlot = (t, u, w = 1.4, h = 1.2) => Math.abs(u.x - t.x) < w && Math.abs(u.z - t.z) < h, bedUp = u => things.some(t => t.kind === 'plot' && onPlot(t, u, 1.1, .85)) ? .13 : 0;   // luống đất bước lên được, chân nhấc theo mặt đất
function near() { let b = null, bd = 1.6; for (const t of things) if (!t.used && t.kind !== 'portal' && (t.kind !== 'plot' || onPlot(t, P))) { const d = dist(t, P) + (t.kind === 'mount' || P.mount && t.kind === 'weapon' ? .5 : 0); if (d < bd) { b = t; bd = d; } } return b; }
function interact() {
  const t = P.hp > 0 && !P.pour && near(); if (!t) return;
  if (t.act) return t.act(t); if (t.kind === 'mount') return mountUp(t); if (P.mount && t.kind === 'weapon') { sfx('empty'); return num(P.x, P.z, 'Xuống thú rồi mới nhặt được', '#ffd9a0'); }
  if (t.kind === 'potion' && !thirsty()) { t.kind = 'weapon'; t.id = t.full ? 'jar1' : 'jar0'; }   // máu đang đầy thì cầm bình theo như một vũ khí
  if (t.kind === 'potion') { learned('pick'); drink(t.full); scene.remove(t.o); things.splice(things.indexOf(t), 1); return; }
  if (t.kind === 'chest') { learned('chest'); openChest(t); if (!auth()) emit('o', t.ri, L.floor); }
  else if (t.kind === 'weapon') { learned('pick'); const n = slotFor(t.id), old = P.guns[n]; P.guns[n] = t.id; P.cur = n; if (P.fill === n) P.fill = -1; scene.remove(t.o); things.splice(things.indexOf(t), 1); thing('weapon', P.x, P.z, { id: old }); hold(); sfx('get'); { const w = WEAPONS[P.guns[P.cur]]; say(w.name); if (w.rar > 4) { const c = new THREE.Color(RAR[w.rar][1]).getHex(); fx.light(P.x, P.z, c, 50, 1, 2); ring(P.x, P.z, c, 3.4, .7); fx.ray(P.x, P.z, c, 2.4, 1.2); shake = Math.max(shake, .2); } } hudSlow(); }
}
function startPick() { if (state !== 'play') return; phase = 'pick'; pickT = 0; offer(); }
function nextFloor(sd) { if (firstCard) firstCard(); phase = 'play'; if (coop && !L.floor) coop.epoch++; const n = L.floor, to = dest === 1 ? hideOf() : nextOf(n); if (dest === 1) fled = n; else if (to === HAUNT) fled = 5; else if (!n) fled = 0; dest = 0; loadFloor(to, sd); show(null); state = 'play'; }
function offer() {
  mouse.down = false; overlay = false; state = 'pick'; sfx('clear'); const c = $('cards'); c.replaceChildren();
  for (const [n, d, f] of [...BUFFS].sort(() => Math.random() - .5).slice(0, 3)) { const b = document.createElement('button'), s = document.createElement('small'); b.textContent = n; s.textContent = d; b.append(s); const take = () => { f(P); firstCard = null; P.rd = runId + '.' + L.seed; }; firstCard ??= take; b.onclick = () => { take(); if (!coop) return nextFloor(); c.textContent = 'Đang chờ đồng đội chọn xong'; }; c.append(b); }
  show('sPick');
}

/* ========== SẢNH: tiêu vàng giữa các lượt chơi ========== */
const GACHA = 50, BLESS = 60, FORGE = [0, 0, 0, 120, 220, 380, 600], PLANT = [                                              // n: lớn trong mấy lượt. loot: [tỉ lệ, món, ít nhất, nhiều nhất, chọn trong]. lure: cây này gọi con thú nào tới. Vườn lưu số thứ tự nên cây mới thêm ở cuối
  { name: 'Hướng dương', n: 2, cost: 20, lure: 1, col: '#ffd04a', get: '60 tới 100 vàng, sợi lá', may: 'hoàng ngọc, thuốc, Cây đậu bắn', loot: [[.6, 'mat', 1, 2, 7], [1, 'gold', 60, 100], [1, 'mat', 2, 3, 0], [.3, 'seed'], [.25, 'pot', 1, 1, [4, 7]], [.12, 'farm', 1, 1, ['pea']]] },
  { name: 'Cây tim', n: 3, cost: 60, lure: 0, col: '#ff7a88', get: '+1 tới 2 máu tối đa, gỗ, hồng ngọc', may: 'bình máu', loot: [[1, 'mat', 1, 2, 5], [1, 'hp', 1, 2], [1, 'mat', 2, 3, 1], [.5, 'pot', 1, 1, [0, 0, 1]], [.4, 'gold', 20, 40]] },
  { name: 'Cây sao', n: 4, cost: 80, lure: 3, col: '#c3a8ff', get: 'một phước lành miễn phí, pha lê, lam ngọc', may: 'thép, Kiếm ánh sáng', loot: [[1, 'mat', 1, 2, 6], [.5, 'mat', 1, 1, 4], [1, 'bless', 1, 1], [1, 'mat', 2, 3, 2], [.3, 'farm', 1, 1, ['saber']], [.3, 'fert']] },
  { name: 'Cà rốt', n: 1, cost: 10, lure: 0, col: '#ff9a3c', get: '15 tới 30 vàng, sợi lá', may: 'sắt, thuốc, vũ khí Cà rốt', loot: [[.5, 'mat', 1, 1, 3], [1, 'gold', 15, 30], [1, 'mat', 1, 2, 0], [.35, 'seed'], [.18, 'farm', 1, 1, ['carrot']], [.15, 'pot', 1, 1, [0, 4]]] },
  { name: 'Bí ngô', n: 2, cost: 35, lure: 2, col: '#ffb054', get: '+1 giáp tối đa, nhiều sợi lá, sắt', may: 'phân bón, Vịt cao su', loot: [[1, 'mat', 1, 2, 3], [1, 'ar', 1, 1], [1, 'mat', 3, 4, 0], [.7, 'gold', 30, 60], [.35, 'fert'], [.15, 'farm', 1, 1, ['duck']]] },
  { name: 'Nấm mana', n: 2, cost: 30, lure: 3, col: '#7cc8ff', get: '+20 tới 40 mana tối đa, pha lê', may: 'lam ngọc, bình mana', loot: [[.6, 'mat', 1, 2, 6], [1, 'mp', 20, 40], [1, 'mat', 1, 2, 2], [.5, 'pot', 1, 1, [2, 2, 3]], [.5, 'gold', 15, 30]] },
  { name: 'Cây vũ khí', n: 4, cost: 90, lure: 2, col: '#ff8a5a', get: 'một vũ khí khởi đầu tốt, gỗ, sắt, thép', may: 'thêm một vũ khí độc quyền', loot: [[1, 'mat', 2, 3, 3], [1, 'mat', 1, 2, 4], [1, 'gun'], [1, 'mat', 3, 4, 1], [.4, 'farm', 1, 1, farmed], [.5, 'gold', 30, 50]] },
  { name: 'Cây tiền', n: 5, cost: 120, lure: 2, col: '#ffe27a', get: '220 tới 360 vàng, gỗ, hoàng ngọc', may: 'trứng thú cưỡi, phân bón', loot: [[1, 'mat', 2, 3, 7], [1, 'gold', 220, 360], [1, 'mat', 2, 3, 1], [.5, 'seed'], [.3, 'fert'], [.15, 'ride']] },
  { name: 'Bầu thuốc', n: 2, cost: 40, lure: 3, col: '#7fe8b0', get: '1 tới 2 lọ thuốc bất kỳ', may: 'pha lê', loot: [[1, 'pot', 1, 2, [0, 0, 1, 2, 2, 3, 4, 5, 6, 7, 8]], [.6, 'mat', 1, 1, 2]] },
  { name: 'Dưa hấu', n: 3, cost: 55, lure: 2, col: '#ff7a6a', get: '40 tới 70 vàng, sợi lá', may: 'hồng ngọc, Dưa hấu, Vịt cao su, Súng bắp rang', loot: [[.6, 'mat', 1, 2, 5], [1, 'gold', 40, 70], [1, 'mat', 2, 4, 0], [.5, 'farm', 1, 1, ['melon', 'melon', 'duck', 'corn']]] },
  { name: 'Cây trứng', n: 4, cost: 110, lure: 1, col: '#ffd9a0', get: 'trứng thú cưỡi hoặc thư gọi bạn đồng hành, gỗ', may: 'pha lê', loot: [[1, 'pal'], [1, 'mat', 1, 2, 1], [.4, 'mat', 1, 2, 2]] },
  { name: 'Cây quặng', n: 2, cost: 50, lure: 2, col: '#c4d8ec', get: '2 tới 4 sắt', may: 'thép, hồng ngọc, lam ngọc, hoàng ngọc', loot: [[1, 'mat', 2, 4, 3], [.6, 'mat', 1, 2, 4], [.4, 'mat', 1, 2, 5], [.4, 'mat', 1, 2, 6], [.4, 'mat', 1, 2, 7]] },
], FERT = [
  { name: 'Phân chuồng', cost: 15, col: '#c89a6a', d: 'cây lớn thêm một lượt ngay', stock: 3 },
  { name: 'Phân vàng', cost: 45, col: '#ffd860', d: 'thu hoạch cây đó được gấp đôi', stock: 1 },
  { name: 'Phân ma thuật', cost: 90, col: '#d69bff', d: 'cây chín ngay lập tức', stock: 1 },
], CAN = 6, HELP = 20, MAT = [{ name: 'Sợi lá', col: '#b8e07a' }, { name: 'Gỗ', col: '#e0b078' }, { name: 'Pha lê', col: '#9fe0ff' }, { name: 'Sắt', col: '#d0a890' }, { name: 'Thép', col: '#c4d8ec' }, { name: 'Hồng ngọc', col: '#ff6a78' }, { name: 'Lam ngọc', col: '#7aa8ff' }, { name: 'Hoàng ngọc', col: '#ffd050' }],
  LAND = [null, { cost: 60, mat: [3, 0, 0] }, { cost: 120, mat: [4, 0, 2] }, { cost: 220, mat: [6, 4, 0] }, { cost: 350, mat: [6, 6, 4] }, { cost: 500, mat: [10, 8, 8] }];   // giá mở từng ô đất, theo thứ tự
// Lọ thuốc. use(): uống vào, trả về false nếu lúc này uống phí. t: bao nhiêu giây, k: tên bộ đếm trên người. big: lọ to, chọi đau hơn. mat và cost: công thức ở nồi thuốc. Kho lưu số thứ tự nên thêm ở cuối
const POTION = [
  { name: 'Bình máu nhỏ', d: 'hồi 3 máu', col: 0xff3a3a, cost: 40, mat: [2, 0, 0], full: 'Máu đang đầy', use: () => thirsty() && (drink(false), true) },
  { name: 'Bình máu lớn', d: 'hồi đầy máu', col: 0xff2a6a, big: 1, cost: 90, mat: [3, 0, 1], full: 'Máu đang đầy', use: () => thirsty() && (drink(true), true) },
  { name: 'Bình mana nhỏ', d: 'hồi 70 mana', col: 0x3a8cff, cost: 30, mat: [1, 0, 1], full: 'Mana đang đầy', use: () => sip(70) },
  { name: 'Bình mana lớn', d: 'hồi đầy mana', col: 0x5a5aff, big: 1, cost: 70, mat: [2, 0, 2], full: 'Mana đang đầy', use: () => sip(999) },
  { name: 'Bình chạy nhanh', short: 'Chạy nhanh', d: 'chạy nhanh gấp đôi trong 30 giây', col: 0x6fe04a, cost: 45, mat: [2, 0, 0], k: 'bRun', t: 30 },
  { name: 'Bình hăng máu', short: 'Hăng máu', d: 'chiêu hồi nhanh gấp đôi trong 90 giây', col: 0xc86bff, cost: 60, mat: [2, 0, 1], k: 'bRage', t: 90 },
  { name: 'Bình nước ớt', short: 'Ớt cay', d: 'mọi đòn đánh đau hơn 30% và gây cháy trong 40 giây', col: 0xff7a1e, cost: 60, mat: [3, 0, 1], k: 'bHot', t: 40 },
  { name: 'Bình tí hon', short: 'Tí hon', d: 'người bé lại, đạn khó trúng trong 40 giây', col: 0x7fe8e0, cost: 50, mat: [2, 0, 1], k: 'bTiny', t: 40 },
  { name: 'Bình bong bóng', short: 'Bong bóng', d: 'đỡ trọn 5 đòn kế tiếp', col: 0xffa8e8, cost: 70, mat: [2, 1, 1], use: () => { P.bubble = 5; return true; } },
];
/* Bạn đồng hành: đi cùng đúng một lượt chơi, có máu riêng. Bốn con đầu là thú trợ chiến tự tới vườn, bot: gọi bằng thư.
   shot: bắn từ xa, không có thì đánh sát. Thứ tự được lưu và gửi qua mạng nên thêm ở cuối */
const ALLY = [
  { name: 'Thỏ trắng', how: 'ném cà rốt từ xa', hp: 4, speed: 7.2, dmg: 2.6, cd: 1.1, range: 5.5, shot: 'carrot', w: { kb: 2, spin: 16, col: 0xff9a40 }, snd: 'throw' },
  { name: 'Ong mật', how: 'chích nhanh, làm quái trúng độc', hp: 3, speed: 8.2, dmg: 1.6, cd: .65, fx: 'poison', fly: 1 },
  { name: 'Heo con', how: 'nhiều máu, húc quái choáng', hp: 7, speed: 6.6, dmg: 4, cd: 1.5, fx: 'stun' },
  { name: 'Nấm lùn', how: 'phun bào tử làm quái chậm', hp: 4, speed: 6.4, dmg: 2.4, cd: 1, range: 5, shot: 'goo', w: { kb: 1, fx: 'cold', col: 0xff8a90 }, snd: 'hop' },
  { name: 'Cận vệ', bot: 1, how: 'cầm kiếm đánh sát, trâu nhất', hp: 12, speed: 6.2, dmg: 4.5, cd: .75, rig: 'hero', gun: 'sword', scale: .86 },
  { name: 'Phù thủy tập sự', bot: 1, how: 'bắn sao tự tìm quái', hp: 7, speed: 6, dmg: 3.2, cd: .75, range: 7, rig: 'wizard', gun: 'wand', scale: .86, shot: 'star', w: { kb: 1.5, home: true, col: 0xffd84a }, snd: 'star' },
], CREW = 2;
const have = m => m.every((n, i) => save.mat[i] >= n), list = m => m.map((n, i) => n && `${n} ${MAT[i].name.toLowerCase()}`).filter(Boolean).join(', '), lacks = m => m.map((n, i) => n > save.mat[i] && `${n - save.mat[i]} ${MAT[i].name.toLowerCase()}`).filter(Boolean).join(', '), take = (s, m) => m.forEach((n, i) => { s.mat[i] = Math.max(0, s.mat[i] - n); });
/* Lò rèn: vài bản vẽ mở sẵn, còn lại khóa. Mở bản vẽ tốn nguyên liệu trồng cây, chế tạo thì tốn vàng và thêm một ít nguyên liệu.
   Mỗi món cần một loại đá theo hệ của nó: lửa hồng ngọc, băng lam ngọc, sét và choáng hoàng ngọc, còn lại chia đều */
const OPEN = ['fire', 'flame', 'frost'], opened = w => OPEN.includes(w) || save.plan.includes(w) || save.forge.includes(w), gemOf = w => ({ burn: 5, cold: 6, freeze: 6, shock: 7, stun: 7 })[WEAPONS[w].fx] ?? 5 + WK.indexOf(w) % 3,
  recipe = (w, make) => { const k = WEAPONS[w].rar, m = Array(8).fill(0), [fe, st, gem] = make ? [0, 0, 0, [2, 0, 1], [2, 1, 1], [0, 2, 2], [0, 3, 1]][k] : [0, 0, 0, [4, 0, 2], [6, 2, 3], [8, 4, 5], [0, 8, 4]][k]; m[3] = fe; m[4] = st; if (k > 5) m[5] = m[6] = m[7] = gem; else m[gemOf(w)] = gem; return m; };
// Thú cưng: grab là tầm nhặt đồ. Thứ tự gửi qua mạng nên thêm con mới thì thêm ở cuối
const PETS = {
  slimelet: { name: 'Slime con', how: 'đánh làm quái chậm lại', cost: 150, scale: .62, speed: 6.5, dmg: 3, cd: 1.2, grab: 5, fx: 'cold' },
  bat: { name: 'Dơi con', how: 'bay nhanh, cắn liên tục', cost: 200, scale: .6, speed: 8.5, dmg: 2.4, cd: .75, grab: 6 },
  wolf: { name: 'Sói con', how: 'cắn đau nhất', cost: 260, scale: .62, speed: 7.5, dmg: 6, cd: 1.3, grab: 5 },
  stag: { name: 'Hươu con', how: 'nhặt vàng và mana từ rất xa', cost: 300, scale: .5, speed: 9, dmg: 2.5, cd: 1.3, grab: 11 },
}, PK = Object.keys(PETS);
const lockable = () => WK.filter(w => common(w) && WEAPONS[w].rar > 2).sort((a, b) => WEAPONS[a].rar - WEAPONS[b].rar), forged = () => save.forge.filter(w => WEAPONS[w] && common(w) && WEAPONS[w].rar > 2);
const lift = u => L.lift ? L.lift(u.x, u.z) : 0, poor = n => { sfx('empty'); num(P.x, P.z, `Thiếu ${n - bank()} vàng`, '#ffb0a0'); };
const signs = {};
function sign(text, y, h = .5) {
  const s = signs[text] ??= (() => { const c = document.createElement('canvas'), g = c.getContext('2d'), F = '700 54px "Be Vietnam Pro", "Segoe UI", sans-serif'; g.font = F; const w = c.width = Math.ceil(g.measureText(text).width) + 56; c.height = 92; g.font = F; g.fillStyle = '#1d1420ee'; g.strokeStyle = '#d2a349'; g.lineWidth = 5; g.beginPath(); g.roundRect(4, 4, w - 8, 84, 18); g.fill(); g.stroke(); g.fillStyle = '#f7dc97'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(text, w / 2, 48); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, r: w / 92 }; })();
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: s.t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); o.scale.set(h * s.r, h, 1); o.position.y = y; o.renderOrder = 5; return o;
}
// Một quầy: o là hình, tip() là câu hiện khi lại gần, act là việc xảy ra khi bấm
function stall(kind, x, z, o, tip, act, more) { const t = { kind, x, z, o, tip, act, ...more }; o.position.set(x, lift(t), z); scene.add(o); things.push(t); if (!t.flat) L.walls.add(idx(Math.round(x), Math.round(z))); return t; }
function buildHall() {
  const { cx, cz } = L.rooms[0];
  const g = prop.gacha(); g.add(sign('Máy quay thưởng', 2.75)); stall('gacha', cx - 10, cz - 1, g, () => save.prep.gun ? `Quay lại · ${WEAPONS[save.prep.gun]?.name ?? 'món cũ'} được cất vào rương ở vườn · ${GACHA} vàng` : `Quay lấy vũ khí khởi đầu · ${GACHA} vàng`, spin, { anim(t, dt) {
    if (t.busy > 0) { t.busy -= dt; g.crank.rotation.z -= dt * 14; g.balls.rotation.y += dt * 11; g.balls.position.y = 1.62 + Math.abs(Math.sin(time * 22)) * .07; g.position.x = t.x + Math.sin(time * 60) * .025; if (t.busy <= 0) { g.position.x = t.x; won(t); } } else g.balls.rotation.y += dt * .25; } });
  const w = prop.spring(); w.add(sign('Máy nước', 2.55)); stall('spring', cx - 10, cz + 3, w, () => save.prep.buff >= 0 ? `Đã uống ${BUFFS[save.prep.buff]?.[0]}, dùng cho lượt tới` : `Mua một phước lành · ${save.free ? 'miễn phí' : BLESS + ' vàng'}`, () => save.prep.buff >= 0 ? sfx('empty') : openShop('spring'), { anim(t, dt) { w.water.rotation.y += dt * .6; if (Math.random() < dt * 16) spark(t.x + rnd(-.12, .12), 1.55, t.z + rnd(-.12, .12), 0x9fe4ff, 1, 1.1, .07, 1.6, .6); } });
  const f = prop.forge(); f.add(sign('Lò rèn', 2.6)); stall('forge', cx + 10, cz - 1, f, () => 'Rèn vũ khí mới cho rương', () => openShop('forge'), { anim(t, dt) { if (Math.random() < dt * 24) fx.flame(t.x + rnd(-.22, .22), .85, t.z + .12, .5); if (Math.random() < dt * 4) spark(t.x, .95, t.z + .2, 0xffb040, 2, 1.4, .06, 3, .6); f.hot.color.setRGB(1, .36 + Math.sin(time * 7) * .08, .1); } }); L.walls.add(idx(cx + 11, cz - 1));
  const bd = prop.board(); bd.add(sign('Chế độ chơi', 2.45, .42)); stall('board', cx + 4, cz - 2, bd, () => `Chế độ chơi · đang chọn ${MODES[mode]}`, () => openShop('mode'));
  buildGarden();
  const al = prop.album(); al.add(sign('Album', 1.9)); stall('album', cx - 7, cz + 7, al, () => `Album · đã mở ${LIST.reduce((n, B) => n + B.has().length, 0)}/${LIST.reduce((n, B) => n + B.all.length, 0)}`, () => openAlbum(), { anim(t, dt) { al.page.rotation.z = Math.max(0, Math.sin(time * .9) - .55) * 5.6; if (Math.random() < dt * 5) spark(t.x + rnd(-.3, .3), 1.1, t.z, 0xffe6a0, 1, .4, .07, 2, .9); } });
  const cl = closet(); cl.add(sign('Tủ đồ', 2.5)); stall('closet', cx + 7, cz + 7, cl, () => 'Tủ đồ · chọn chiêu và trang phục', () => openShop('closet'));
  roster();
}
// Các nhân vật khác đứng trên gác, tới bấm là đổi. Người chưa mua thì còn bị nhốt trong lồng
const mine = i => !CLASS[i].gold || save.hero.includes(i);
function roster() {
  const { cx, cz } = L.rooms[0]; for (const t of things.filter(t => t.kind === 'cls')) { scene.remove(t.o); things.splice(things.indexOf(t), 1); }
  CLASS.map((c, i) => i).filter(i => i !== P.cls).forEach((i, n) => { const m = makeUnit(CLASS[i].kind + (save.skin[i] ? '#' + save.skin[i] : ''), null, 1), open = mine(i), x = cx + [-10, -7.6, -5.3, -3, 3, 5.3, 7.6, 10][n], z = cz - 7, u = { model: m, hero: true, x, z, vx: 0, vz: 0, aim: 0, id: 0 }; equip(m, CLASS[i].p.guns[0]); const s = sign(CLASS[i].name, 2.25, .4); m.root.add(s); if (!open) { const c = cage(), g = sign(CLASS[i].gold + ' vàng', .36, .34); g.position.z = .9; m.root.add(c, g); s.position.y = 2.55; } stall('cls', x, z, m.root, () => !open ? `Mở khóa ${CLASS[i].name} · ${CLASS[i].gold} vàng` : `Chơi ${CLASS[i].name} · ${CLASS[i].skill}: ${CLASS[i].text.split('. ')[0]}`, t => !open ? openShop('hero', t) : coop && phase !== 'wait' ? sfx('empty') : (choose(i), sfx('ready')), { u, i, anim(t, dt) { poseUnit(u, dt); m.root.position.y += lift(t); } }); });
}
// Cất món đang chọn cho lượt tới: bình về chỗ thuốc, vũ khí về rương
function stash(s, id) { const k = WEAPONS[id]?.fill; if (k >= 0) s.pot[k]++; else if (s.arms.length < 12) s.arms.push(id); else return false; return true; }
function spin(t) {
  if (t.busy > 0) return; const old = save.prep.gun, can = WK.filter(w => { const k = WEAPONS[w].rar; return common(w) && k > 0 && (k < 3 || save.forge.includes(w)) && w !== old && !P.guns.includes(w); }), id = pickBy(can, w => [0, 5, 3, 1.6, 1, .6, .4][WEAPONS[w].rar]);
  if (!pay(GACHA, s => { if (s.prep.gun) stash(s, s.prep.gun); s.prep.gun = id; })) return poor(GACHA); t.busy = 1.1; sfx('coin'); sfx('fuse');
}
function won(t) { const id = save.prep.gun, w = WEAPONS[id]; if (!w) return; gear(); const c = new THREE.Color(RAR[w.rar][1]).getHex(); sfx('get'); sfx('chest'); fx.ray(t.x, t.z + .6, c, 2, 1.2); fx.star(t.x, 1, t.z + .6, c, 2.6, .25); ring(P.x, P.z, c, 2, .5); spark(t.x, 1, t.z + .5, c, 18, 4, .13, 4); say(`${w.name} · ${RAR[w.rar][0]}`); hudSlow(); }
// Vũ khí quay được thay món cùng loại: cận chiến thay cận chiến, bắn xa thay bắn xa
function gear() {
  const g = save.prep.gun, own = CLASS[P.cls].p.guns; if (!g && P.gift !== undefined && !L?.floor) { P.guns[P.gift] = own[P.gift]; P.gift = undefined; hold(); return; } if (!WEAPONS[g] || P.guns.includes(g)) return; if (P.gift !== undefined) P.guns[P.gift] = own[P.gift];
  let i = P.guns.findIndex(x => x !== 'dark' && !!WEAPONS[x].melee === !!WEAPONS[g].melee); if (i < 0) i = P.guns[0] === 'dark' ? 1 : 0; P.guns[i] = g; P.gift = i; P.cur = i; hold();
}
// Vào hầm: dùng hết những gì đã mua cho lượt này
function useUp() {
  if (P.used) return; P.used = true; setCrew(); const { gun, buff, hp, ar, mp, ride, crew } = save.prep; if (!gun && buff < 0 && !hp && !ar && !mp && !ride && !crew.length) return; gear(); const b = BUFFS[buff]; if (b) b[2](P); P.maxHp += hp; P.hp = P.maxHp; P.maxAr += ar; P.ar = P.maxAr; P.maxMp += mp; P.mp = P.maxMp; if (b || hp || ar || mp) num(P.x, P.z, [b?.[0], hp && `+${hp} máu`, ar && `+${ar} giáp`, mp && `+${mp} mana`].filter(Boolean).join(', '), '#f7dc97', true); edit(s => { s.prep = noPrep(); }); if (ride) mountUp(placeMount(MK[ride - 1], P.x, P.z)); hudSlow();
}
// Xong một lượt thì cây trong vườn lớn thêm. Vào rồi ra ngay thì không tính
let lured = '';                                       // tên con thú vừa ghé vườn, nhắc ở bảng kết thúc
function finishRun() { flush(); if (!L?.floor || P.counted || kills < 8 && beat < 2) return; P.counted = true; lured = ''; edit(s => { for (const p of s.plots) if (p) { if (s.guest.length < 3 && Math.random() < .35) { const k = PLANT[p.k].lure; s.guest.push(k); lured = ALLY[k].name; } if (p.n) { p.n = Math.max(0, p.n - (p.w ? 2 : 1)); p.w = 0; } } s.stock = FERT.map(F => F.stock); }); }
/* Vườn: trồng, tưới, bón phân, thu hoạch */
const waters = p => p.n ? `còn ${p.n} lượt` : 'đã chín', stage = p => !p.n ? 2 : p.n >= PLANT[p.k].n ? 0 : 1, seeds = () => save.sack.reduce((a, n) => a + n, 0);
const plotTip = i => { const p = save.plots[i], D = p && PLANT[p.k], G = LAND[i]; return i >= save.open ? i > save.open ? 'Đất hoang · mở ô bên cạnh trước' : `Khai hoang ô này · ${G.cost} vàng, ${list(G.mat)}` : !p ? seeds() ? `Trồng cây · còn ${seeds()} hạt` : 'Luống trống · mua hạt ở kho hạt giống' : !p.n ? `Thu hoạch ${D.name}${p.g ? ' gấp đôi' : ''}` : !p.w && save.can ? `Tưới ${D.name} · ${waters(p)}, tưới thì lớn nhanh gấp đôi` : `Bón phân cho ${D.name} · ${waters(p)}${p.w ? ', đã tưới' : ', bình hết nước'}`; };
function drawPlot(t, st) {
  const p = save.plots[t.i]; t.o.clear(); t.pl = null; if (t.i >= save.open) { const next = t.i === save.open; t.o.add(prop.waste(next)); if (next) t.o.add(sign('Khai hoang', 1.5, .4)); return; } t.o.add(prop.bed(!!p?.w && p.n > 0)); if (!p) return; const g = t.pl = new THREE.Group(), s = st ?? stage(p); g.position.y = .14; t.o.add(g);
  const spots = p.k === 1 || p.k === 2 || p.k > 5 && p.k !== 9 ? [[0, 0]] : p.k === 4 || p.k === 9 ? [[-.5, .08], [.45, -.12]] : [[-.66, -.32], [0, -.36], [.66, -.32], [-.66, .32], [0, .3], [.66, .32]];
  for (const [x, z] of spots) { const o = prop.crop(p.k, s); o.position.set(x, 0, z); o.rotation.y = p.k === 0 ? rnd(-.2, .2) : rnd(-.5, .5); g.add(o); } if (p.g) { const o = prop.sparkbag(); o.position.set(.95, .02, .7); t.o.add(o); }
}
const wetPlot = t => { for (let i = 0; i < 26; i++) spark(t.x + rnd(-.9, .9), rnd(.7, 1.3), t.z + rnd(-.6, .6), 0x7fd4ff, 1, .4, .07, 0, .6); };
function plotAnim(t, dt) {
  const p = save.plots[t.i], g = t.pl; if (!g || !p) return; g.rotation.z = Math.sin(time * 1.5 + t.i) * .025; t.pop = Math.max(0, (t.pop || 0) - dt * 2.2); g.scale.setScalar(1 + Math.sin(t.pop * Math.PI * 3) * t.pop * .28);
  if (t.magic > 0) { const a = t.magic; t.magic -= dt; for (const [at, s] of [[.95, 1], [.4, 2]]) if (a > at && t.magic <= at) { drawPlot(t, s); t.pop = 1; sfx('get'); ring(t.x, t.z, s > 1 ? 0xffe08a : 0xc98bff, 1.8, .4); if (s > 1) { fx.ray(t.x, t.z, 0xd69bff, 2.4, 1.2); fx.star(t.x, 1, t.z, 0xffffff, 3, .25); } } if (Math.random() < dt * 60) { const q = rnd(0, TAU); spark(t.x + Math.sin(q) * 1.1, .1, t.z + Math.cos(q) * .9, pick([0xff7ad0, 0x9a7bff, 0x7fe4ff, 0xffe08a]), 1, .3, .11, 6, .8); } }
  else if (!p.n && Math.random() < dt * 5) fx.star(t.x + rnd(-.8, .8), rnd(.5, 1.3), t.z + rnd(-.5, .5), 0xfff0a0, .35, .3);
}
function tend(t, i) {
  const p = save.plots[i]; if (t.magic > 0) return; if (i >= save.open) return i === save.open ? openShop('land', t) : (sfx('empty'), num(P.x, P.z, 'Mở ô bên cạnh trước', '#d8e8a0'));
  plotBox(t).chips.find(c => c.main && !c.off)?.go() ?? (!p && !seeds() && (sfx('empty'), num(P.x, P.z, 'Chưa có hạt giống', '#d8e8a0')));
}
function sow(t, k) { let ok = false; edit(s => { if (s.sack[k] && !s.plots[t.i]) { ok = true; s.sack[k]--; s.plots[t.i] = { k, n: PLANT[k].n, w: 0, g: 0 }; } }); if (!ok) return; sfx('get'); fx.dust(t.x, t.z, 6, .7); drawPlot(t); t.pop = 1; num(t.x, t.z, 'Đã gieo ' + PLANT[k].name, '#b8f07a', true); hudSlow(); }
function water(t) { let ok = false; edit(s => { const q = s.plots[t.i]; if (q && q.n && !q.w && s.can) { ok = true; q.w = 1; s.can--; } }); if (!ok) return; pour(t, 'can', () => { drawPlot(t); t.pop = .6; num(t.x, t.z, `Đã tưới · bình còn ${save.can}`, '#9fe4ff', true); }); hudSlow(); }
function digUp(t) { const p = save.plots[t.i]; if (!p) return; edit(s => { const q = s.plots[t.i]; if (q) { s.sack[q.k]++; s.plots[t.i] = null; } }); drawPlot(t); sfx('wood'); fx.dust(t.x, t.z, 8, .9); num(t.x, t.z, 'Lấy lại hạt ' + PLANT[p.k].name, '#b8f07a', true); hudSlow(); }
// Hộp chọn hiện khi đứng trên luống: hạt giống, rồi tưới và phân bón. main: phím E bấm giúp nút này
function plotBox(t) {
  const p = save.plots[t.i], D = p && PLANT[p.k]; if (!p) return { title: seeds() ? 'Chọn hạt giống để trồng' : 'Luống trống. Mua hạt ở kho hạt giống', chips: PLANT.flatMap((D, k) => save.sack[k] ? [{ n: D.name, q: save.sack[k], s: `chín sau ${D.n} lượt`, tip: 'Cho ' + D.get, col: D.col, img: icons['cay' + k], go: () => sow(t, k) }] : []).map((c, i) => ({ ...c, main: !i })) };
  if (!p.n) return { title: D.name + ' đã chín', chips: [{ n: 'Thu hoạch', s: p.g ? 'được gấp đôi' : 'cho ' + D.get, col: D.col, img: icons['cay' + p.k], main: true, go: () => harvest(t, t.i) }] };
  return { title: `${D.name} · còn ${p.n} lượt nữa là chín`, chips: [{ n: 'Tưới nước', q: p.w ? '' : save.can, s: p.w ? 'đã tưới' : save.can ? 'lớn nhanh gấp đôi' : 'hết nước, ra giếng', col: '#9fe4ff', img: icons.binh, main: true, off: !!p.w || !save.can, go: () => water(t) },
    ...FERT.map((F, f) => ({ n: F.name, q: save.fert[f], s: f === 1 && p.g ? 'đã bón' : save.fert[f] ? ['lớn thêm 1 lượt', 'thu gấp đôi', 'chín ngay'][f] : 'mua ở bác nông dân', col: F.col, img: icons['phan' + f], off: !save.fert[f] || f === 1 && !!p.g, go: () => feed(t, f) })),
    { n: 'Đào lên', s: 'lấy lại hạt', col: '#e0b078', img: icons.xeng, go: () => digUp(t) }] };
}
let boxKey = '', boxOf = null; function drawBox(t) {
  const on = t?.kind === 'plot' && t.i < save.open && !overlay && !P.pour && !(t.magic > 0) ? t : null; boxOf = on; $('plot').hidden = !on; if (!on) { boxKey = ''; return false; }
  const key = JSON.stringify([t.i, save.plots[t.i], save.sack, save.fert, save.can, touch.on]); if (key === boxKey) return true; boxKey = key; const B = plotBox(t); $('pT').textContent = B.title;
  $('pRow').replaceChildren(...B.chips.map((c, i) => { const b = document.createElement('button'), m = new Image(), n = document.createElement('b'), s = document.createElement('small'), k = document.createElement('i'); m.src = c.img; m.alt = ''; n.textContent = c.n; n.style.color = c.col; s.textContent = c.s; b.append(m, n, s); if (c.q || c.q === 0) { const q = document.createElement('u'); q.textContent = c.q; b.append(q); } if (!touch.on && i < 9) { k.textContent = c.main ? `${i + 1} / E` : i + 1; b.append(k); } if (c.tip) b.title = c.tip; b.disabled = !!c.off; b.onclick = () => { b.blur(); if (state === 'play' && !overlay && !P.pour && P.hp > 0) c.go(); }; return b; })); return true;
}
// Cảnh tưới cây và rắc phân: bước sang cạnh luống, quay mặt vào cây, nghiêng bình
const POUR = 1.5; function pour(t, what, done) { endPour(); const o = new THREE.Group(), q = prop.loot(what), s = P.x < t.x ? -1 : 1; o.add(q); o.visible = false; scene.add(o); P.pour = { t: 0, plot: t, o, q, what, done, x: t.x + s * 1.32, z: t.z + .1, walk: .7 }; P.charge = 0; mouse.down = false; }
function endPour() { const J = P?.pour; if (!J) return; P.pour = null; scene.remove(J.o); P.model.hand.visible = true; if (J.done) { const f = J.done; J.done = null; if (!L.floor && things.includes(J.plot)) f(); } }
function pourWalk(dt) { const J = P.pour, d = Math.hypot(J.x - P.x, J.z - P.z); if (J.walk > 0 && d > .06) { J.walk -= dt; const v = Math.min(5, d / dt); P.vx = (J.x - P.x) / d * v; P.vz = (J.z - P.z) / d * v; } else { J.walk = 0; P.vx = P.vz = 0; } }
function pourStep(dt) {
  const J = P.pour, t = J.plot; if (L.floor || state !== 'play' || P.hp <= 0) return endPour(); P.aim = ang(P, t); if (J.walk > 0) return; J.t += dt; const k = J.t / POUR, a = P.aim += Math.sin(k * TAU) * .42, fx_ = Math.sin(a), fz = Math.cos(a), can = J.what === 'can', up = Math.min(1, k * 6, (1 - k) * 6), y = lift(P) + .72;
  P.model.hand.visible = false; J.o.visible = true; J.o.position.set(P.x + fx_ * .5, y + up * .12, P.z + fz * .5); J.o.rotation.y = a - Math.PI / 2; J.o.scale.setScalar(can ? 1.25 : .95); J.q.rotation.z = -up * (can ? .62 + Math.sin(J.t * 9) * .05 : 2.1); if (!J.snd && k > .12) { J.snd = 1; sfx(can ? 'mana' : 'swap'); }
  if (k > .14 && k < .9 && Math.random() < dt * 60) for (let i = 0; i < 3 && parts.length < PN; i++) { const v = rnd(1, 2.6), b = a + rnd(-.3, .3); parts.push({ x: P.x + fx_ * (can ? 1.12 : .7), y: y + (can ? .3 : .1), z: P.z + fz * (can ? 1.12 : .7), vx: Math.sin(b) * v, vz: Math.cos(b) * v, vy: can ? rnd(.6, 1.6) : .2, t: 0, life: rnd(.4, .6), size: can ? .075 : .09, c: can ? 0x7fd4ff : { bag1: 0xffd860, bag2: 0xc98bff }[J.what] ?? 0x8a5a30, rot: 0 }); }
  if (k > .6 && J.done) { const f = J.done; J.done = null; f(); } if (k >= 1) endPour();
}
// Đồ thu hoạch vào kho ngay, hình rơi ra chỉ để nhìn: lỡ đi mất cũng không mất đồ
function harvest(t, i) {
  const p = save.plots[i], k = p.g ? 2 : 1, got = []; flush();
  edit(s => {
    if (!s.plots[i] || s.plots[i].n) return; s.plots[i] = null;
    const arm = id => { if (!s.prep.gun) s.prep.gun = id; else if (s.arms.length < 12) s.arms.push(id); else { s.gold += 50; return got.push(['coin', 'Rương đầy · +50 vàng', '#ffd860', 6]); } got.push(['gun', WEAPONS[id].name, RAR[WEAPONS[id].rar][1], 1, id]); };
    for (const [c, kind, lo = 1, hi = 1, of] of PLANT[p.k].loot) {
      if (Math.random() > c * k) continue; const v = Math.round(rnd(lo, hi)) * k, q = s.prep;
      if (kind === 'gold') { s.gold += v; got.push(['coin', `+${v} vàng`, '#ffd860', Math.min(16, 4 + v / 14 | 0)]); }
      else if (kind === 'mat') { s.mat[of] += v; got.push(['m' + of, `+${v} ${MAT[of].name}`, MAT[of].col, Math.min(4, v)]); }
      else if (kind === 'hp') { q.hp = Math.min(4, q.hp + v); got.push(['heart', `Lượt tới +${q.hp} máu tối đa`, '#ff9aa4']); }
      else if (kind === 'ar') { q.ar = Math.min(3, q.ar + v); got.push(['shield', `Lượt tới +${q.ar} giáp tối đa`, '#d6deea']); }
      else if (kind === 'mp') { q.mp = Math.min(80, q.mp + v); got.push(['drop', `Lượt tới +${q.mp} mana tối đa`, '#8fd0ff']); }
      else if (kind === 'bless') { s.free += v; got.push(['star', `${v} phước lành miễn phí ở máy nước`, '#d9c4ff']); }
      else if (kind === 'seed') { const n = pickBy([0, 1, 3, 4, 5, 8, 9, 11], a => 60 / PLANT[a].cost); s.sack[n]++; got.push(['seed', `Hạt ${PLANT[n].name}`, '#b8f07a']); }
      else if (kind === 'fert') { const n = pickBy([0, 1, 2], a => [6, 3, 2][a]); s.fert[n]++; got.push(['bag' + n, FERT[n].name, FERT[n].col]); }
      else if (kind === 'pot') for (let i = 0; i < v; i++) { const n = pick(of); s.pot[n]++; got.push(['lo' + n, POTION[n].name, hex(POTION[n].col)]); }
      else if (kind === 'ride' || kind === 'pal' && Math.random() < .5) { const n = Math.floor(rnd(0, MK.length)); s.eggs[n]++; got.push(['egg' + n, `Trứng ${MOUNTS[MK[n]].name}`, '#ffd9a0']); }
      else if (kind === 'pal') { const n = pick([4, 5]); s.team[n]++; got.push(['letter', `Thư gọi ${ALLY[n].name}`, '#ffe6a0']); }
      else if (kind === 'farm') arm(pick(of));
      else arm(pickBy(WK.filter(w => { const W = WEAPONS[w]; return common(w) && (W.rar === 2 || W.rar > 2 && s.forge.includes(w)) && !P.guns.includes(w); }), w => WEAPONS[w].rar > 2 ? 2 : 1));
    }
  });
  sfx('clear'); sfx('get'); ring(t.x, t.z, 0xffe08a, 2.2, .5); fx.dust(t.x, t.z, 6, .8); spark(t.x, .6, t.z, 0x8fd05a, 18, 4, .13, 4); drawPlot(t);
  got.forEach(([shape, label, col, n = 1, id], j) => { for (let c = 0; c < n; c++) { const o = shape === 'gun' ? makeWeapon(id) : shape === 'coin' ? model('coin').children[0] : shape.startsWith('lo') ? prop.vial(POTION[+shape.slice(2)].col, POTION[+shape.slice(2)].big) : prop.loot(shape), a = rnd(0, TAU), v = rnd(1.4, 3.2); if (shape === 'gun') o.scale.setScalar(.8); scene.add(o); pickups.push({ kind: 'loot', x: t.x, z: t.z, y: .5, r: .15, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rnd(4, 6), o, t: -.25 - j * .55 - c * .03, coin: shape === 'coin', label: c ? '' : label, col }); } }); if (got.some(x => x[0] === 'gun')) gear(); hudSlow();
}
function buildGarden() {
  const { cx, cz } = L.rooms[1], T = []; [[-6, -3], [-3, -3], [0, -3], [-6, 3], [-3, 3], [0, 3]].forEach(([x, z], i) => { const t = stall('plot', cx + x, cz + z, new THREE.Group(), () => plotTip(i), t => tend(t, i), { i, flat: 1, anim: plotAnim }); T.push(t); drawPlot(t); });
  const s = prop.shed(); s.add(sign('Kho hạt giống', 3.1)); stall('shed', cx + 6, cz - 5, s, () => `Kho hạt giống · đang có ${seeds()} hạt`, () => openShop('shed')); for (const x of [5, 7]) for (const z of [-6, -5]) L.walls.add(idx(cx + x, cz + z));
  const w = prop.well(); w.add(sign('Giếng', 2.5, .42)); stall('well', cx + 6, cz + 4, w, () => save.can < CAN ? `Múc nước · bình còn ${save.can}/${CAN}` : 'Bình nước đang đầy', t => { if (save.can >= CAN) return sfx('empty'); edit(s => { s.can = CAN; }); t.busy = 1; sfx('mana'); num(P.x, P.z, 'Đầy bình nước', '#9fe4ff', true); }, { anim(t, dt) { if (t.busy > 0) { t.busy -= dt; w.bucket.position.y = 1.05 - Math.sin(Math.max(0, t.busy) * Math.PI) * .75; if (Math.random() < dt * 30) spark(t.x + rnd(-.3, .3), .8, t.z + rnd(-.3, .3), 0x7fd4ff, 1, 1.2, .08, 2, .5); } } });
  const b = prop.box(); b.add(sign('Rương vật phẩm', 1.75, .42)); stall('box', cx + 3, cz - 3, b, () => { const n = stored(); return n ? `Rương vật phẩm · đang cất ${n} món` : 'Rương vật phẩm · còn trống'; }, () => openShop('box'), { anim(t, dt) { const near = dist(t, P) < 1.9 ? 1 : 0; b.lid.rotation.x += (-1.1 * near - b.lid.rotation.x) * Math.min(1, dt * 7); } });
  const c = prop.cauldron(); c.add(sign('Nồi thuốc', 1.95, .42)); stall('brew', cx + 3, cz + 3, c, () => 'Nấu thuốc từ nguyên liệu', () => openShop('brew'), { anim(t, dt) { c.brew.material.color.setHSL((time * .06) % 1, .75, .62); if (Math.random() < dt * 9) spark(t.x + rnd(-.3, .3), 1.05, t.z + rnd(-.25, .25), c.brew.material.color.getHex(), 1, .3, .09, 3, .7); if (Math.random() < dt * 1.5) fx.smoke(t.x, t.z, 1, .5, 0xbfe8c8, .3, 1.1); } });
  farmer(cx, cz, T); zoo(cx, cz); drawGuests(); setCrew();
}
const stored = () => save.pot.reduce((a, n) => a + n, 0) + save.arms.length + save.eggs.reduce((a, n) => a + n, 0) + save.team.reduce((a, n) => a + n, 0);
// Thú trợ chiến ghé vườn: đứng chơi giữa lối đi, lại gần mời thì đi theo
function drawGuests() {
  for (const t of things.filter(t => t.kind === 'guest')) { scene.remove(t.o); things.splice(things.indexOf(t), 1); } const { cx, cz } = L.rooms[1];
  save.guest.forEach((k, i) => { const o = prop.critter(k), x = cx + [-4.5, -1.5, 1.7][i], z = cz + [-.5, .5, -.4][i], q = { model: { root: o }, k, x, z, hx: x, hz: z, vx: 0, vz: 0, aim: rnd(-.6, .6), swing: 0, t: rnd(.5, 2) }; o.scale.setScalar(1.15); o.add(sign(ALLY[k].name, 1.3, .32)); scene.add(o);
    things.push({ kind: 'guest', x, z, o, q, k, tip: () => save.prep.crew.length < CREW ? `Mời ${ALLY[k].name} đi cùng lượt tới · ${ALLY[k].how}` : `${ALLY[k].name} · đã đủ ${CREW} bạn đồng hành`, act: () => invite(i), anim(t, dt) {
      const near = dist(P, q) < 2.2; if ((q.t -= dt) <= 0) { q.t = rnd(1, 2.6); const a = rnd(0, TAU); q.go = !near && Math.random() < .6 && { x: q.hx + Math.sin(a) * .8, z: q.hz + Math.cos(a) * .4 }; } if (near) { q.go = null; q.aim += wrap(ang(q, P) - q.aim) * Math.min(1, dt * 8); if (Math.random() < dt * 1.2) fx.add({ x: q.x, y: 1.1, z: q.z, vy: 1, c: 0xff7a9a, s0: .3, s1: .1, life: .6 }); } const d = q.go ? dist(q, q.go) : 0, v = d > .08 ? 1.5 : 0, a = v ? ang(q, q.go) : 0; if (v) q.aim += wrap(a - q.aim) * Math.min(1, dt * 9); q.vx = Math.sin(a) * v; q.vz = Math.cos(a) * v; q.x += q.vx * dt; q.z += q.vz * dt; t.x = q.x; t.z = q.z; poseCritter(q, dt); } }); });
}
function invite(i) { let k = -1; edit(s => { if (s.prep.crew.length < CREW && i < s.guest.length) { k = s.guest.splice(i, 1)[0]; s.prep.crew.push(k); } }); if (k < 0) return sfx('empty'); sfx('ready'); sfx('get'); say(`${ALLY[k].name} đi cùng bạn`); drawGuests(); setCrew(); }
const hex = c => '#' + c.toString(16).padStart(6, '0');
// Bác nông dân đi quanh vườn, tới luống nào thì cuốc và tưới luống đó. Lại gần thì bác dừng tay để nói chuyện
function farmer(cx, cz, T) {
  const m = makeUnit('farmer', null, 1), u = { model: m, hero: true, x: cx + 4, z: cz, vx: 0, vz: 0, aim: 0, id: 0, melee: true, swing: 0, swingMax: .45 }; m.hand.add(prop.hoe()); m.gun = 'hoe'; m.root.add(sign('Bác nông dân', 2.35, .4)); scene.add(m.root); let way = [], wait = 1, job = null, hi = 0;
  const go = () => { job = Math.random() < .75 ? pick(T.slice(0, save.open)) : null; const x = job ? job.x : cx + pick([4, 6]), z = job ? job.z - Math.sign(job.z - cz) * 1.35 : cz + rnd(-1, 1); way = [[u.x, cz], [x, cz], [x, z]]; };
  things.push({ kind: 'farmer', x: u.x, z: u.z, o: m.root, u, tip: () => 'Nói chuyện với bác nông dân · mua phân bón', act: () => openShop('farmer'), anim(t, dt) {
    hi -= dt; const near = dist(P, u) < 2 && state === 'play'; let v = 0; if (near) { u.aim += wrap(ang(u, P) - u.aim) * Math.min(1, dt * 8); if (hi <= 0) num(u.x, u.z, pick(['Chào cháu!', 'Nhớ tưới cây nhé!', 'Đất tốt lắm!', 'Vào hầm cẩn thận!']), '#e8f7b8'); hi = 6; }
    else if (way.length) { const [x, z] = way[0], d = Math.hypot(x - u.x, z - u.z); if (d < .08) { way.shift(); if (!way.length) wait = job ? 3.2 : 1.5; } else { const a = Math.atan2(x - u.x, z - u.z); v = Math.min(1.9, d / dt); u.vx = Math.sin(a) * v; u.vz = Math.cos(a) * v; u.aim += wrap(a - u.aim) * Math.min(1, dt * 9); } }
    else if ((wait -= dt) <= 0) go(); else if (job) { u.aim += wrap(ang(u, job) - u.aim) * Math.min(1, dt * 8); if (u.swing <= 0 && Math.random() < dt * 1.6) { u.swing = u.swingMax; u.swingSide = 1; fx.dust(u.x + Math.sin(u.aim) * .7, u.z + Math.cos(u.aim) * .7, 1, .4); } }
    if (!v) u.vx = u.vz = 0; u.x += u.vx * dt; u.z += u.vz * dt; u.swing = Math.max(0, u.swing - dt); t.x = u.x; t.z = u.z; poseUnit(u, dt);
  } });
}
function zoo(cx, cz) {
  const g = new THREE.Group(), hens = [0, 1, 2].map(i => ({ o: prop.hen(i), x: cx + 3 + i * 1.6, z: cz + 2 - i * 1.2, a: i * 2, go: 0, t: i })), flies = [0, 1, 2, 3, 4].map(i => ({ o: prop.fly(['#ffd24a', '#ff8fc0', '#8fd0ff', '#ffffff', '#ffa04a'][i]), q: i * 1.9 })); for (const h of [...hens, ...flies]) g.add(h.o); scene.add(g);
  things.push({ kind: 'zoo', used: true, x: cx + 3, z: cz, o: g, anim(t, dt) {
    for (const h of hens) { const run = dist(h, P) < 1.1; if ((h.t -= dt) <= 0 || run && !h.run) { h.go = run ? 2.6 : Math.random() < .6 ? .9 : 0; h.a = run ? ang(P, h) : rnd(0, TAU); h.t = rnd(.8, 2.2); } h.run = run; const x = h.x + Math.sin(h.a) * h.go * dt, z = h.z + Math.cos(h.a) * h.go * dt; if (x > cx + 2.2 && x < cx + 8.5 && z > cz - 2.6 && z < cz + 6 && !L.solid(Math.round(x), Math.round(z))) { h.x = x; h.z = z; } else { h.a += Math.PI * .7; h.t = .5; } h.o.rotation.y += wrap(h.a - h.o.rotation.y) * Math.min(1, dt * 8); h.o.position.set(h.x, h.go ? Math.abs(Math.sin(time * 14)) * .06 : 0, h.z); h.o.rotation.x = h.go ? 0 : Math.max(0, Math.sin(time * 5 + h.x)) * .45; }
    flies.forEach((f, i) => { const q = time * .35 + f.q; f.o.position.set(cx - 2 + Math.sin(q * 1.3 + i) * 5.5, 1 + Math.sin(q * 5) * .25, cz + Math.cos(q + i * 2) * 4.5); f.o.rotation.y = q * 1.7; const k = Math.sin(time * 16 + i) * 1.1; f.o.children[0].rotation.z = k; f.o.children[1].rotation.z = -k; });
  } });
}
function feed(t, f) {
  let ok = false; const was = stage(save.plots[t.i]); edit(s => { const p = s.plots[t.i]; if (!p || !p.n || !s.fert[f] || f === 1 && p.g) return; ok = true; s.fert[f]--; if (f === 0) p.n--; else if (f === 1) p.g = 1; else p.n = 0; }); if (!ok) return; closeShop();
  pour(t, 'bag' + f, () => { if (f === 2) { drawPlot(t, was); t.magic = 1.5; sfx('fuse'); num(t.x, t.z, 'Lớn nhanh như thổi!', '#e0b0ff', true); } else { drawPlot(t); t.pop = 1; sfx('get'); fx.dust(t.x, t.z, 6, .7); num(t.x, t.z, f ? 'Thu hoạch gấp đôi' : save.plots[t.i]?.n ? `Còn ${save.plots[t.i].n} lượt` : 'Chín rồi!', FERT[f].col, true); if (f) spark(t.x, .5, t.z, 0xffd860, 20, 3, .12, 4); } }); hudSlow();
}
function adopt(k) {
  const D = PETS[k]; if (!save.pets.includes(k)) return; edit(s => { s.pet = s.pet === k ? '' : k; }); sfx('get'); fx.dust(P.x, P.z, 5, .7);
}
/* Album: quái đã gặp và vũ khí đã cầm trong hầm. Chưa có thì chỉ hiện bóng đen */
const TALE = { goblin: ['Goblin', 'Chạy nhanh, áp sát rồi bổ rìu.'], archer: ['Cung thủ mũ đỏ', 'Đứng xa bắn tên, thấy ngắm thì né sang bên.'], mage: ['Phù thủy áo tím', 'Tụ phép rồi bắn cả chùm đạn.'], brute: ['Orc lực lưỡng', 'Chậm mà trâu, dậm đất gây choáng một vùng.'], slime: ['Chất nhờn', 'Nhảy từng nhịp, chết thì tách làm hai.'], slimelet: ['Nhờn con', 'Tách ra từ chất nhờn, máu ít.'], bomber: ['Quỷ ném bom', 'Bay trên cao, ném bom vào chỗ bạn đứng.'], shaman: ['Thầy cúng goblin', 'Hồi máu cho đồng bọn, nên hạ trước.'], skeleton: ['Lính xương', 'Cầm kiếm lao tới.'], wolf: ['Sói rừng', 'Đi vòng quanh rồi bất ngờ vồ tới.'], shroom: ['Nấm độc', 'Chết để lại đám bào tử, đừng đứng gần.'], thorn: ['Cây gai', 'Nhảy từng nhịp, người đầy gai.'], bat: ['Dơi băng', 'Bay nhanh, lao vào rồi lượn ra.'], crystal: ['Tinh thể băng', 'Vỡ ra sáu mảnh băng khi chết.'], yeti: ['Người tuyết', 'Rất trâu, đòn mạnh.'], imp: ['Tiểu quỷ', 'Nhỏ và nhanh, hay đi cả bầy.'], lavaslime: ['Nhờn dung nham', 'Chết để lại chỗ cháy dưới đất.'], golem: ['Golem người', 'Đập đất làm sàn nứt chạy dài tới chỗ bạn. Chậm, nên vòng ra sau lưng.'], golemhorse: ['Golem hươu', 'Lao thẳng rất nhanh. Dụ cho nó đâm vào tường thì nó choáng.'], golembeast: ['Golem thú', 'Nhảy bổ tới rồi dậm vỡ đất quanh chỗ đáp.'], ghost: ['Ma khăn trắng', 'Lúc ẩn chỉ còn đôi mắt, đòn đánh bay xuyên qua. Đợi nó hiện hình rồi mới đánh.'], lampghost: ['Ma xách đèn', 'Ẩn như ma khăn trắng, thấy ánh đèn mà biết chỗ. Hiện hình thì bắn cả chùm đạn.'], pumpkin: ['Lính bí ngô', 'Quái thường, đánh lúc nào cũng trúng. Chết thì bùng lửa tại chỗ.'], oldshroom: ['Nấm già', 'Chỉ có 1 máu. Phình to rất lâu rồi bắn một tia laze xuyên giáp, trúng là mất thẳng 1 máu. Thấy vạch đỏ thì né sang bên.'], salam: ['Kỳ nhông lửa', 'Phun lửa phía trước mặt.'] };
const ELNAME = [0, ['Khổng lồ', 'Sừng và vai gai, to và rất trâu.'], ['Thần tốc', 'Mọc cánh gió, chạy rất nhanh.'], ['Vệ binh', 'Mang khiên và mũ sắt. Nửa cây máu đầu được khiên đỡ bớt.'], ['Hắc hóa', 'Gai tím, da cứng. Chết thì nổ tám viên đạn.'], ['Gương', 'Lúc gương xoay quanh thì đạn dội ngược, ngừng bắn hoặc lại gần đánh.'], ['Bóng ma', 'Trùm áo choàng, tàng hình cho tới khi ra đòn hoặc trúng đòn.'], ['Hút phép', 'Xúc tu hồng. Đứng trong vòng của nó thì mất mana.'], ['Song sinh', 'Đeo bi sắt, đi một cặp nối xích. Hạ một con thì con kia choáng.'], ['Ôn dịch', 'Mụn độc khắp người, bắn chất độc và chết để lại vũng độc.'], ['Thánh giáp', 'Cánh trắng, che cho đồng bọn đứng gần. Nên đánh đầu tiên.'], ['Cóc phình', 'Ngồi phình to ba giây rồi phun đạn khắp nơi. Hạ nó trước khi nó phun, hoặc chạy thật xa.']];
const ARMS = WK.filter(w => !WEAPONS[w].jar && !WEAPONS[w].own), known = (l, all) => all.filter(k => l.includes(k)), home = k => { if (k === 'oldshroom') return 'mọi khu từ tầng 2'; const b = BOSS.indexOf(k), i = b >= 0 ? b : POOL.findIndex(p => p.includes(k === 'slimelet' ? 'slime' : k)); return THEMES[(i < 0 ? 5 : i) + 1].name; };
const LIST = [
  { t: 'Quái', none: 'Chưa gặp', all: EK, has: () => known(save.seen, EK), img: k => mug(k), info: k => [ENEMIES[k].boss ?? TALE[k]?.[0] ?? k, `${ENEMIES[k].boss ? 'Trùm của ' : 'Gặp ở '}${home(k)}. ${ENEMIES[k].boss ? 'Hạ được thì rơi đồ hiếm.' : TALE[k]?.[1] ?? ''}`, ENEMIES[k].boss ? '#ff9d3c' : '#f0e6d2'], hint: k => `${ENEMIES[k].boss ? 'Một con trùm đang chờ ở' : 'Hay xuất hiện ở'} ${home(k)}` },
  { t: 'Tinh anh', none: 'Chưa gặp', all: ELITE.map((_, i) => 'el' + i).slice(1), has: () => known(save.seen, LIST[1].all), img: k => mug(k), info: k => [...ELNAME[+k.slice(2)], hex(ELITE[+k.slice(2)].c)], hint: k => [1, 2, 3, 4, 9].includes(+k.slice(2)) ? 'Có thể gặp từ tầng 1' : 'Chỉ có từ tầng 2 trở xuống' },
  { t: 'Vũ khí', none: 'Chưa có', all: ARMS, has: () => known(save.got, ARMS), img: k => icons[k], info: k => { const W = WEAPONS[k]; return [W.name, `${RAR[W.rar][0]}${W.how ? ' · ' + W.how : W.fx ? ' · ' + FXN[W.fx] : ''}${W.mana ? ` · tốn ${W.mana} mana` : ''}`, RAR[W.rar][1]]; }, hint: k => { const W = WEAPONS[k]; return `${RAR[W.rar][0]} · ${W.boss ? 'trùm làm rơi' : W.farm ? 'trồng trong vườn mới có' : W.rar > 4 ? 'chỉ có khi dung hợp' : 'có trong rương hoặc dung hợp'}`; } },
], mugs_ = {}, mug = k => mugs_[k] ??= mugs([[k, ENEMIES[k]?.weapon ?? (k === 'el3' || k === 'el10' ? 'axe' : ''), k.startsWith('el') ? +k.slice(2) : 0]])[0];
const met = (k, el) => { if (!L.floor || state !== 'play') return; const n = [k, ...el ? ['el' + el] : []].filter(x => !save.seen.includes(x)); if (n.length) edit(s => { for (const x of n) if (!s.seen.includes(x)) s.seen.push(x); }); };
let held = ''; const own = () => { const l = P.guns.filter(w => ARMS.includes(w)), key = l.join(); if (!L.floor || state !== 'play' || held === key) return; held = key; if (l.some(w => !save.got.includes(w))) edit(s => { for (const w of l) if (!s.got.includes(w)) s.got.push(w); }); };
let tab = 0; function openAlbum() { if (state !== 'play' || overlay) return; for (const B of LIST.slice(0, 2)) for (const k of B.all) B.img(k); shopOn = { k: 'album' }; overlay = true; mouse.down = false; keys.clear(); drawAlbum(); show('sBook'); sfx('swap'); }
function drawAlbum() {
  const B = LIST[tab], has = B.has(); $('bkTabs').replaceChildren(...LIST.map((b, i) => { const o = document.createElement('button'); o.textContent = `${b.t} ${b.has().length}/${b.all.length}`; o.className = i === tab ? 'on' : ''; o.onclick = () => { tab = i; drawAlbum(); $('bkGrid').scrollTop = 0; }; return o; }));
  const tell = k => { const ok = has.includes(k), [n, d, c] = ok ? B.info(k) : ['???', B.hint(k), '#a99c86']; $('bkImg').src = B.img(k); $('bkImg').classList.toggle('dark', !ok); $('bkName').textContent = n; $('bkName').style.color = c; $('bkText').textContent = d; for (const o of $('bkGrid').children) o.classList.toggle('on', o.dataset.k === k); };
  $('bkGrid').replaceChildren(...B.all.map(k => { const ok = has.includes(k), b = document.createElement('button'), m = new Image(), n = document.createElement('small'); b.dataset.k = k; m.src = B.img(k); m.alt = ''; m.className = ok ? '' : 'dark'; n.textContent = ok ? B.info(k)[0] : B.none; if (ok) n.style.color = B.info(k)[2]; b.append(m, n); b.onclick = () => tell(k); return b; })); tell(has[0] ?? B.all[0]);
}
$('bBook').onclick = () => closeShop();
/* Bảng chọn dùng chung cho lò rèn, máy nước và vườn */
const DAILY = 150;                                  // vàng thưởng lần đầu qua thử thách trong ngày
let shopOn = null, blessing = null; const MATS = () => list(save.mat) || 'chưa có gì', cap = s => s[0].toUpperCase() + s.slice(1);
const looks = {}, look = (i, s) => looks[i + ':' + s] ??= portraits([CLASS[i].kind + (s ? '#' + s : '')])[0];
const SHOP = {
  mode: () => {
    const B = save.best, same = B.day === today(), wait = coop && !coop.host, pickMode = i => () => { if (wait || mode === i) return; mode = i; sfx('ready'); closeShop(); say(MODES[i]); if (coop) send(); }, d = new Date(today() * 864e5), row = (i, d, img) => ({ n: MODES[i], d, img, col: ['#9fe0ff', '#ff9d7a', '#f7dc97'][i], on: mode === i, label: mode === i ? 'Đang chọn' : 'Chọn chế độ này', done: wait && mode !== i && 'Chủ phòng mới đổi được', c: 0, go: pickMode(i) });
    return { t: 'Chế độ chơi', p: coop ? 'Cả đội chơi cùng một chế độ do chủ phòng chọn.' : 'Chọn xong thì bước vào cổng lớn.', rows: [
      row(0, `Sáu tầng rồi gặp Hắc Kỵ Vương, thắng xong có thể xuống tiếp Phế tích golem. ${B.won ? `Đã thắng ${B.won} lần${B.deep ? `, qua tầng khó ${B.deep} lần` : ''}${B.nook ? `, dọn ${B.nook} khu ẩn` : ''}` : 'Chưa thắng lần nào'}.`, icons.sword),
      row(1, `Đánh lần lượt cả ${HARDEST} trùm, có tính giờ. ${B.rush ? `Kỷ lục ${mmss(B.rush)}` : B.beat ? `Xa nhất: hạ ${B.beat}/${HARDEST} trùm` : 'Chưa có kỷ lục'}.`, mug('boss')),
      row(2, `Ngày ${d.getUTCDate()}/${d.getUTCMonth() + 1}: hôm nay ai cũng gặp đúng bản đồ này. ${same ? B.ok ? `Đã qua sau ${mmss(B.t)}` : `Hôm nay tới tầng ${B.lv}` : `Lần đầu qua trong ngày được ${DAILY} vàng`}. Đã qua ${B.days} ngày.`, icons.star),
    ] };
  },
  hero: () => { const t = shopOn.t, i = t.i, C = CLASS[i], q = C.p; return { t: C.name, p: `${q.maxHp} máu, ${q.maxAr} giáp, ${q.maxMp ?? 160} mana. Cầm ${WEAPONS[q.guns[0]].name.toLowerCase()} và ${WEAPONS[q.guns[1]].name.toLowerCase()}. Mua một lần, chơi mãi.`, rows: [
    { n: 'Mở khóa ' + C.name, d: 'Phá lồng và chơi ngay', col: '#f7dc97', img: faces[i], c: C.gold, go() {
      if (mine(i) || !pay(C.gold, s => { s.hero.push(i); })) return sfx('empty'); closeShop(); const { x, z } = t; sfx('metal'); sfx('fuse'); sfx('get'); spark(x, 1.6, z, 0xb8b4c0, 34, 6, .15, 5, .8); fx.ray(x, z, 0xffd76a, 2.4, 1.2); fx.star(x, 1.6, z, 0xfff0c0, 3, .2); ring(x, z, 0xffd76a, 2.6, .5); shake = Math.max(shake, .25); menuLocks();
      if (coop && phase !== 'wait') roster(); else choose(i); say(`Đã mở khóa ${C.name}`); hudSlow(); } },
    { n: 'Chiêu 1: ' + C.skill, d: cap(C.text), done: `Hồi ${C.cd} giây` }, { n: 'Chiêu 2: ' + C.alt.skill, d: cap(C.alt.text), done: `Hồi ${C.alt.cd} giây` }] }; },
  closet: () => { const i = P.cls, C = CLASS[i], put = () => { dress(); gear(); glow(P.x, .8, P.z, 0xfff0c0, 1, 3.4, .35); sfx('get'); hudSlow(); if (shopOn) drawShop(); };
    return { t: 'Tủ đồ của ' + C.name, p: 'Mang một trong hai chiêu vào hầm. Trang phục chỉ đổi vẻ ngoài.', rows: [
      ...[0, 1].map(s => { const K = skillOf(i, s); return { n: K.skill, d: `${cap(K.text.split('. ')[0]).replace(/\.$/, '')}. Hồi ${K.cd} giây`, col: '#9fe0ff', on: P.sk === s, label: P.sk === s ? 'Đang dùng' : 'Dùng chiêu này', c: 0, go() { edit(d => { d.alt[i] = s; }); P.sk = s; P.skillCd = K.cd; P.rageWait = 0; clsText(i); sfx('swap'); hudSlow(); drawShop(); } }; }),
      ...[0, 1, 2].map(s => { const id = i + ':' + s, has = !s || save.wear.includes(id), on = save.skin[i] === s; return { n: s ? WEAR[C.kind][s - 1].n : 'Đồ gốc', d: s ? 'Trang phục' : 'Bộ mặc sẵn', col: '#ffd9e4', img: look(i, s), on, label: on ? 'Đang mặc' : has && 'Mặc bộ này', c: has ? 0 : SUIT[s], go() { if (on) return; if (has) edit(d => { d.skin[i] = s; }); else if (!pay(SUIT[s], d => { d.wear.push(id); d.skin[i] = s; })) return sfx('empty'); put(); } }; })] }; },
  spring: () => { blessing ??= BUFFS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 3); return { t: 'Máy nước', p: 'Chọn một phước lành cho lượt chơi tới.', rows: blessing.map(i => ({ n: BUFFS[i][0], d: BUFFS[i][1], c: save.free ? 0 : BLESS, go() { const free = save.free > 0; if (pay(free ? 0 : BLESS, s => { s.prep.buff = i; if (free) s.free--; })) { sfx('heal'); num(P.x, P.z, BUFFS[i][0], '#9fe4ff', true); ring(P.x, P.z, 0x9fe4ff, 2, .5); closeShop(); } } })) }; },
  forge: () => ({ t: 'Lò rèn', p: `Trồng cây để có sắt, thép và đá quý. Chế tạo xong là cầm vào lượt tới, từ đó món ấy cũng có thể rơi ra từ rương. Đã chế tạo ${forged().length}/${lockable().length}. Nguyên liệu: ${MATS()}.`, rows: lockable().map(w => {
    const W = WEAPONS[w], lock = !opened(w), m = recipe(w, !lock), full = !lock && save.prep.gun && save.arms.length >= 12;
    return { n: W.name, d: `${RAR[W.rar][0]}${W.how ? ', ' + W.how : W.fx ? ', ' + FXN[W.fx] : ''}. ${lock ? 'Mở khóa' : 'Chế tạo'}: ${list(m)}`, col: RAR[W.rar][1], img: icons[w], lock, c: lock ? 0 : FORGE[W.rar], done: !have(m) ? `${lock ? 'Khóa · thiếu' : 'Thiếu'} ${lacks(m)}` : full && 'Rương vật phẩm đã đầy', label: lock && 'Đủ nguyên liệu · bấm để mở khóa', go() {
      if (lock !== !opened(w) || !have(m) || full) return sfx('empty');
      if (lock) { edit(s => { take(s, m); s.plan.push(w); }); sfx('fuse'); sfx('get'); return drawShop(); }
      if (!pay(FORGE[W.rar], s => { take(s, m); if (!s.forge.includes(w)) s.forge.push(w); if (!s.prep.gun) s.prep.gun = w; else s.arms.push(w); })) return sfx('empty'); sfx('metal'); sfx('get'); gear(); hudSlow(); drawShop(); } }; }) }),
  land: () => { const t = shopOn.t, G = LAND[t.i]; return { t: 'Khai hoang', p: `Dọn cỏ và đá để có thêm một luống. Nguyên liệu lấy từ cây bạn trồng: ${MATS()}.`, rows: [{ n: `Ô đất thứ ${t.i + 1}`, d: `Cần ${G.cost} vàng, ${list(G.mat)}`, col: '#b8f07a', img: icons.xeng, c: G.cost, done: !have(G.mat) && `Còn thiếu ${lacks(G.mat)}`, go() { if (t.i !== save.open || !have(G.mat) || !pay(G.cost, s => { take(s, G.mat); s.open = t.i + 1; })) return; closeShop(); for (const o of things) if (o.kind === 'plot') drawPlot(o); sfx('slam'); sfx('clear'); fx.dust(t.x, t.z, 14, 1.2); spark(t.x, .4, t.z, 0x8a7a5a, 22, 5, .16, 5); ring(t.x, t.z, 0xffe08a, 2.2, .5); say('Đã mở một ô đất mới'); } }] }; },
  brew: () => ({ t: 'Nồi thuốc', p: `Nấu xong thuốc nằm trong rương. Bình là vũ khí, mang vào trận chiếm một ô. Bạn có ${MATS()}.`, rows: POTION.map((B, k) => ({ n: `${B.name} · có ${save.pot[k]}`, d: `${cap(B.d)}. Cần ${list(B.mat)}`, col: hex(B.col), img: icons['lo' + k], c: B.cost, done: !have(B.mat) && `Thiếu ${lacks(B.mat)}`, go() { if (have(B.mat) && pay(B.cost, s => { take(s, B.mat); s.pot[k]++; })) { sfx('heal'); sfx('get'); drawShop(); } } })) }),
  box: () => {
    const S = save, q = S.prep, row = [], redo = f => () => { edit(f); sfx('swap'); setCrew(); drawGuests(); gear(); hudSlow(); drawShop(); }, back = (s, k) => { if (ALLY[k].bot) s.team[k]++; else if (s.guest.length < 3) s.guest.push(k); };
    if (q.gun) row.push({ n: WEAPONS[q.gun]?.name ?? q.gun, d: 'Vũ khí cầm vào lượt tới', col: RAR[WEAPONS[q.gun]?.rar ?? 0][1], img: icons[q.gun], on: 1, label: 'Đang cầm · bấm để cất', c: 0, go: redo(s => { if (stash(s, s.prep.gun)) s.prep.gun = ''; }) });
    S.arms.forEach((w, i) => { const W = WEAPONS[w]; if (W) row.push({ n: W.name, d: `${RAR[W.rar][0]}${W.how ? ', ' + W.how : ''}`, col: RAR[W.rar][1], img: icons[w], label: 'Cầm vào lượt tới', c: 0, go: redo(s => { const [a] = s.arms.splice(i, 1); if (s.prep.gun) stash(s, s.prep.gun); s.prep.gun = a; }) }); });
    POTION.forEach((B, k) => { if (S.pot[k]) row.push({ n: `${B.name} · có ${S.pot[k]}`, d: `Chọi ${B.big ? 5 : 3} sát thương, bay về tay. Uống: ${B.d}${k < 2 ? ', cả bạn đồng hành' : ''}`, col: hex(B.col), img: icons['lo' + k], label: 'Cầm thay một vũ khí', c: 0, go: redo(s => { if (!s.pot[k]) return; s.pot[k]--; if (s.prep.gun) stash(s, s.prep.gun); s.prep.gun = 'jar' + k; }) }); });
    q.crew.forEach((k, i) => row.push({ n: ALLY[k].name, d: `${cap(ALLY[k].how)}. ${ALLY[k].hp} máu`, col: '#ffd9e4', img: icons['ban' + k], on: 1, label: 'Đang đi cùng · bấm để cho ở lại', c: 0, go: redo(s => { const [a] = s.prep.crew.splice(i, 1); if (a !== undefined) back(s, a); }) }));
    S.team.forEach((n, k) => n && row.push({ n: `Thư gọi ${ALLY[k].name} · có ${n}`, d: `${cap(ALLY[k].how)}. ${ALLY[k].hp} máu`, col: '#ffe6a0', img: icons['ban' + k], label: 'Gọi đi cùng lượt tới', done: q.crew.length >= CREW && `Đã đủ ${CREW} bạn`, c: 0, go: redo(s => { if (s.team[k] && s.prep.crew.length < CREW) { s.team[k]--; s.prep.crew.push(k); } }) }));
    MK.forEach((m, i) => { const on = q.ride === i + 1, n = S.eggs[i]; if (n || on) row.push({ n: `Trứng ${MOUNTS[m].name} · có ${n + (on ? 1 : 0)}`, d: `Cưỡi ngay từ đầu lượt tới, ${MOUNTS[m].how}`, col: '#ffd9a0', img: icons['trung' + i], on, label: on ? 'Sẽ nở lượt tới · bấm để cất' : 'Ấp cho lượt tới', c: 0, go: redo(s => { const old = s.prep.ride; if (old) s.eggs[old - 1]++; s.prep.ride = on ? 0 : i + 1; if (!on) s.eggs[i]--; }) }); });
    PK.forEach((k, i) => { if (S.pets.includes(k)) row.push({ n: PETS[k].name, d: cap(PETS[k].how), col: '#ffd9e4', img: mug(k), on: S.pet === k, label: S.pet === k ? 'Đang đi theo · bấm để cho ở lại' : 'Dẫn đi theo', c: 0, go() { adopt(k); drawShop(); } }); });   // thú cưng đã mua từ trước vẫn giữ
    return { t: 'Rương vật phẩm', p: `Nguyên liệu: ${MATS()}. ${row.length ? `Bấm vào món muốn mang vào trận. Mang được một vũ khí hoặc một bình, cùng ${CREW} bạn đồng hành.` : 'Rương còn trống. Trồng cây rồi thu hoạch để có thuốc, vũ khí và trứng thú cưỡi.'}`, rows: row };
  },
  shed: () => ({ t: 'Kho hạt giống', p: 'Cây chỉ lớn khi bạn chơi xong một lượt và hạ từ 8 quái. Trùm cũng rơi hạt giống.', rows: PLANT.map((D, k) => ({ n: `${D.name} · có ${save.sack[k]}`, d: `Chín sau ${D.n} lượt. Cho ${D.get}. Có khi ra ${D.may}. Hay gọi ${ALLY[D.lure].name} tới`, col: D.col, img: icons['cay' + k], c: D.cost, go() { if (pay(D.cost, s => { s.sack[k]++; })) { sfx('get'); drawShop(); } } })) }),
  farmer: () => { const dry = save.plots.filter(p => p && p.n && !p.w).length; return { t: 'Bác nông dân', p: 'Phân bón về thêm sau mỗi lượt chơi.', rows: [...FERT.map((F, f) => ({ n: `${F.name} · có ${save.fert[f]}`, d: `${F.d[0].toUpperCase()}${F.d.slice(1)}. Bác còn ${save.stock[f]} bao`, col: F.col, img: icons['phan' + f], c: F.cost, done: !save.stock[f] && 'Hết hàng', go() { if (pay(F.cost, s => { s.fert[f]++; s.stock[f]--; })) { sfx('get'); drawShop(); } } })), { n: 'Nhờ bác tưới cả vườn', d: dry ? `${dry} luống đang khô` : 'Luống nào cũng đã tưới', col: '#9fe4ff', img: icons.binh, c: HELP, done: !dry && 'Không cần', go() { if (pay(HELP, s => { for (const p of s.plots) if (p && p.n) p.w = 1; })) { closeShop(); sfx('mana'); for (const t of things) if (t.kind === 'plot' && save.plots[t.i]?.n) { drawPlot(t); wetPlot(t); t.pop = .6; } } } }] }; },
};
function openShop(k, t) { if (state !== 'play' || overlay) return; flush(); edit(() => {}); shopOn = { k, t }; overlay = true; mouse.down = false; keys.clear(); drawShop(); show('sShop'); $('shopRows').scrollTop = 0; sfx('swap'); }
function closeShop() { if (!shopOn) return; shopOn = null; overlay = false; show(null); hudSlow(); }
function drawShop() {
  const S = SHOP[shopOn.k](); $('shopT').textContent = S.t; $('shopP').textContent = S.p; $('shopG').textContent = `Bạn có ${bank()} vàng`;
  $('shopRows').replaceChildren(...S.rows.map(r => { const b = document.createElement('button'), n = document.createElement('b'), d = document.createElement('small'), c = document.createElement('span'); if (r.img) { const m = new Image(); m.src = r.img; m.alt = ''; b.append(m); } n.textContent = r.n; if (r.col) n.style.color = r.col; d.textContent = r.d; c.textContent = r.done || r.label || (r.c ? r.c + ' vàng' : 'Miễn phí'); const t = document.createElement('div'); t.append(n, d, c); b.append(t); b.disabled = !!r.done || r.c > bank(); b.classList.toggle('done', !!r.done && r.lock === undefined); b.classList.toggle('need', !!r.done && r.lock !== undefined); b.classList.toggle('lock', !!r.lock); b.classList.toggle('on', !!r.on && !r.done); b.onclick = r.go; return b; }));
}
$('bShop').onclick = () => closeShop();
/* Thú cưng: chạy theo chủ, nhặt đồ rơi, đánh phụ. Chỉ máy của chủ tính sát thương và nhặt đồ */
function unpet(u) { if (u?.petU) { scene.remove(u.petU.model.root); u.petU = null; } }
function petStep(u, dt) {
  const own = u === P, k = own ? save.pet : PK[u.petN - 1], D = PETS[k]; if (u.petU?.k !== (D ? k : undefined)) { unpet(u); if (D) { const m = makeUnit(k, null, D.scale), o = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: TEAM[own ? coop?.c ?? 0 : u.c]?.ring ?? 0x7fc4ff, transparent: true, opacity: .7, depthWrite: false })); o.scale.setScalar(.42 / D.scale); o.position.y = .03; m.root.add(o); scene.add(m.root); u.petU = { k, model: m, id: 0, x: u.x - .8, z: u.z + .5, vx: 0, vz: 0, r: .22, aim: u.aim, cd: 1, swing: 0, swingMax: 1, far: 0 }; } }
  const q = u.petU; if (!q) return; q.cd -= dt; const alive = u.hp > 0; q.far = dist(q, u) > 5 ? q.far + dt : 0; if (dist(q, u) > 11 || q.far > 2.5) { q.x = u.x - .6; q.z = u.z + .4; q.far = 0; fx.smoke(q.x, q.z, 2, .5, 0xcfc4b8, .4); }
  let to = null, bd = 99, hit = null; if (alive && own) for (const p of pickups) { const d = dist(p, q); if (p.t > .5 && d < bd && dist(p, u) < D.grab) { bd = d; to = p; } }
  if (to && bd < .5) { collect(to); to = null; }
  if (alive && !to) { bd = 6; for (const e of enemies) { const d = dist(e, q); if (!e.gone && d < bd && dist(e, u) < 7 && L.sees(q, e)) { bd = d; hit = e; } } if (hit) { to = hit; if (bd < hit.r + .75) { to = null; q.aim += wrap(ang(q, hit) - q.aim) * Math.min(1, dt * 14); if (q.cd <= 0) { q.cd = D.cd; q.kick = 1; q.swing = q.swingMax = .22; fx.star(hit.x, .7, hit.z, 0xfff0d0, .9, .1); if (own) hurt(hit, D.dmg * (1 + .12 * deep()), ang(q, hit), 1.5, D.fx); } } } }
  if (!to && !hit && dist(q, u) > 1.4) to = u; q.swing = Math.max(0, q.swing - dt); const a = to ? ang(q, to) : 0, v = to ? D.speed * (to === u ? clamp(dist(q, u) / 2.5, .45, 1.3) : 1) : 0, f = Math.min(1, dt * 9); q.vx += (Math.sin(a) * v - q.vx) * f; q.vz += (Math.cos(a) * v - q.vz) * f; q.x += q.vx * dt; q.z += q.vz * dt; L.push(q); if (v) q.aim += wrap(Math.atan2(q.vx, q.vz) - q.aim) * f;
}
function collect(p) {
  if (p.kind === 'coin') { P.gold++; earn(1); coinN = time - coinAt < .7 ? Math.min(coinN + 1, 10) : 0; coinAt = time; sfx('coin', 1, 0, 1 + coinN * .045); fx.star(p.x + rnd(-.2, .2), 1, p.z + rnd(-.2, .2), 0xffd860, .6, .16); }
  else if (p.kind === 'loot') { sfx(p.coin ? 'coin' : 'get'); if (p.label) num(P.x, P.z, p.label, p.col, true); fx.star(p.x, 1, p.z, 0xffe9a0, .7, .16); }
  else if (p.kind === 'fert') { const f = Math.random() < .5 ? 2 : 1; edit(s => s.fert[f]++); sfx('get'); num(P.x, P.z, '+1 ' + FERT[f].name, FERT[f].col, true); fx.star(p.x, 1, p.z, 0xd69bff, 1.4, .2); }
  else if (p.kind === 'seed') { const k = pickBy(PLANT.map((_, i) => i), i => 1 / PLANT[i].cost ** .6); edit(s => s.sack[k]++); sfx('get'); num(P.x, P.z, '+1 hạt ' + PLANT[k].name, '#b8f07a', true); fx.star(p.x, 1, p.z, 0xb8f07a, 1.4, .2); }
  else { P.mp = Math.min(P.maxMp, P.mp + 4); sfx('mana'); fx.star(p.x + rnd(-.2, .2), .9, p.z + rnd(-.2, .2), 0x70c0ff, .45, .14); }
  scene.remove(p.o); pickups.splice(pickups.indexOf(p), 1);
}
/* ---------- bạn đồng hành ---------- */
function makeAlly(k, u, i) {
  const D = ALLY[k], bot = !!D.rig, m = bot ? makeUnit(D.rig, null, D.scale) : { root: prop.critter(k), scale: 1 }; if (bot) equip(m, D.gun); else { m.root.scale.setScalar(1.2); m.wing = m.root.wing; }
  const own = u === P, c = TEAM[own ? coop?.c ?? 0 : Math.max(0, u.c)]?.ring ?? 0x7fc4ff, o = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .7, depthWrite: false })); o.scale.setScalar(.36); o.position.y = .03; m.root.add(o); m.foot = o;
  const bar = [0x1a1016, 0x7be07b].map((col, j) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: col, depthTest: false, depthWrite: false, toneMapped: false })); s.center.set(0, .5); s.renderOrder = 6 + j; s.scale.set(.62, j ? .07 : .11, 1); if (!j) s.scale.x = .66; scene.add(s); return s; }); scene.add(m.root);
  return { k, D, model: m, bar, hero: true, id: 0, i, x: u.x + (i ? .8 : -.8), z: u.z + .7, vx: 0, vz: 0, r: .24, aim: u.aim || 0, hp: D.hp, cd: 1, inv: 0, swing: 0, swingMax: .24, melee: bot && !D.shot, far: 0 };
}
function dropAlly(u, q) { scene.remove(q.model.root); for (const s of q.bar) { scene.remove(s); s.material.dispose(); } u.crew.splice(u.crew.indexOf(q), 1); }
function dropCrew(u) { while (u?.crew?.length) dropAlly(u, u.crew[0]); if (u) u.crew = []; }
function setCrew() { dropCrew(P); P.crew = save.prep.crew.map((k, i) => makeAlly(k, P, i)); }
const savers = () => P.crew ?? [], crewCode = () => savers().reduce((a, q, i) => a + (q.k + 1) * 16 ** i, 0);
function crewStep(u, dt) {
  if (u !== P) { const want = [u.crewN & 15, u.crewN >> 4 & 15].filter(n => n && ALLY[n - 1]); u.crew ??= []; if (want.join() !== u.crew.map(q => q.k + 1).join()) { for (const q of u.crew) fx.smoke(q.x, q.z, 3, .6, 0xe8dcd0, .5); dropCrew(u); u.crew = want.map((n, i) => makeAlly(n - 1, u, i)); } }
  for (const q of [...(u.crew ?? [])]) allyStep(u, q, dt);
}
function allyStep(u, q, dt) {
  const own = u === P, D = q.D, help = u.hp <= 0, live = state === 'play'; q.cd -= dt; q.inv = Math.max(0, q.inv - dt); q.swing = Math.max(0, q.swing - dt);
  q.far = dist(q, u) > (help ? 1.1 : 5) ? q.far + dt : 0; if (dist(q, u) > 11 || q.far > 2.5) { q.x = u.x - .6 + q.i * 1.2; q.z = u.z + .5; q.far = 0; fx.smoke(q.x, q.z, 3, .5, 0xe8dcd0, .4); }
  let to = null, foe = null; if (help) { const p = { x: u.x - .65 + q.i * 1.3, z: u.z + .35 }; if (dist(q, p) > .2) to = dist(q, u) > 1 ? u : p; }   // chủ gục thì bỏ hết, chạy tới đứng cạnh
  else { let bd = D.range ?? 5.5; for (const e of enemies) { const d = dist(e, q); if (!e.gone && d < bd && dist(e, u) < 8 && L.sees(q, e)) { bd = d; foe = e; } }
    if (foe) { const near = D.shot ? true : bd < foe.r + .85; q.aim += wrap(ang(q, foe) - q.aim) * Math.min(1, dt * 14); if (!near) to = foe; else if (D.shot && bd < 2.2) to = { x: q.x * 2 - foe.x, z: q.z * 2 - foe.z };
      if (near && q.cd <= 0 && live) { q.cd = D.cd * rnd(.9, 1.15); q.swing = q.swingMax; q.swingSide = -(q.swingSide || 1); q.kick = 1; const dmg = D.dmg * (1 + .12 * deep()); if (D.shot) { shoot({ x: q.x + Math.sin(q.aim) * .4, z: q.z + Math.cos(q.aim) * .4, a: q.aim, speed: 14, shot: D.shot, dmg, r: .18, life: 1.1, w: D.w, c: D.w.col, by: q, ghost: !own }); sfxAt(q, D.snd, own ? .5 : .3, 1.35); } else { fx.star(foe.x, .7, foe.z, 0xfff0d0, 1, .1); if (own) hurt(foe, dmg, ang(q, foe), 2.5, D.fx); } } }
    if (!foe && dist(q, u) > 1.7) to = u; }
  const a = to ? ang(q, to) : 0, v = to ? D.speed * (to === u ? clamp(dist(q, u) / 2.4, help ? 1 : .4, 1.3) : 1) : 0, f = Math.min(1, dt * 9); q.vx += (Math.sin(a) * v - q.vx) * f; q.vz += (Math.cos(a) * v - q.vz) * f; q.x += q.vx * dt; q.z += q.vz * dt; L.push(q); if (v && !foe) q.aim += wrap(Math.atan2(q.vx, q.vz) - q.aim) * f;
  if (!live || !L.floor) return;
  for (const s of [...shots]) if (s.foe && dist(s, q) < q.r + s.r) { kill(s); if (own) hurtAlly(q, s.dmg); if (q.hp <= 0) return; }   // đỡ đạn thay chủ
  if (own && q.inv <= 0) for (const e of enemies) if (e.swing > 0 && dist(e, q) < e.r + (e.d.boss ? 1.6 : 1)) return hurtAlly(q, e.d.boss ? 2 : 1);
}
function hurtAlly(q, n) {
  if (q.inv > 0) return; q.inv = .8; q.hp -= n; q.flash = 1; q.sq = 1; num(q.x, q.z, '-' + n, '#ffb0c0'); sfxAt(q, 'hit', .5, 1.5); if (q.hp > 0) return;
  num(q.x, q.z, `${q.D.name} đã gục`, '#ff9ab0', true); sfxAt(q, 'pop', 1, 1.3); fx.smoke(q.x, q.z, 6, .9, 0xffe0e8, .7); fx.star(q.x, .6, q.z, 0xffc0d0, 2, .2); dropAlly(P, q);
}
// Bạn đồng hành đứng cạnh đủ 3 giây thì truyền 2 máu của nó để cứu bạn
function wake(q) { revive(1); P.ar = P.maxAr; P.calm = 0; ring(P.x, P.z, 0xff9ac0, 2.4, .5); fx.ray(P.x, P.z, 0xffc0d8, 2, 1); say(`${q.D.name} đã cứu bạn`); q.inv = 0; hurtAlly(q, 2); q.inv = 1.5; }
function poseCritter(q, dt) {
  const o = q.model.root, v = Math.hypot(q.vx, q.vz), D = ALLY[q.k], l = q.swing > 0 ? Math.sin(q.swing / q.swingMax * Math.PI) * .35 : 0; q.walk = (q.walk || 0) + v * dt * 2.3; q.sq = Math.max(0, (q.sq || 0) - dt * 4); const idle = v > .4 ? 0 : Math.max(0, Math.sin(time * 3 + q.x * 2)) ** 6 * .08;
  o.position.set(q.x + Math.sin(q.aim) * l, (D.fly ? .62 + Math.sin(time * 4 + q.x) * .07 : Math.abs(Math.sin(q.walk)) * Math.min(1, v / 3) * .24 + idle) + lift(q), q.z + Math.cos(q.aim) * l); o.rotation.y = q.aim; o.rotation.z = v > .4 ? Math.sin(q.walk) * .08 : 0; const s = q.base ??= o.scale.x, k = 1 - q.sq * .3 + idle; o.scale.set(s * (2 - k), s * k, s * (2 - k)); (o.wing ?? []).forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (.25 + Math.sin(time * 55) * .55); });
}
function poseCrew(u, dt) { for (const q of u.crew ?? []) { if (q.D.rig) { poseUnit(q, dt); q.model.root.position.y += lift(q); } else poseCritter(q, dt); const h = q.model.root.position.y + (q.D.rig ? 1.75 : q.D.fly ? 1 : 1.35), show = L.floor > 0 && (u !== P || q.hp > 0) && u === P; for (const s of q.bar) { s.visible = show; s.position.set(q.x - .33, h, q.z); } q.bar[1].position.x += .02; q.bar[1].scale.x = .62 * clamp(q.hp / q.D.hp, 0, 1); q.model.foot.visible = !q.D.fly; } }
/* ---------- đai thuốc: uống, rồi chọi cái lọ rỗng, lọ bay về tay ---------- */
const sip = n => { if (P.mp >= P.maxMp) return false; const v = Math.min(n, P.maxMp - P.mp); P.mp += v; num(P.x, P.z, `+${Math.round(v)} mana`, '#8fd0ff', true); return true; };
// Bình đang cầm trên tay còn thuốc thì uống được một lần, sau đó món vũ khí này là cái bình rỗng
const jarAt = () => WEAPONS[P.guns[P.cur]]?.fill ?? -1, jarOut = u => shots.some(s => s.by === u && s.w?.jar);
function sipJar() {
  const k = jarAt(), B = POTION[k]; if (!B || state !== 'play' || overlay || !L.floor || P.hp <= 0 || jarOut(P)) return; if (B.k) P[B.k] = B.t; else if (!B.use()) { sfx('empty'); num(P.x, P.z, B.full, '#e8e2d4'); return; }
  if (B.short) num(P.x, P.z, B.short, hex(B.col), true); P.guns[P.cur] = B.big ? 'jarB' : 'jarS'; hold(); gulp(P, B); emit('p', k); hudSlow();
}
function gulp(u, B) { sfxAt(u, 'heal', u === P ? 1 : .5); sfxAt(u, 'plunge', u === P ? .6 : .3, 1.4); ring(u.x, u.z, B.col, 1.9, .45); glow(u.x, .9, u.z, B.col, 1, 3.4, .45); spark(u.x, .8, u.z, B.col, 14, 3, .12, 4, .7); }
const BUFK = POTION.filter(B => B.k); let beltKey = '';
$('belt').after(Object.assign(document.createElement('div'), { id: 'bufs' }));
{ const b = document.createElement('button'), m = new Image(), k = document.createElement('b'), t = document.createElement('span'); b.id = 'jar'; m.alt = ''; k.className = 'key'; k.textContent = 'C'; t.textContent = 'Uống'; b.append(m, t, k); b.onpointerdown = e => { e.preventDefault(); sipJar(); }; b.onclick = e => { if (!e.detail) sipJar(); }; $('belt').prepend(b); }
function beltHud() {
  const jar = L.floor && !P.mount && P.hp > 0 ? jarAt() : -1;
  const on = L.floor ? [...BUFK.filter(B => P[B.k] > 0).map(B => [B, Math.ceil(P[B.k]) + 's']), ...(P.bubble > 0 ? [[POTION[8], 'x' + P.bubble]] : [])] : [], key = JSON.stringify([jar, on.map(([B, n]) => B.short + n)]); if (key === beltKey) return; beltKey = key; $('belt').hidden = jar < 0; { const b = $('jar'); b.hidden = jar < 0; if (jar >= 0) { b.firstChild.src = icons['lo' + jar]; b.style.setProperty('--c', hex(POTION[jar].col)); b.title = `Uống ${POTION[jar].name}: ${POTION[jar].d}`; b.setAttribute('aria-label', b.title); } }
  $('bufs').replaceChildren(...on.map(([B, n]) => { const s = document.createElement('span'); s.textContent = `${B.short} ${n}`; s.style.color = hex(B.col); return s; }));
}
// Người bé lại khi uống nước tí hon
function shrink(u, on) { const m = u.model; if (!m) return; const k = on ? .55 : 1; if ((m.small ??= 1) === k) return; m.small += (k - m.small) * .2; if (Math.abs(m.small - k) < .01) m.small = k; m.root.scale.setScalar(m.scale * m.small); }
// Chơi một mình: vào sảnh trước, cổng mở sẵn
function toHall() { startAudio(); finishRun(); firstCard = null; phase = 'open'; overlay = false; blessing = null; newGame(0); arm(); gear(); $('hud').hidden = false; show(null); state = 'play'; hudSlow(); }

/* ========== CHIẾN ĐẤU ========== */
// Giữ nút: vũ khí thường đánh liên tục, vũ khí tụ lực thì nạp dần, thả ra mới đánh
function trigger(dt) {
  if (P.mount) { if (mouse.down && !overlay) mountHit(0); return; }   // đang cưỡi thì cất vũ khí
  if (P.fuse && (P.fuse.t -= dt) <= 0) forge();
  if (P.follow && (P.follow.t -= dt) <= 0) { const f = P.follow; P.follow = null; if (P.hp > 0 && P.rage > 0 && f.id === P.model.gun && P.mp >= WEAPONS[f.id].mana) blow(f.id, f.q, 2); }
  if (P.cd <= 0 && !(P.swing > 0)) grip(); const w = WEAPONS[P.model.gun], on = mouse.down && !overlay; if (!w.charge) { if (on) attack(); return; }
  if (on && P.cd <= 0) { const k = P.charge; P.charge = Math.min(1, k + dt / w.charge * (P.rage > 0 ? 1.4 : 1)); if (k < 1 && P.charge >= 1) { sfx('charged'); fx.star(P.x, .9, P.z, w.col ?? 0xffe0a0, 2.2, .18); ring(P.x, P.z, w.col ?? 0xffe0a0, 1.5, .25); } }
  else if (!on && P.charge > 0) { const q = P.charge; P.charge = 0; attack(q); }
}
function chargeFx(u, k, dt) {                       // hút sáng vào vũ khí khi đang tụ lực
  const w = WEAPONS[u.model.gun]; if (!w?.charge) return; const c = w.col ?? 0xffe0a0, x = u.x + Math.sin(u.aim) * .5, z = u.z + Math.cos(u.aim) * .5; fx.add({ x, y: .9, z, c, s0: .5 + k * 1.1, s1: .4, a: .35 + (k >= 1 ? .3 : 0), life: .07 });
  if (Math.random() < dt * 45) { const a = rnd(0, TAU), d = 1.5; fx.add({ cell: TAIL, flat: 1, x: x + Math.sin(a) * d, y: .8, z: z + Math.cos(a) * d, vx: -Math.sin(a) * 6, vz: -Math.cos(a) * 6, c, rot: a + Math.PI, s0: .13, s1: .04, long: .6, life: .22, a: .9 }); }
}
function attack(q = 1) {
  if (P.cd > 0 || P.pour || P.claw > 0) return; const id = grip(), w = WEAPONS[id]; if (w.jar && jarOut(P)) return; if (id === 'fist') q = 1;
  P.cd = w.cd; P.follow = P.rage > 0 ? { t: gap(w), id, q } : null; blow(id, q, P.rage > 0 ? 1 : 0);
}
// Khi nổi giận mỗi nhịp là hai đòn: tay phải trước, tay trái nối theo sau một khoảng ngắn
const gap = w => clamp(w.cd * .42, .06, .16);
function blow(id, q, hand) {                         // hand: 0 đánh thường, 1 tay phải, 2 tay trái
  const w = WEAPONS[id]; P.mp -= w.mana; P.side = hand ? hand === 2 ? -1 : 1 : -P.side; P.hnd = hand; q = w.charge ? q : w.lob ? clamp(P.aimD, 1.2, 7.5) : w.combo ? P.combo = P.combo % w.combo + 1 : 1; strike(P, id, q);
  if (hand < 2) emit('a', NK.indexOf(id), r2(P.x), r2(P.z), r2(P.aim), P.extra, hand, r2(P.reach), P.side, r2(q));
}
// Một đòn đánh. Đòn của đồng đội chỉ vẽ lại, sát thương do máy của họ tính.
function strike(P, id, q = 1) {
  const w = WEAPONS[id], own = !P.mate, full = w.charge && q >= 1, big = w.combo === q, dmg = (w.charge ? w.dmg + (w.full - w.dmg) * q ** 1.4 : w.dmg) * (big ? 2.2 : 1), arc = full ? TAU : w.arc, two = P.hnd === 2, red = two ? 0xffa820 : 0xff3818; P.spin = full && w.melee; let hx = 0, hz = 0; if (P.hnd) { const h = (two ? -1 : 1) * (w.mouth ? .14 : .36); hx = -Math.cos(P.aim) * h; hz = Math.sin(P.aim) * h; if (L.solid(Math.round(P.x + hx + Math.sin(P.aim) * .7), Math.round(P.z + hz + Math.cos(P.aim) * .7))) hx = hz = 0; } P.hx = hx; P.hz = hz;
  if (w.melee) {
    P.swingSide = P.side; P.swing = P.swingMax = P.hnd ? two ? Math.min(.22, w.cd - gap(w)) : gap(w) * 1.1 : Math.min(.24, w.cd * .8); if (full) P.swing = P.swingMax = P.hnd ? .26 : .36; const R = w.range * P.reach * (full ? 1.25 : 1); if (w.thrust) stab(P, R, P.hnd ? red : w.col ?? 0xcfe4ff, w.thrust, hx, hz); else { slash(P, P.hnd ? R * 1.08 : R, arc, P.side, P.hnd ? red : w.col ?? 0xcfe4ff, P.hnd && !full ? P.side * .46 : 0); if (P.hnd) slash(P, R * .8, arc, P.side, two ? 0xffe060 : 0xff6a30, full ? 0 : P.side * .46); } if (P.hnd) { for (let i = -3; i <= 3; i++) fx.flame(P.x + Math.sin(P.aim + i * .3) * R * .85, .6, P.z + Math.cos(P.aim + i * .3) * R * .85, .65); } if (w.fx === 'burn' && !w.thrust) for (let i = -3; i <= 3; i++) spark(P.x + Math.sin(P.aim + i * .3) * R * .8, .7, P.z + Math.cos(P.aim + i * .3) * R * .8, 0xff9a30, 1, 1.5, .1, 2); if (w.fx === 'burn' && !w.thrust) for (let i = -4; i <= 4; i++) fx.flame(P.x + Math.sin(P.aim + i * .26) * R * .85, .6, P.z + Math.cos(P.aim + i * .26) * R * .85, .7); if (w.col) fx.light(P.x + Math.sin(P.aim) * 1.4, P.z + Math.cos(P.aim) * 1.4, w.col, 14, .2); sfxAt(P, w.thrust ? 'thrust' : w.snd ?? (w.quake || dmg > 8 ? 'swingbig' : 'swing'), own ? 1 : .55, big ? .75 : two ? 1.22 : 1); if (w.wave?.shot === 'moon' && w.wave.col) sfxAt(P, 'moon', own ? .8 : .4); if (w.fx === 'freeze') sfxAt(P, 'ice', .8); if (own) push(P.aim, w.quake || w.dmg > 8 ? .16 : .07);
    let any = false; const inArc = w.thrust ? (o, r) => inLane(P, P.aim, o, R, w.thrust, r) : (o, r) => dist(o, P) < R + r && (Math.abs(wrap(ang(P, o) - P.aim)) < arc / 2 + .15 || dist(o, P) < .8);
    if (own) for (const e of [...enemies]) if (inArc(e, e.r) && L.sees(P, e)) { if (big) { num(e.x, e.z, 'BỐP!', '#bfeaff', true); spark(e.x, 1, e.z, 0x9fdcff, 10, 5, .13, 5); } hurt(e, dmg + (w.bare ? 0 : P.meleeUp), ang(P, e), w.kb * (big ? 1.7 : 1), big || full && w.daze ? 'zap' : w.fx); any = true; }
    for (const s of [...shots]) if (s.foe && inArc(s, .3)) { kill(s); if (w.reflect) shoot({ x: s.x, z: s.z, a: P.aim, speed: 16, shot: 'pebble', dmg: 7, r: .2, w: { kb: 4, col: 0xffd070 }, c: 0xffd070, by: P, ghost: !own }); fx.star(s.x, .8, s.z, 0xffffff, 1.5, .14); fx.burst(s.x, .8, s.z, 0xfff0d0, P.aim, 4, 8, 1.2); sfxAt(s, 'metal', own ? 1 : .5); any = true; }
    if (own) for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && inArc(p, .4)) breakProp(p, dmg);
    if (w.quake || full) { const x = P.x + Math.sin(P.aim) * 1.5, z = P.z + Math.cos(P.aim) * 1.5; ring(x, z, 0xffc070, 2, .3); spark(x, .1, z, 0x8a7a6a, 10, 5, .15, 4); fx.dust(x, z, 5, 1.1); fx.scar(SCORCH, x, z, 1.8, 0x1a1410, 4); sfxAt(P, 'slam', own ? .8 : .4); if (own) shake = .25; }
    if (w.ward) wards(P, w, w.ward, own);
    if (w.wave) { const v = w.wave, n = v.n + P.extra; for (let i = 0; i < n; i++) shoot({ x: P.x + Math.sin(P.aim) * .8, z: P.z + Math.cos(P.aim) * .8, a: P.aim + (i - (n - 1) / 2) * (v.spread || .3), speed: v.speed, shot: v.shot, dmg: v.dmg, r: v.shot === 'moon' ? .7 : .2, life: v.life ?? .6, w: v, by: P, ghost: !own }); }
    if (any && own) { stop = w.quake ? .07 : .035; shake = Math.max(shake, .12); }
  } else if (w.lob || w.beam || w.strum || w.orbit || w.volt) {
    P.kick = P[two ? 'kl' : 'kr'] = 1; const v = own ? 1 : .5; if (w.beam) { P.hum = !P.hum; if (P.hum) sfxAt(P, w.snd, v); beams(P, w, own); } else sfxAt(P, w.snd, v, w.strum ? [1, .8, .9, .67][q - 1] ?? 1 : 1);
    if (w.lob) for (let i = 0, n = 1 + P.extra; i < n; i++) toss(P, w, P.aim + (i - (n - 1) / 2) * .32, q, own); if (w.strum) strum(P, w, big, dmg, own); if (w.volt) lash(P, w, own); if (w.orbit) { wards(P, w, w.n + P.extra, own); fx.light(P.x, P.z, w.col, 22, .3); ring(P.x, P.z, w.col, w.orbit, .3); }
  } else {
    const n = (w.n ?? 1) + P.extra, sp = w.spread ?? .14, g = big && w.gold; P.kick = P[two ? 'kl' : 'kr'] = 1; sfxAt(P, w.snd, own ? 1 : .5, two ? 1.14 : 1); if (big) sfxAt(P, w.gold ? 'get' : w.snd, own ? 1 : .5, .7); if (own) push(P.aim, w.boom ? -.12 : w.cd < .2 ? -.025 : -.06);
    for (let i = 0; i < n; i++) shoot({ x: P.x + hx + Math.sin(P.aim) * .7, z: P.z + hz + Math.cos(P.aim) * .7, a: P.aim + (i - (n - 1) / 2) * sp + rnd(-1, 1) * (w.jitter ?? .02), speed: w.speed + ((w.fast ?? w.speed) - w.speed) * q, shot: g ? g.shot : w.shot, dmg: g ? g.dmg : dmg, r: w.r ?? (w.shot === 'axe' ? .35 : full ? .26 : .16), life: w.life, w: g || w, fx: big && !g ? 'zap' : undefined, big, c: w.tint, by: P, ghost: !own, pierce: full && !w.split, gen: w.charge && !full ? 0 : undefined }); if (full) { if (own) { push(P.aim, -.16); shake = Math.max(shake, .14); } surge(P.x + Math.sin(P.aim) * .8, P.z + Math.cos(P.aim) * .8, .8, w.col ?? 0xffe0a0, .7, .22); }
    { const x = P.x + hx + Math.sin(P.aim) * .95, z = P.z + hz + Math.cos(P.aim) * .95, c = w.col ?? 0xffc070, bow = w.shot === 'arrow'; fx.star(x, .85, z, c, bow ? .6 : w.boom ? 1.7 : 1.1, .08, bow ? .5 : 1); if (!bow) { fx.light(x, z, c, w.boom ? 22 : 9, .12); fx.burst(x, .8, z, c, P.aim, w.cd < .2 ? 1 : 3, 5, .5); } }
  }
}
/* ---------- cách đánh riêng của bản 3 ---------- */
const inLane = (u, a, o, R, w, r = 0) => { const x = o.x - u.x, z = o.z - u.z, f = x * Math.sin(a) + z * Math.cos(a); return f > -.3 && f < R + r && Math.abs(x * Math.cos(a) - z * Math.sin(a)) < w + r; };
const spikeGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, .5, 0, .72, 0, 0, 1, 0, 0, 0, 0, 0, 1, -.5, 0, .72], 3));
function stab(u, R, c, w, hx = 0, hz = 0) {                          // mũi giáo: vệt sáng thẳng, chớp ở đầu mũi
  const s = Math.sin(u.aim), k = Math.cos(u.aim); for (const [col, wd, l, o] of [[c, w * 1.7, 1.05, .8], [0xffffff, w * .6, 1, .85]]) flat(spikeGeo, col, u.x, u.z, .2, (m, q) => { m.position.x = u.x + hx + s * .3; m.position.z = u.z + hz + k * .3; m.rotation.y = u.aim; m.scale.set(wd * (1 - q * .8), 1, R * l * Math.min(1, .55 + q * 3)); m.material.opacity = o * (1 - q * q); }, .8, col === 0xffffff);
  fx.star(u.x + hx + s * R, .8, u.z + hz + k * R, c, 1.3, .12); fx.burst(u.x + hx + s * R * .8, .8, u.z + hz + k * R * .8, c, u.aim, 4, 9, .25);
}
function wards(u, w, n, own) {                       // cầu phép xoay quanh người. Gọi thêm thì làm mới cả vòng
  let l = shots.filter(s => s.orbit && s.by === u); if (w.ward && l.length >= n) n = 0; const max = 6 + (u.extra || 0); for (let i = 0; i < n; i++) { const s = { x: u.x, z: u.z, a: u.aim, speed: 0, shot: 'ward', dmg: w.ward ? 5 : w.dmg, r: .24, w: { kb: 3, col: w.col }, by: u, ghost: !own, orbit: w.orbit, ht: 0, c: w.col }; shoot(s); l.push(s); }
  while (l.length > max) kill(l.shift()); l.forEach((s, i) => { s.k = i / l.length * TAU; s.t = 0; s.life = 5; s.orbit = w.orbit; });
}
function stepWard(s, dt) {
  if (s.t > s.life || !(s.by.hp > 0)) return kill(s); const a = time * 3.6 + s.k, R = s.orbit * Math.min(1, .3 + s.t * 4 + (s.old || 0)); s.old = 1; s.x = s.by.x + Math.sin(a) * R; s.z = s.by.z + Math.cos(a) * R; s.vx = Math.cos(a) * 6; s.vz = -Math.sin(a) * 6; s.o.position.set(s.x, .75, s.z); if ((s.ht -= dt) <= 0) { s.ht = .42; s.hit.clear(); }
  for (const f of [...shots]) if (f.foe && dist(f, s) < .5) { kill(f); fx.star(f.x, .8, f.z, s.w.col, 1.3, .13); sfxAt(f, 'metal', s.ghost ? .3 : .6); }
  for (const e of [...enemies]) if (!phased(e) && !s.hit.has(e) && dist(s, e) < e.r + s.r + .08) { s.hit.add(e); if (!s.ghost) hurt(e, s.dmg, ang(s.by, e), s.w.kb); else fx.star(s.x, .8, s.z, s.w.col, .8, .1); }
}
const rayGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5);
// Đường đi của tia: chạm tường thì gập lại, dài tổng cộng len, dội tối đa n lần. Mỗi đoạn: đầu, cuối, hướng, dài, ô tường chạm phải
function lightPath(x, z, a, len, n) {
  const out = []; let sx = Math.sin(a), sz = Math.cos(a), x0 = x, z0 = z, d = 0, hit = null; const end = () => { out.push({ x: x0, z: z0, x1: x, z1: z, a: Math.atan2(sx, sz), d, hit }); x0 = x; z0 = z; d = 0; hit = null; };
  for (let left = len; left > 0; left -= .06) {
    const nx = x + sx * .06, nz = z + sz * .06, cx = Math.round(nx), cz = Math.round(nz); if (!L.solid(cx, cz)) { x = nx; z = nz; d += .06; continue; }
    hit = [cx, cz]; const bx = L.solid(cx, Math.round(z)), bz = L.solid(Math.round(x), cz); end(); if (out.length > n) return out; if (bx || !bz) sx *= -1; if (bz || !bx) sz *= -1;
  }
  if (d > 0) end(); return out;
}
function beams(u, w, own) {                          // tia sáng: xuyên quái, dừng hoặc dội ở tường
  const n = 1 + u.extra, B = w.bounce ?? 0; for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * .2, trace = () => lightPath(u.x, u.z, u.aim + off, w.beam, B); let path = trace(), at = time; const now = () => { if (at !== time) { at = time; path = trace(); } return path; };
    for (let j = 0; j <= B; j++) for (const [c, wd, o] of [[w.edge ?? 0xff9a10, .6, .4], [w.col, .34, .8], [0xffffff, .12, 1]]) flat(rayGeo, c, u.x, u.z, w.cd + .03, (m, k) => {
      const p = now()[j]; m.visible = !!p; if (!p) return; let x = p.x, z = p.z; if (!j) { const q = Math.min(.6, p.d * .5); x += (u.hx || 0) + Math.sin(p.a) * q; z += (u.hz || 0) + Math.cos(p.a) * q; }
      m.position.x = x; m.position.z = z; m.rotation.y = Math.atan2(p.x1 - x, p.z1 - z); m.scale.set(wd * (1 + Math.sin(time * 50) * .12) * (1 - j * .06), 1, Math.hypot(p.x1 - x, p.z1 - z) + .06); m.material.opacity = o * (k < .75 ? 1 : (1 - k) * 4);
    }, .8, c === 0xffffff);
    const e0 = path.at(-1); fx.light(e0.x1, e0.z1, w.col, 14, .2); fx.star(u.x + Math.sin(u.aim + off) * .8, .85, u.z + Math.cos(u.aim + off) * .8, w.col, 1, .12);
    for (const p of path) { fx.star(p.x1, .8, p.z1, w.col, 1.4, .13); if (p.hit) spark(p.x1, .8, p.z1, w.col, 2, 3, .09, 3, .35); } if (!own) continue;
    const got = new Map(); for (const p of path) {     // mỗi nhịp một con trúng nhiều nhất hai lần
      for (const e of enemies.filter(e => (got.get(e) ?? 0) < 2 && inLane(p, p.a, e, p.d, .2, e.r)).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 5)) { got.set(e, (got.get(e) ?? 0) + 1); hurt(e, w.dmg, p.a, w.kb, w.fx); }
      const c = p.hit && [...L.props.values()].find(q => q.x === p.hit[0] && q.z === p.hit[1]); if (c && c.kind !== 'pillar') breakProp(c, w.dmg);
    }
  }
}
function lash(u, w, own) {                           // roi sét: đánh con gần hướng ngắm nhất rồi nhảy tiếp qua từng con
  const hit = new Set(); let from = { x: u.x + (u.hx || 0) + Math.sin(u.aim) * .7, z: u.z + (u.hz || 0) + Math.cos(u.aim) * .7 }, dmg = w.dmg, n = w.volt + u.extra;
  let e = enemies.filter(e => !phased(e) && dist(e, u) < w.reach + e.r && Math.abs(wrap(ang(u, e) - u.aim)) < .5 && L.sees(u, e)).sort((a, b) => dist(a, u) * (1 + Math.abs(wrap(ang(u, a) - u.aim))) - dist(b, u) * (1 + Math.abs(wrap(ang(u, b) - u.aim))))[0];
  if (!e) { const p = lightPath(u.x, u.z, u.aim, w.reach, 0)[0]; if (p) beam(from.x, .9, from.z, p.x1, .6, p.z1, .06); const c = own && p?.hit && [...L.props.values()].find(q => q.x === p.hit[0] && q.z === p.hit[1]); if (c && c.kind !== 'pillar') breakProp(c, dmg); return; }
  while (e && n-- > 0) { hit.add(e); beam(from.x, .9, from.z, e.x, .9, e.z, .085); if (own) hurt(e, dmg, ang(from, e), w.kb, w.fx); dmg *= .85; from = { x: e.x, z: e.z }; e = enemies.filter(o => !phased(o) && !hit.has(o) && dist(o, from) < 3.8 && L.sees(from, o)).sort((a, b) => dist(a, from) - dist(b, from))[0]; }
}
function coil(s, dt) {                               // cầu sét: cứ một nhịp lại phóng điện vào ba con gần nhất
  if (Math.random() < dt * 30) fx.burst(s.x, .8, s.z, 0xffe860, rnd(0, TAU), 1, 6, 3); if ((s.zt = (s.zt ?? .1) - dt) > 0) return; s.zt = .35;
  for (const e of enemies.filter(e => !phased(e) && dist(e, s) < s.w.tesla + e.r && L.sees(s, e)).sort((a, b) => dist(a, s) - dist(b, s)).slice(0, 3)) { beam(s.x, .8, s.z, e.x, .9, e.z, .05); if (!s.ghost) hurt(e, s.w.tick, ang(s, e), .4, 'jolt'); }
}
function knock(s, e) { const a = ang(e, s); s.bn--; s.hit.clear(); s.hit.add(e); s.dmg = Math.min(s.dmg * (1 + (s.w.grow ?? 0)), s.w.dmg * 2.5); s.vx = Math.sin(a) * s.speed; s.vz = Math.cos(a) * s.speed; sfxAt(s, 'hop', s.ghost ? .3 : .6, 1.4); }   // bóng dội khỏi người quái
function toss(u, w, a, d, own) {                     // bình lửa bay vòng cung tới chỗ ngắm, gặp tường thì rơi trước tường
  let k = .5; while (k < d && !L.solid(Math.round(u.x + Math.sin(a) * (k + .3)), Math.round(u.z + Math.cos(a) * (k + .3)))) k += .15; const o = makeWeapon(w.toss ?? 'flask'), x = u.x + Math.sin(a) * k, z = u.z + Math.cos(a) * k, T = .3 + k * .055; scene.add(o);
  bombs.push({ x0: u.x + (u.hx || 0), z0: u.z + (u.hz || 0), x, z, t: 0, T, o, w, by: u, ghost: !own }); flat(ringGeo, w.col, x, z, T, (m, k) => { m.scale.setScalar(w.boom * (1.2 - k * .2)); m.material.opacity = .25 + k * .4; });
}
const NOTE = ['#ffd27a', '#ff9ac0', '#9fe0ff', '#c8ff9a'];
function strum(u, w, big, dmg, own) {                // sóng âm đẩy quái ra bốn phía
  const R = (w.strum + u.extra * .4) * (big ? 1.45 : 1), c = big ? 0xff9ae0 : w.col; ring(u.x, u.z, c, R, .34); ring(u.x, u.z, 0xffffff, R * .7, .3); surge(u.x, u.z, R * .95, c, big ? 1.1 : .5, .32); fx.light(u.x, u.z, c, big ? 34 : 16, .25);
  for (let i = 0; i < (big ? 6 : 3); i++) { const a = rnd(0, TAU), d = rnd(.6, R * .8); num(u.x + Math.sin(a) * d, u.z + Math.cos(a) * d, pick(['♪', '♫']), pick(NOTE), big); }
  if (big) for (const s of [...shots]) if (s.foe && dist(s, u) < R) { kill(s); fx.star(s.x, .8, s.z, 0xffffff, 1, .12); } if (!own) return; if (big) shake = Math.max(shake, .2);
  for (const e of [...enemies]) if (dist(e, u) < R + e.r && L.sees(u, e)) hurt(e, dmg, ang(u, e), w.kb, big ? 'zap' : undefined); for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && dist(p, u) < R) breakProp(p, dmg);
}
// Đạn tách đôi: hai viên con toả ra hai bên, không trúng lại con vừa trúng
function splitShot(s) { const a = Math.atan2(s.vx, s.vz); fx.star(s.x, .8, s.z, s.w.col, 1.3, .12); for (const k of [-1, 1]) shoot({ x: s.x, z: s.z, a: a + k * .36, speed: s.speed, shot: s.shot, dmg: s.dmg * .62, r: s.r, w: s.w, by: s.by, ghost: s.ghost, gen: s.gen - 1, hit: new Set(s.hit), life: 1.3 }); }
function turnBack(s) { s.back = true; s.hit.clear(); if (s.w.peel) { const v = Math.hypot(s.vx, s.vz) || 1, k = L.solid(Math.round(s.x), Math.round(s.z)) ? .8 : 0; addZone('peel', s.x - s.vx / v * k, s.z - s.vz / v * k); } }   // tới nơi hoặc chạm tường thì vòng về
function hopShot(s) { let b = null, bd = 6.5; for (const e of enemies) { const d = dist(e, s); if (d < bd && !phased(e) && !s.hit.has(e) && L.sees(s, e)) { b = e; bd = d; } } if (!b) return false; const a = ang(s, b); s.hop--; s.t = 0; s.vx = Math.sin(a) * s.speed; s.vz = Math.cos(a) * s.speed; sfxAt(s, 'hop', .7, 1.5); return true; }
function bounceShot(s, dt) {                         // chạm mặt tường nào thì bật lại theo mặt đó
  const ox = s.x - s.vx * dt, oz = s.z - s.vz * dt, cx = Math.round(s.x), cz = Math.round(s.z), p = [...L.props.values()].find(p => p.x === cx && p.z === cz); if (p && p.kind !== 'pillar' && !s.ghost) breakProp(p, s.dmg);
  const bx = L.solid(cx, Math.round(oz)), bz = L.solid(Math.round(ox), cz); if (bx || !bz) s.vx *= -1; if (bz || !bx) s.vz *= -1; s.x = ox; s.z = oz; s.bn--; s.hit.clear(); if (s.w.grow) s.dmg = Math.min(s.dmg * (1 + s.w.grow), s.w.dmg * 2.5); s.o.rotation.y = Math.atan2(s.vx, s.vz); fx.star(s.x, .8, s.z, s.w.col ?? 0xffffff, 1, .1); fx.burst(s.x, .8, s.z, s.w.col ?? 0xffffff, Math.atan2(s.vx, s.vz), 3, 6, .8); sfxAt(s, s.w.bsnd ?? 'metal', s.ghost ? .15 : .35, 1.5);
}
function chain(e, dmg) {                            // điện giật lan sang hai con gần nhất
  for (const o of enemies.filter(o => o !== e && !phased(o) && dist(o, e) < 3.8).sort((p, q) => dist(p, e) - dist(q, e)).slice(0, 2)) { beam(e.x, .9, e.z, o.x, .9, o.z); hurt(o, dmg * .55 * P.elem, ang(e, o), 1, 'jolt'); }
}
function beam(x0, y0, z0, x1, y1, z1, w = .07, bare) {    // tia sét gấp khúc
  const n = 6, m = new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), g = new THREE.Group(); let a = new THREE.Vector3(x0, y0, z0);
  for (let i = 1; i <= n; i++) { const k = i / n, j = i < n ? .28 : 0, b = new THREE.Vector3(x0 + (x1 - x0) * k + rnd(-j, j), y0 + (y1 - y0) * k + rnd(-j, j) * .6, z0 + (z1 - z0) * k + rnd(-j, j)), s = new THREE.Mesh(box(1, 1, 1, .04), m); s.scale.set(w, w, a.distanceTo(b)); s.position.copy(a).lerp(b, .5); s.lookAt(b); g.add(s); a = b; }
  scene.add(g); g.material = m; decals.push({ o: g, t: 0, life: .2, fn: (o, k) => { m.opacity = Math.random() < .3 ? .2 : 1 - k; } }); if (!bare) glow(x1, y1, z1, 0xffe860, .8, 1.8, .18); if (!bare) fx.star(x1, y1, z1, 0xfff4b0, 1.4, .12), fx.light(x1, z1, 0xffe860, 16, .16);
}
function hurt(e, dmg, a, kb, cold) { if (phased(e)) return;
  if (e.dead) return; if (P.bHot > 0) { dmg *= 1.3; cold ??= 'burn'; } if (P.fierce > 0) dmg *= 1.3; const crit = P.shade > 0 || Math.random() < P.crit; if (crit) dmg *= 2; if (e.weak > 0) dmg *= 1.5;
  num(e.x, e.z, Math.round(dmg), crit ? '#ffb02e' : e.weak > 0 ? '#ff9ac0' : '#fff', crit); sfxAt(e, crit ? 'crit' : 'hit', crit ? 1 : clamp(.55 + dmg * .05, .6, 1.1)); if (crit) { stop = Math.max(stop, .045); fx.star(e.x, 1, e.z, 0xffc050, 2.4, .16); push(a, .1); } land(e, dmg, a, kb, cold);
  if (!auth()) emit('d', e.id, r2(dmg), r2(a), kb, FX.indexOf(cold ?? ''), r2(P.elem)); if (cold === 'shock') chain(e, dmg);
}
const HITC = { cold: 0x9fe4ff, freeze: 0x9fe4ff, icy: 0x9fe4ff, burn: 0xffa040, poison: 0xa8f050, shock: 0xffe860, zap: 0xffe860, jolt: 0xffe860, fear: 0xb9a0ff, howl: 0xb9a0ff, weak: 0xff7aa8 };
function land(e, dmg, a, kb, fxk, el = P.elem) {               // máy chủ trừ máu quái, máy khác chỉ vẽ
  if (phased(e) && !e.dead) return;
  e.flash = 1; e.la = a; e.lk = kb; spark(e.x, .8, e.z, e.d.wild ? BODY[e.kind] : ['archer', 'skeleton', 'skelking'].includes(e.kind) ? 0xe8dfc6 : e.kind === 'goblin' ? 0x6fae3a : 0xc03a40, 4, 4); { const c = HITC[fxk] ?? 0xfff0d0, x = e.x - Math.sin(a) * e.r * .6, z = e.z - Math.cos(a) * e.r * .6, k = clamp(.55 + dmg * .06, .6, 1.7); fx.star(x, .9, z, c, k * 1.1, .09); fx.burst(x, .85, z, c, a, k > 1 ? 6 : 3, 9 * k); if (fxk === 'burn') fx.flame(e.x, .8, e.z, .7); } if (fxk === 'shock' || fxk === 'jolt') jolt(e); if (!auth() || e.dead) return; if (e.el === 4) dmg *= .6; if (e.link) { dmg *= .5; glow(e.x, .8, e.z, 0xffa01e, 1, 1.8, .12, .5); } if (guarded(e)) { dmg *= .55; glow(e.x, .8, e.z, 0xffd84a, 1.2, 2, .12, .5); } if (e.bub && e.hp > e.maxHp * .5) { dmg *= .45; glow(e.x, .8, e.z, 0x4aa8ff, 1.4, 2, .12, .5); } e.hp -= dmg;
  const hard = e.d.boss ? .3 : 1; if (fxk === 'cold') e.cold = 1.6 * el; if (fxk === 'burn') { e.burn = Math.max(e.burn, 1.6); e.el8 = el; } if (fxk === 'poison') { e.poison = 5; e.el8 = el; } if (fxk === 'freeze' && Math.random() < .3 * el) e.frozen = 1.8 * hard; if (fxk === 'icy') e.frozen = 2.4 * hard; if (fxk === 'stun' && Math.random() < .35) e.stun = 1 * hard; if (fxk === 'zap') e.stun = 1.3 * hard; if (fxk === 'fear' && !e.d.boss && Math.random() < .4) e.fear = Math.max(e.fear || 0, 2 * el); if (fxk === 'howl' && !e.d.boss) e.fear = Math.max(e.fear || 0, 2.6 * el); if (fxk === 'weak') e.weak = Math.max(e.weak || 0, 4 * (e.d.boss ? .5 : 1) * el); const k = kb / (e.d.boss ? 12 : e.kind === 'thorn' ? 9 : ['brute', 'yeti'].includes(e.kind) ? 2.4 : 1); e.kx += Math.sin(a) * k; e.kz += Math.cos(a) * k;
  if (e.hp <= 0) die(e, a, kb);
}
// Giật điện: quái co giật tại chỗ một nhịp, hơn một giây sau mới giật lại được. Trùm chỉ tóe điện chứ không khựng
function jolt(e) { e.jv = .4; if (time < (e.jn ?? 0)) return; e.jn = time + 1.2; if (auth() && !e.d.boss) e.stun = Math.max(e.stun, .5); fx.star(e.x, 1, e.z, 0xffe860, 1.8, .14); sfxAt(e, 'zap', .3, 1.5); }
function die(e, a = 0, kb = 4) {
  {
    e.dead = true; if (P.hunt?.ids.has(e.id) && time < P.hunt.t) { P.hunt = null; P.rageWait = 0; sfx('ready'); num(P.x, P.z, 'Hồi chiêu!', '#ffd84a', true); ring(P.x, P.z, 0xffd84a, 1.8, .35); } if (e.gone) veil(e, false); if (e.link) { if (auth()) e.link.stun = Math.max(e.link.stun, 1.6); num(e.link.x, e.link.z, 'Đứt xích!', '#ffb84a', true); e.link.link = null; e.link = null; } if (e.kind === 'oldshroom') { marks = marks.filter(m => m.kind !== 9 || dist(m, e) > 1); fx.smoke(e.x, e.z, 5, .9, 0xd8b48c, .5); } if (e.el === 9) addZone('venom', e.x, e.z); if (e.el === 7) drop('mana', e.x, e.z, 8); enemies.splice(enemies.indexOf(e), 1); corpses.push({ model: e.model, t: 0, a, x: e.x, z: e.z, y: 0, k: Math.min(kb, 6), col: BODY[e.kind] ?? 0x8a6a5a, r: e.r, big: e.d.boss, ooze: OOZE.includes(e.kind) }); kills++; P.mp = Math.min(P.maxMp, P.mp + P.leech); drop('coin', e.x, e.z, e.d.gold * (e.el ? 3 : 1)); if (e.d.boss || e.el && Math.random() < .12) drop('seed', e.x, e.z); if (e.d.boss && Math.random() < .5) drop('fert', e.x, e.z); if (auth() && e.kind === 'slime') for (const s of [-1, 1]) { const q = { x: e.x + s * .5, z: e.z, r: .3 }; L.push(q); spawns.push({ kind: 'slimelet', x: r2(q.x), z: r2(q.z), t: .12, el: 0 }); } if (auth() && e.el === 4) volley(e, 0, TAU / 8, 8, 4.6); if (e.kind === 'shroom') addZone('spore', e.x, e.z); if (auth() && e.kind === 'crystal') volley(e, rnd(0, 1), TAU / 6, 6, 5, 'shard'); if (auth() && e.kind === 'lavaslime') mark(e.x, e.z, 1.5, .8, 3); if (auth() && e.kind === 'pumpkin') mark(e.x, e.z, 1.2, .8, 3); drop('mana', e.x, e.z, e.d.boss ? 10 : 2); sfxAt(e, e.d.boss ? 'bigdie' : 'die', 1, clamp(.45 / e.r, .7, 1.35)); fx.burst(e.x, .8, e.z, BODY[e.kind] ?? 0xffffff, a, 6, 10, .9);
    if (!coop && arena && !enemies.length && !spawns.length && arena.waves <= 0) slow = e.d.boss ? .9 : .4;   // con cuối phòng: chậm lại một nhịp
    spark(e.x, .7, e.z, 0x5a4460, 12, 4.5, .16, 4);
    if (e === boss) { boss = null; $('boss').hidden = true; boom(e.x, e.z, 4, e.d.col); quake(e.x, e.z, 4.5, e.d.col); marks = []; dropWalls(); for (const b of bombs) scene.remove(b.o); bombs = []; shake = .7; stop = .14; if (auth()) for (const o of [...enemies]) land(o, 999, 0, 1); spawns = []; for (const s of [...shots]) if (s.foe) kill(s); }
  }
}
// Khiên thánh. t: giây, R: bán kính vòm, mana: mỗi viên đạn, max: trần mana mỗi lần, rest: khiên tắt rồi ít nhất bấy lâu mới dựng lại được
const SHIELD = { t: 4, R: 1.35, mana: 3, max: 60, rest: 4 };
const skillWait = () => P.cls === 4 && !P.sk ? Math.max(P.skillCd, SHIELD.t + SHIELD.rest) : P.skillCd;
function soak(a, n = 0) {                           // a: hướng đòn bay tới, n: mana nhận được
  const g = Math.max(0, Math.min(n, SHIELD.max - P.soaked, P.maxMp - P.mp)), x = P.x - Math.sin(a) * SHIELD.R, z = P.z - Math.cos(a) * SHIELD.R; P.soaked += g; P.mp += g;
  if (g) fx.add({ x, y: .9, z, vx: Math.sin(a) * SHIELD.R / .3, vz: Math.cos(a) * SHIELD.R / .3, c: 0x5ab4ff, s0: .42, s1: .2, life: .3 });
  if (P.clank > 0) return; P.clank = .12; sfx('block', .4, 0, 1.35); fx.star(x, .9, z, 0xffe9a8, 1.4, .12); spark(x, .9, z, 0xffdf8a, 3, 3, .08, 3, .35);
}
function shielded(s) {                              // đạn chạm khiên của mình hoặc của đồng đội thì biến mất
  for (const u of [P, ...mates.values()]) if (u.guard && u.hp > 0 && (u === P || u.sd === L.seed) && dist(s, u) < SHIELD.R + s.r) { if (u === P) soak(Math.atan2(s.vx, s.vz), SHIELD.mana); else fx.star(s.x, .8, s.z, 0xffe9a8, 1, .1); kill(s); return true; }
  return false;
}
function armorBurst(x, z) {                         // Vỡ giáp: quét đạn quanh người. Máy đồng đội cũng gọi nên không tính sát thương ở đây
  for (const s of [...shots]) if (s.foe && Math.hypot(s.x - x, s.z - z) < 3.2) { kill(s); fx.star(s.x, .8, s.z, 0xffffff, 1, .12); }
  ring(x, z, 0xffffff, 3.2, .35); surge(x, z, 2.6, 0xe8eefc, 1, .35); spark(x, .9, z, 0xd4dcea, 26, 7, .17, 5, .7); spark(x, .9, z, 0xffd76a, 8, 5, .12, 5, .6); fx.star(x, 1, z, 0xffffff, 3, .16); fx.light(x, z, 0xe8eeff, 40, .4); sfxAt({ x, z }, 'shatter'); if (near2({ x, z }, 9)) shake = Math.max(shake, .3);
}
const ARMOR_WAIT = 3;   // giây không trúng đòn để hồi 1 giáp, trúng đòn thì đếm lại từ đầu
function hitPlayer(n, a, chill, pierce) {           // pierce: xuyên giáp, trừ thẳng vào máu
  if (P.guard > 0 && P.hp > 0 && state === 'play') return soak(a);
  if (P.safe > 0 || P.dash > 0 || state !== 'play' || P.hp <= 0) return; P.safe = .7; if (chill) { if (P.chill <= 0) num(P.x, P.z, 'Lạnh cóng', '#9fe4ff'); P.chill = 1.6; spark(P.x, .8, P.z, 0xc8f4ff, 8, 3, .12); } if (P.bubble > 0) { P.bubble--; sfx('pop'); sfx('block', .5, 0, 1.5); num(P.x, P.z, P.bubble ? `Bong bóng còn ${P.bubble}` : 'Bong bóng vỡ', '#ffc0f0', true); fx.star(P.x, .9, P.z, 0xffc0f0, 2.4, .16); ring(P.x, P.z, 0xffa8e8, 1.6, .3); return; } P.calm = 0; P.flash = 1; shake = .35; stop = .05; push(a, .22);
  if (P.mount) { P.mount.hp -= n; P.steed.u.flash = 1; sfx('hit'); num(P.x, P.z, '-' + n, '#ffb45a', true); spark(P.x, .7, P.z, 0xd8a060, 8, 4); $('hurt').style.opacity = .3; if (P.mount.hp <= 0) loseMount(a); return; }   // thú đỡ đòn thay
  const had = pierce ? 0 : Math.floor(P.ar), brk = P.cls === 4 && had > 0 && n >= had && P.burstWait <= 0, block = Math.min(had, n); if (brk) n = block;   // đòn làm vỡ giáp không trừ sang máu
  sfx(block === n ? 'block' : 'hurt'); $('hurt').style.opacity = block === n ? .4 : 1; fx.star(P.x, .9, P.z, block === n ? 0xcfe0ff : 0xff5040, 1.8, .14); fx.light(P.x, P.z, block === n ? 0x9fc0ff : 0xff3020, 18, .22); P.ar -= block; P.hp -= n - block; num(P.x, P.z, '-' + n, block === n ? '#c9d2e0' : '#ff5548', true); P.vx += Math.sin(a) * 5; P.vz += Math.cos(a) * 5;
  if (brk) { P.burstWait = 6; P.safe = 1; emit('g', r2(P.x), r2(P.z)); num(P.x, P.z, 'Vỡ giáp!', '#e8eefc', true); armorBurst(P.x, P.z); for (const e of [...enemies]) if (dist(e, P) < 2.6 + e.r) hurt(e, 2, ang(P, e), 9); }
  if (P.hp <= 0 && (coop || savers().length)) { P.hp = 0; P.rev = 0; P.rage = P.guard = P.claw = P.shade = 0; P.salvo = P.lunge = null; mouse.down = false; sfx('down'); say(savers().length ? `${savers()[0].D.name} đang tới cứu!` : 'Bạn đã gục'); }
  else if (P.hp <= 0) fatal(a, 0);
}
function fatal(a, t = .7) { P.hp = 0; if (!t) sfx('down'); corpses.push({ model: P.model, t, a, x: P.x, z: P.z, y: 0, k: t ? 0 : 4, keep: true }); state = 'dying'; setTimeout(() => state === 'dying' && end(false), 1300); }
function hitWho(p, n, a) { if (p.mate) emit('h', p.peer, n, r2(a)); else hitPlayer(n, a); }
function revive(hp) { P.hp = Math.min(hp, P.maxHp); P.rev = 0; P.safe = 2; say('Bạn đã đứng dậy'); sfx('get'); glow(P.x, .8, P.z, 0x7be07b, 1, 3, .5); }
function breakProp(p, dmg) { p.hp -= dmg; spark(p.x, .5, p.z, 0xa8743f, 5, 3, .13); if (p.hp > 0 || p.gone) return; removeProp(p); emit('b', p.i, L.floor); burst(p); if (Math.random() < .3) drop(Math.random() < .5 ? 'coin' : 'mana', p.x, p.z, 2); }
function removeProp(p, quiet) { if (p.gone) return; p.gone = true; L.root.remove(p.o); L.props.delete([...L.props].find(([, v]) => v === p)[0]); if (p.kind === 'crack') unveil(quiet); if (quiet) return; const tomb = p.kind === 'tomb' || p.kind === 'crack'; sfxAt(p, tomb ? 'bone' : 'wood'); spark(p.x, .5, p.z, tomb ? 0x9a9aa4 : 0xa8743f, 14, 4, .2, 4, .7); fx.dust(p.x, p.z, 4, .8);
  if (p.kind === 'tnt') { boom(p.x, p.z, 2.6); if (dist(p, P) < 2.4) hitPlayer(2, ang(p, P)); }
  if (p.kind === 'gas') addZone('gas', p.x, p.z);
  if (p.kind === 'keg4' || p.kind === 'keg8') armKeg(p.x, p.z, p.kind === 'keg4' ? 4 : 8);
  if (tomb && (p.i * 7 + L.seed) % 10 < 6) { drop('coin', p.x, p.z, 6); fx.star(p.x, .8, p.z, 0xffe08a, 1.6, .16); }   // ai trong đội cũng thấy vàng rơi và tự nhặt phần mình
  if (p.kind === 'icekeg') { ring(p.x, p.z, 0x9fe4ff, 2.8, .4); glow(p.x, .7, p.z, 0x9fe4ff, 2, 6, .4); spark(p.x, .5, p.z, 0xc8f4ff, 26, 7, .16, 5, .6); fx.ice(p.x, p.z, 2.6); sfxAt(p, 'freeze'); }
}
// Phần sát thương của thùng, chỉ máy làm vỡ mới tính
function burst(p) {
  if (p.kind === 'tnt') { for (const e of [...enemies]) if (dist(e, p) < 2.6 + e.r) hurt(e, 15, ang(p, e), 9, 'burn'); for (const q of [...L.props.values()]) if (q.kind !== 'pillar' && dist(q, p) < 2.3) breakProp(q, 20); }
  if (p.kind === 'icekeg') for (const e of [...enemies]) if (dist(e, p) < 2.8 + e.r) hurt(e, 3, ang(p, e), 2, 'icy');
}
/* ---------- vùng trên sàn: khí độc và ánh sáng hồi máu ---------- */
const ZONE = { gas: { R: 2.2, t: 5, c: 0x7fd02a }, spore: { R: 1.6, t: 3.6, c: 0xc58ae0 }, heal: { R: 2.7, t: 6, c: 0xffe08a }, blaze: { R: 1.5, t: 2.6, c: 0xff6a18 }, venom: { R: 1.25, t: 3.2, c: 0xb4d41e }, stink: { R: 1.9, t: 3, c: 0xb8c43a }, rain: { R: 2.4, t: 2.5, c: 0x9fe86a }, peel: { R: .42, t: 6, c: 0xffd83a } }, discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const rainGeo = new THREE.CylinderGeometry(.028, .028, .95, 5);
function addZone(kind, x, z) {
  const d = ZONE[kind], o = new THREE.Group(), m = (g, a) => { const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: d.c, transparent: true, opacity: a, depthWrite: false, blending: THREE.NormalBlending })); q.scale.setScalar(d.R); o.add(q); }; m(discGeo, kind === 'heal' ? .16 : .28); m(ringGeo, kind === 'heal' ? .55 : .8);
  if (kind === 'peel') { o.clear(); o.add(model('peel')); const l = zones.filter(z => z.kind === 'peel'); if (l.length > 9) l[0].t = 0; }
  o.position.set(x, .05, z); scene.add(o); zones.push({ kind, x, z, t: d.t, R: d.R, o, tick: kind === 'heal' ? .2 : .5, c: d.c }); if (kind !== 'peel') sfxAt({ x, z }, kind === 'heal' ? 'heal' : kind === 'blaze' ? 'fire' : kind === 'rain' ? 'bow' : 'gas');
}
function stepZones(dt) {
  for (const z of [...zones]) {
    z.t -= dt; if (z.t <= 0) { scene.remove(z.o); zones.splice(zones.indexOf(z), 1); continue; } z.o.scale.setScalar(Math.min(1, z.t * 2)); const inn = dist(z, P) < z.R;
    if (z.kind === 'peel') { const e = enemies.find(e => !e.dead && !(e.stun > 0) && !(FLY[e.kind]) && dist(e, z) < z.R + e.r); if (e) { if (auth()) e.stun = e.d.boss ? .4 : 1.3; num(e.x, e.z, 'Trượt té!', '#ffe04a'); sfxAt(e, 'slip', .9); fx.dust(e.x, e.z, 3, .6); z.t = 0; } continue; }
    if (Math.random() < dt * 26) { const a = rnd(0, TAU), q = Math.sqrt(Math.random()) * z.R; spark(z.x + Math.sin(a) * q, .1, z.z + Math.cos(a) * q, z.kind === 'heal' ? 0xffe9a8 : z.kind === 'spore' ? 0xd8a0f0 : z.kind === 'blaze' ? 0xffa040 : 0x9fe04a, 1, .3, .09, 4, .8); }
    if (z.kind === 'heal') { if (inn && P.hp <= 0 && coop) P.rev = Math.min(1, P.rev + dt / 1.6); if (inn && P.hp > 0 && (z.got ?? 0) < 3 && (z.tick -= dt) <= 0) { z.tick = 1.5; z.got = (z.got ?? 0) + 1; if (P.hp < P.maxHp) { P.hp = Math.min(P.maxHp, P.hp + 1); num(P.x, P.z, '+1 máu', '#7be07b'); } else P.ar = Math.min(P.maxAr, P.ar + 1); } }
    else if (z.kind === 'blaze') { if (auth()) for (const e of enemies) if (dist(e, z) < z.R + e.r) e.burn = Math.max(e.burn, .7); }
    else if (z.kind === 'rain') {
      if ((z.fall = (z.fall ?? 0) - dt) <= 0) { z.fall = .035; const a = rnd(0, TAU), q = Math.sqrt(Math.random()) * z.R; flat(rainGeo, pick([0xeaffd0, 0xb8f07a, 0xffffff]), z.x + Math.sin(a) * q, z.z + Math.cos(a) * q, .24, (m, k) => { m.position.y = 5.2 * (1 - k); m.material.opacity = Math.min(1, k * 5); }, 5, false); if (Math.random() < .3) fx.dust(z.x + Math.sin(a) * q, z.z + Math.cos(a) * q, 1, .35); }
      if ((z.tick -= dt) <= 0) { z.tick = .3; sfxAt(z, 'bow', .35, 1.3); if (z.own) for (const e of [...enemies]) if (dist(e, z) < z.R + e.r) hurt(e, 4 * P.elem, rnd(0, TAU), .3, 'cold'); }
    }
    else if (z.kind === 'stink') { if (auth()) for (const e of enemies) if (dist(e, z) < z.R + e.r) { e.poison = Math.max(e.poison, .8); e.cold = Math.max(e.cold || 0, .4); } }
    else { if (inn && !P.steel && (z.tick -= dt) <= 0) { z.tick = 1.3; hitPlayer(1, ang(z, P)); } if (auth() && z.kind === 'gas') for (const e of enemies) if (dist(e, z) < z.R) e.poison = Math.max(e.poison, .6); }
  }
}
/* ---------- bom ném vòng cung ---------- */
function lob(e, x, z) { emit('m', r2(e.x), r2(e.z), r2(x), r2(z)); lobFx(e.x, e.z, x, z); }
function lobFx(x0, z0, x, z) { const o = makeWeapon('bomb'); scene.add(o); sfxAt({ x: x0, z: z0 }, 'throw'); sfxAt({ x, z }, 'warn', .55); bombs.push({ x0, z0, x, z, t: 0, o }); flat(ringGeo, 0xff3a2a, x, z, 1.1, (m, k) => { m.scale.setScalar(1.7); m.material.opacity = .45 + .4 * Math.sin(k * 40); }); flat(discGeo, 0xff3a2a, x, z, 1.1, (m, k) => { m.scale.setScalar(1.7 * k); m.material.opacity = .3; }, .05); }
function stepBombs(dt) {
  for (const b of [...bombs]) {
    b.t += dt; const k = Math.min(1, b.t / (b.T ?? 1.1)); b.o.position.set(b.x0 + (b.x - b.x0) * k, .8 * (1 - k) + .3 + Math.sin(k * Math.PI) * 2.6, b.z0 + (b.z - b.z0) * k); b.o.rotation.x = b.t * 7; if (!b.w?.toss && Math.random() < .6) fx.flame(b.o.position.x, b.o.position.y + .3, b.o.position.z, .3); if (k < 1) continue;
    scene.remove(b.o); bombs.splice(bombs.indexOf(b), 1); if (b.w) { sfxAt(b, 'shatter', .7); blast({ x: b.x, z: b.z, w: b.w, dmg: b.w.dmg, by: b.by, ghost: b.ghost }); addZone(b.w.zone ?? 'blaze', b.x, b.z); continue; } boom(b.x, b.z, 1.7); if (dist(b, P) < 1.7 + P.r) hitPlayer(1, ang(b, P)); if (auth()) for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && p.kind !== 'crack' && dist(p, b) < 1.7) breakProp(p, 6);
  }
}
/* ---------- bẫy chông: nhú lên báo trước rồi mới đâm ---------- */
function stepSpikes() {
  for (const s of L.spikes) { const c = (time + (s.x + s.z) % 2 * .5) % 3.4, to = c > 2.6 ? 1 : c > 2 ? .22 : 0; s.up += (to - s.up) * .3; s.o.pins.position.y = -.52 * (1 - s.up); if (c > 2.65 && !P.steel && Math.round(P.x) === s.x && Math.round(P.z) === s.z) hitPlayer(1, P.aim + Math.PI); }
}
/* ---------- bẫy riêng của từng khu: chạy khi cổng phòng sập, tắt khi dọn xong. Mỗi máy tự tính người chơi của mình ---------- */
function stepTraps(dt) {
  const ouch = (n, a, chill) => { if (!P.steel) hitPlayer(n, a, chill); };
  for (const t of L.traps) {
    const on = t.room.locked && state === 'play', o = t.o; t.k = clamp(t.k + (on ? dt : -dt) * 1.6, 0, 1); if (on) t.t += dt; const far = dist(t, P); if (t.kind === 'saw') TRAP.saw(t, o, on, far, ouch, dt); else if (on || t.k > 0) TRAP[t.kind](t, o, on, far, ouch, dt);
  }
}
const TRAP = {
  saw(t, o, on, far, ouch, dt) {                     // lâu đài: lưỡi cưa chạy qua lại trên rãnh
    const x = t.x + Math.sin(t.t * t.v / Math.max(1, t.len / 4)) * t.len / 2; o.disc.position.set(x - t.x, -.75 + t.k * .95, 0); o.disc.rotation.z -= dt * 17 * t.k; if (!on) return;
    if (far < 13 && Math.random() < dt * 30) spark(x, .1, t.z, 0xffc060, 1, 3.5, .07, 3, .35); if (t.k > .8 && Math.hypot(P.x - x, P.z - t.z) < .56 + P.r * .7) ouch(1, Math.atan2(P.x - x, P.z - t.z));
    if (far < 8 && Math.abs(Math.cos(t.t * t.v / Math.max(1, t.len / 4))) < .06 && !t.s) { t.s = .4; sfxAt({ x, z: t.z }, 'metal', .3, .7); } t.s = Math.max(0, (t.s || 0) - dt);
  },
  totem(t, o, on) {                                  // mộ cổ: đầu lâu canh mộ, bắn chữ thập xoay dần
    const c = t.t % 2.7; o.head.rotation.y = t.a; o.eye.scale.setScalar(on ? .55 + Math.max(0, c - 1.9) * 1.1 : .3); if (c < (t.c ?? 0) && on) { for (let i = 0; i < 4; i++) foeShot({ x: t.x, z: t.z, r: .8 }, t.a + i * TAU / 4, 5, 'foebone'); sfxAt(t, 'bone', .6); fx.star(t.x, 1.1, t.z, 0x9dff4a, 1.6, .12); fx.light(t.x, t.z, 0x9dff4a, 18, .25); t.a += TAU / 16; } t.c = c;
  },
  snare(t, o, on, far, ouch, dt) {                   // rừng: bẫy kẹp trong cỏ, giẫm vào thì sập sau một nhịp
    if (t.cd > 0) { t.cd -= dt; const k = t.cd > 2.2 ? 1 : t.cd / 2.2; o.jaw.forEach(j => j.rotation.x = 1.25 * k); return; }
    if (t.trip > 0) { t.trip -= dt; o.position.y = rnd(-.02, .03); if (t.trip <= 0) { t.cd = 2.8; o.position.y = 0; sfxAt(t, 'metal', 1, .6); spark(t.x, .3, t.z, 0xe8e0c8, 10, 4, .1, 4); fx.star(t.x, .4, t.z, 0xffffff, 1.6, .1); fx.dust(t.x, t.z, 3, .7); if (far < .66 && P.dash <= 0) { ouch(1, P.aim + Math.PI); if (!P.steel) P.chill = Math.max(P.chill, 1); } } }
    else if (on && far < .62 && P.dash <= 0 && P.hp > 0) { t.trip = .32; sfxAt(t, 'warn', .7, 1.4); flat(ringGeo, 0xff3a2a, t.x, t.z, .32, (m, k) => { m.scale.setScalar(.7); m.material.opacity = 1 - k * .4; }); }
  },
  icicle(t, o, on) { const c = t.t % 4; if (c < (t.c ?? 0) && on) { markFx(t.x, t.z, 1.05, .95, 5, 0, 0, 1, 0); marks.at(-1).trap = true; } t.c = c; },   // hang băng: nhũ băng rơi xuống chỗ sàn nứt
  vent(t, o, on, far, ouch, dt) { gush(t, o, on, far, ouch, dt, 4.2, .85, 1.5); },                                         // núi lửa: khe phun dung nham
  jet(t, o, on, far, ouch, dt) { gush(t, o, on, far, ouch, dt, 3.6, .6, 1); },                                             // điện Hắc Vương: lửa phụt từ ghi sắt
};
function gush(t, o, on, far, ouch, dt, per, R, big) {
  const c = t.t % per, warn = c > per - 1.5 && c < per - .75, fire = on && c >= per - .75; o.hot.material.color.setHex(fire ? 0xffb040 : warn && Math.sin(t.t * 30) > 0 ? 0xff5a18 : big > 1 ? 0x5a1406 : 0x3a0c06); if (!on) return;
  if (warn && far < 14) { if (!t.w) { t.w = true; if (far < 9) sfxAt(t, 'warn', .5, .8); flat(ringGeo, 0xe01818, t.x, t.z, .75, (m, k) => { m.scale.setScalar(R + .1); m.material.opacity = .4 + .5 * k; }, .06, false); } if (Math.random() < dt * 20) spark(t.x + rnd(-.3, .3), .1, t.z + rnd(-.3, .3), 0xff8a30, 1, .6, .1, 4, .5); }
  if (fire) { if (t.w) { t.w = false; sfxAt(t, 'fire', .8); if (far < 15) { fx.light(t.x, t.z, 0xff7a20, 26 * big, .7); surge(t.x, t.z, R * 1.5, 0xff8a30, 1 * big, .3); fx.ray(t.x, t.z, 0xff7a20, 1.1 * big, .7); } } if (far < 15) { for (let i = 0; i < 2; i++) fx.add({ dim: i, cell: i ? 1 : 0, x: t.x + rnd(-.2, .2), y: .2, z: t.z + rnd(-.2, .2), vy: rnd(3, 6) * big ** .5, vx: rnd(-.5, .5), vz: rnd(-.5, .5), c: i ? 0xff6a14 : 0xffb040, s0: .55 * big, s1: .15, rot: rnd(0, 6), a: .85, life: rnd(.25, .45) }); if (big > 1 && Math.random() < .3) spark(t.x, .5, t.z, 0xffa040, 1, 3, .15, 7, .8); } if (far < R + P.r * .5) ouch(1, ang(t, P)); }
}
/* ---------- trạng thái của quái, máy chủ tính. Trả về false nếu quái không hành động được ---------- */
function status(e, dt) {
  for (const k of ['burn', 'poison', 'stun', 'frozen', 'fear', 'weak']) e[k] = Math.max(0, (e[k] || 0) - dt);
  if (phased(e)) e.burn = e.poison = 0; if (e.burn > 0 || e.poison > 0) { if ((e.dot -= dt) <= 0) { e.dot = .5; const d = ((e.burn > 0 ? 1.6 : 0) + (e.poison > 0 ? .9 : 0)) * (e.el8 ?? 1); e.hp -= d; num(e.x, e.z, Math.max(1, Math.round(d)), e.burn > 0 ? '#ff9a4a' : '#9fe04a'); if (e.hp <= 0) { die(e, e.la, 2); return false; } } }
  if (e.stun <= 0 && e.frozen <= 0 || e.jump) return true;
  if (!e.d.boss) { e.act = 'idle'; e.wait = Math.max(e.wait, .3); } e.wind = 0; e.vx = e.vz = 0; e.kx *= Math.exp(-dt * 8); e.kz *= Math.exp(-dt * 8); e.x += e.kx * dt; e.z += e.kz * dt; L.push(e); return false;
}
function kill(s) { const i = shots.indexOf(s); if (i >= 0) { shots.splice(i, 1); if (s.o.isMesh) { scene.remove(s.o); if (s.shot === 'rainbow') bows.push(s.o); } else fx.release(s.o); } }
// Nổ văng bẩn: vệt nâu trên sàn, mảnh nâu, khói xanh bốc mùi
const DIRTY = { poo: [0x5a3414, 0x7d4a22, 0xa87038, 0x8a5a2a, 0xb07a3a], durian: [0x8a8420, 0xf0dc60, 0xa8b440, 0xc8b840, 0xd8d050], melon: [0xb82a34, 0xff5a5a, 0x3f9a3a, 0xff8a8a, 0xff6a6a] };
function mess(x, z, R, k) {
  const [c1, c2, c3, c4, c5] = DIRTY[k];
  fx.scar(SPLAT, x, z, R * 2.1, c1, 8); for (let i = 0, n = Math.round(R * 2); i < n; i++) { const a = rnd(0, TAU), d = R * rnd(.8, 1.25); fx.scar(SPLAT, x + Math.sin(a) * d, z + Math.cos(a) * d, R * rnd(.3, .55), c1, 7); }
  spark(x, .5, z, c2, Math.round(9 + R * 6), R * 3.2, .12 + R * .05, 6, .7); spark(x, .6, z, c3, 7, R * 2.4, .13, 5, .6); fx.smoke(x, z, Math.round(3 + R * 2), R * .85, c4, .7, .5); fx.smoke(x, z, Math.round(2 + R * 2), R * .7, 0x9ac04a, .5, .9); ring(x, z, 0xd8a048, R, .3); fx.star(x, .8, z, 0xffe0a0, R * 1.5, .1); fx.light(x, z, 0xc89040, 10 + R * 6, .25);
  if (R > 2) { surge(x, z, R, c5, 1.1, .4); if (near2({ x, z })) shake = Math.max(shake, .34); } sfxAt({ x, z }, 'splat', R > 2 ? 1.2 : .9, R > 2 ? .72 : R < 1.4 ? 1.25 : 1);
}
function blast(s) { const R = s.w.boom, v = s.w.pop; if (s.w.mess) mess(s.x, s.z, R, s.w.mess); else boom(s.x, s.z, R, s.w.col); if (v) for (let i = 0; i < v.n; i++) shoot({ x: s.x, z: s.z, a: (i + .5) / v.n * TAU, speed: v.speed, shot: v.shot, dmg: v.dmg, r: .18, life: v.life, w: v, by: s.by, ghost: s.ghost, hit: new Set(enemies.filter(e => dist(e, s) < R * .6 + e.r)) }); if (s.ghost) return;   // con đứng giữa đã ăn cú nổ, mảnh văng dành cho con xung quanh
  for (const e of [...enemies]) if (dist(e, s) < R + e.r) hurt(e, s.dmg, ang(s, e), s.w.kb, s.w.fx); for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && dist(p, s) < R) breakProp(p, s.dmg); }
// Một loạt n viên, góc đầu a, cách nhau step. Gửi cả loạt trong một tin để nhẹ mạng.
const FOE = ['orb', 'bolt', 'foebone', 'thorn', 'shard', 'ember'];
function volley(e, a, step, n, speed, shot = 'orb') { speed = r2(speed * (1 + deep() * .04)); emit('v', e.id, r2(e.x), r2(e.z), r3(a), r3(step), n, speed, Math.max(0, FOE.indexOf(shot))); volleyFx(e, a, step, n, speed, shot); }
function volleyFx(e, a, step, n, speed, shot, at = e) { for (let i = 0; i < n; i++) foeShot({ x: at.x, z: at.z, r: e.r }, a + i * step, speed, shot, 1 + bite(e)); e.kick = 1; if (e.d?.boss && e.melee && n > 3) e.swing = e.swingMax = .25; sfxAt(e, { bolt: 'foebow', thorn: 'foebow', foebone: 'bone', shard: 'ice', ember: 'fire' }[shot] ?? 'orb', shot === 'ember' && n < 4 ? .45 : 1); fx.star(e.x + Math.sin(e.aim) * e.r, 1, e.z + Math.cos(e.aim) * e.r, 0xff5070, 1.1, .1); if (e.kind === 'mage') glow(e.x, 1, e.z, 0xc45cff, 1, 2.6, .25); if (e.d?.boss) muzzle(e, a, step, n, shot); }
function muzzle(e, a, step, n, shot) {               // trùm bắn: chớp sáng, sóng đẩy, lửa phụt theo hướng bắn
  const c = e.d.col, wide = step * n > 5, y = 1.1, X = e.x + Math.sin(e.aim) * e.r, Z = e.z + Math.cos(e.aim) * e.r; e.puff = (e.puff || 0) + 1; if (n > 3 || e.puff % 4 === 0) { fx.light(X, Z, c, wide ? 40 : 26, .22); fx.star(X, y, Z, c, wide ? 3 : 2.2, .13); }
  if (wide) { surge(e.x, e.z, e.r * 2.6, c, 1, .3); ring(e.x, e.z, c, e.r * 3, .3); if (near2(e, 12)) shake = Math.max(shake, .17); } else if (n > 3 && near2(e, 12)) shake = Math.max(shake, .11);
  for (let i = 0; i < n; i++) { const q = a + i * step; fx.burst(e.x + Math.sin(q) * e.r, .8, e.z + Math.cos(q) * e.r, c, q, 1, 11, .1); }
  if (shot === 'ember' && !wide) for (let i = 0; i < 5; i++) { const q = e.aim + rnd(-.3, .3), v = rnd(6, 11); fx.add({ dim: i % 2, cell: i % 2 ? 1 : 0, x: X, y: .9, z: Z, vx: Math.sin(q) * v, vz: Math.cos(q) * v, vy: rnd(-.3, .8), drag: 1.4, c: i % 2 ? 0xff6a18 : 0xffb040, s0: .4, s1: rnd(1, 1.7), rot: rnd(0, 6), a: .75, life: rnd(.3, .5) }); }
}
function chop(e, range, arc, color, t) { chopFx(e, range, arc, color, t); emit('s', e.id, range, arc, color, t); }
function chopFx(e, range, arc, color, t) {
  e.swing = e.swingMax = t; slash(e, range, arc, 1, color); sfxAt(e, range > 3 ? 'swingbig' : 'swing', .8); if (!e.d?.boss) return;
  slash(e, range * .72, arc * .9, 1, 0xffffff); const n = Math.round(7 * range / 3); for (let i = 0; i <= n; i++) { const k = i / n, a = e.aim + (k - .5) * arc, x = e.x + Math.sin(a) * range * .88, z = e.z + Math.cos(a) * range * .88; soul(e, x, rnd(.3, 1), z, .9); fx.burst(x, .7, z, color, a, 2, 12, .3); if (i % 2) spark(x, .2, z, DIRT[L.theme.wild] ?? 0x8d847a, 2, 4, .16, 4); }
  const x = e.x + Math.sin(e.aim) * range * .7, z = e.z + Math.cos(e.aim) * range * .7; crack(x, z, range * .42, color, 3.5); fx.light(x, z, color, 46, .3); fx.dust(x, z, 5, 1.2); if (near2(e, 12)) { shake = Math.max(shake, .36); push(e.aim, .2); zoom = Math.max(zoom, .5); }
}
function thud(e, size, color) { ring(e.x, e.z, color, size, .35); if (dist(e, P) < 14) shake = Math.max(shake, size > 2 ? .45 : .2); if (color === 0x5fe08a) { sfxAt(e, 'heal', .5); fx.light(e.x, e.z, color, 18, .5); return; } sfxAt(e, 'slam', size > 2 ? 1 : .6); if (e.d?.boss) return quake(e.x, e.z, size, color); fx.dust(e.x, e.z, size > 2 ? 8 : 4, size * .8); if (size > 2) { fx.scar(SCORCH, e.x, e.z, size * 1.7, 0x1a120e, 6); fx.light(e.x, e.z, color, 34, .3); } }
const bump = (e, size, color) => { thud(e, size, color); emit('u', e.id, size, color); };
function target(e) { let b = null, bd = 1e9; for (const p of standing()) { const d = dist(e, p) * (e.tar === p ? .7 : 1); if (d < bd) { b = p; bd = d; } } return e.tar = b ?? P; }
const foeShot = (e, a, speed, shot = 'orb', dmg = 1) => shoot({ x: e.x + Math.sin(a) * e.r, z: e.z + Math.cos(a) * e.r, a, speed, shot, dmg, r: .17, foe: true, life: 4 });

/* ========== QUÁI ========== */
function think(e, dt) {
  const P = target(e);
  const d = dist(e, P), a = ang(e, P), sees = L.sees(e, P), slow = (e.cold > 0 || e.poison > 0 ? .5 : 1) * (e.el === 2 ? 1.4 : 1); e.cold -= dt; e.at += dt * slow; e.wait -= dt * slow * hard('pace'); let mx = 0, mz = 0, sp = e.d.speed * slow * (1 + deep() * .03);
  const chase = () => { const t = sees ? [P.x - e.x, P.z - e.z] : L.path(e); if (t) { const l = Math.hypot(...t) || 1; mx = t[0] / l; mz = t[1] / l; } }, go = s => { e.act = s; e.at = 0; }, turn = k => e.aim += wrap(a - e.aim) * Math.min(1, dt * k);
  const kite = (lo, hi) => { if (!sees || d > hi) chase(); else if (d < lo) { mx = -Math.sin(a); mz = -Math.cos(a); } else { mx = Math.cos(a) * e.orbit * .6; mz = -Math.sin(a) * e.orbit * .6; if (Math.random() < dt * .5) e.orbit *= -1; } };
  e.wind = 0;
  if (e.fear > 0 && !e.d.boss) { e.act = 'idle'; e.at = 0; e.wait = Math.max(e.wait, .35); mx = -Math.sin(a); mz = -Math.cos(a); sp = e.kind === 'thorn' ? 0 : Math.max(sp, 3) * 1.2; e.aim += wrap(a + Math.PI - e.aim) * Math.min(1, dt * 9); }   // sợ thì quay lưng chạy, không đánh
  else if (e.el === 11) {                            // cóc: nhảy lại gần, ngồi phình ba giây rồi phun
    if (e.act === 'idle') { const t = sees ? null : L.path(e), q = t ? Math.atan2(t[0], t[1]) : a; e.aim += wrap(q - e.aim) * Math.min(1, dt * 7); if (e.wait <= 0 && d < 9 && sees) { go('wind'); sfxAt(e, 'windup', .7, .6); } else if (e.at > .7) { go('hop'); e.done = false; sfxAt(e, 'hop', 1, .7); } }
    else if (e.act === 'hop') { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 5.5 * slow; if (!e.done && d < e.r + P.r + .12) { e.done = true; hitWho(P, 1, a); } if (e.at > .42) go('idle'); }
    else if (e.act === 'wind') { turn(3); e.wind = Math.min(e.at / 3, 1); if (e.at > 3) { go('spew'); e.n = 0; } }
    else if (e.at > e.n * .12) { e.kick = 1; volley(e, e.n * .27, TAU / 10, 10, 4 + e.n % 3 * .9); if (++e.n > 8) { go('idle'); e.wait = rnd(3.5, 5); } }
  } else if (e.kind === 'oldshroom') {                // nấm già: phình to thật lâu, khóa hướng rồi bắn một tia
    if (e.act === 'idle') { turn(4); kite(5, 9); if (e.wait <= 0 && sees && d < 11) { go('wind'); sfxAt(e, 'windup', .7, .75); } }
    else if (e.act === 'wind') { turn(8); e.wind = Math.min(e.at / 2.6, .85); if (e.at > 2.2) { if (!sees) { go('idle'); e.wait = .8; } else { go('lock'); const x = Math.sin(e.aim), z = Math.cos(e.aim); let l = .5; while (l < 13 && !L.solid(Math.round(e.x + x * l), Math.round(e.z + z * l))) l += .25; mark(e.x, e.z, .34, .5, 9, x * l, z * l); } } }
    else { e.wind = Math.min(1, .85 + e.at * .4); if (e.at > .52) { e.kick = 1; go('idle'); e.wait = rnd(2.2, 3.2); } }
  }
  else if (e.d.ghost) {                               // ma: ẩn thì lảng vảng, hiện hình mới ra đòn và mới bị thương
    if (e.act === 'idle') { turn(6); if (!e.on) { if (e.at > (e.kind === 'ghost' ? 1.3 : 1.5)) { e.on = 1; e.at = 0; e.span = rnd(1.9, 2.8); } } else { kite(2.4, e.kind === 'ghost' ? 3.6 : 6); if (e.at > e.span) e.wind = clamp((e.at - e.span) / .7, .05, 1); if (e.at > e.span + .7) { e.on = 0; go(sees && d < 8 ? 'wind' : 'idle'); } } }
    else if (e.act === 'wind') { turn(8); e.wind = Math.min(e.at / .5, 1); if (e.at > .55) { e.done = false; if (e.kind === 'ghost') { go('pounce'); sfxAt(e, 'dash', .7, 1.4); } else { volley(e, a - .5, .25, 5, 5.6); go('idle'); } } }
    else { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 9.5 * slow; if (!e.done && d < e.r + P.r + .25) { e.done = true; hitWho(P, 1 + bite(e), a); } if (e.at > .42) go('idle'); }
  }
  else if (e.kind === 'goblin' || e.kind === 'skeleton' || e.kind === 'pumpkin') {
    if (e.act === 'idle') { turn(10); chase(); if (d < 1.7 && e.wait <= 0) go('wind'); }
    else if (e.act === 'wind') { turn(5); e.wind = Math.min(e.at / .4, 1); if (e.at > .42) { go('hit'); chop(e, 1.55, 1.9, 0xff8060, .2); e.done = false; } }
    else { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 7 * slow; if (!e.done && d < 1.45 && Math.abs(wrap(a - e.aim)) < 1.1) { e.done = true; hitWho(P, 1 + bite(e), a); } if (e.at > .18) { go('idle'); e.wait = rnd(.6, 1.1); } }
  } else if (e.kind === 'archer') {
    if (e.act === 'idle') { turn(8); kite(4, 7.5); if (e.wait <= 0 && sees) go('wind'); }
    else { if (e.at < .4) turn(9); e.wind = Math.min(e.at / .6, 1); if (e.at > .62) { const n = L.lv > 1 ? 3 : 1; volley(e, e.aim - (n - 1) * .11, .22, n, 9.5, 'bolt'); go('idle'); e.wait = rnd(1.2, 2.2); } }
  } else if (e.kind === 'mage') {
    if (e.act === 'idle') { turn(6); kite(4.5, 8); if (e.wait <= 0 && sees) { go('wind'); e.type = pick([0, 1]); } }
    else { e.wind = Math.min(e.at / .8, 1); if (e.at > .8) { if (e.type) volley(e, 0, TAU / 12, 12, 4.6); else volley(e, a - .4, .2, 5, 6); go('idle'); e.wait = rnd(1.8, 2.8); } }
  } else if (e.kind === 'brute') {
    if (e.act === 'idle') { turn(6); chase(); if (e.wait <= 0 && d < 7 && sees) go('wind'); }
    else if (e.act === 'wind') { if (e.at < .5) turn(8); e.wind = Math.min(e.at / .7, 1); if (e.at > .75) { go('charge'); e.done = false; sfxAt(e, 'dash'); } }
    else { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 11 * slow; if (!e.done && d < e.r + .75) { e.done = true; chop(e, 1.6, 1.8, 0xff8060, .22); hitWho(P, 2 + bite(e), a); } if (e.at > .65 || e.bump && e.at > .08) { if (e.bump) bump(e, 1.6, 0xffc070); go('idle'); e.wait = rnd(1.3, 2.2); } }
  } else if (['slime', 'slimelet', 'lavaslime'].includes(e.kind)) {
    if (e.act === 'idle') { const t = sees ? null : L.path(e), q = t ? Math.atan2(t[0], t[1]) : a; e.aim += wrap(q - e.aim) * Math.min(1, dt * 7); if (e.wait < .25) e.wind = clamp(1 - e.wait * 4, 0, 1); if (e.wait <= 0) { go('hop'); e.done = false; sfxAt(e, 'hop'); } }
    else { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 7 * slow; if (!e.done && d < e.r + P.r + .12) { e.done = true; hitWho(P, 1 + bite(e), a); } if (e.at > .42) { if (e.kind === 'lavaslime') mark(e.x, e.z, .85, .65, 3); go('idle'); e.wait = rnd(.4, .9) + (e.kind === 'lavaslime' ? .8 : 0); } }
  } else if (e.kind === 'bomber') {
    if (e.act === 'idle') { turn(7); kite(4.5, 7.5); if (e.wait <= 0 && d < 9 && sees) go('wind'); }
    else { turn(6); e.wind = Math.min(e.at / .6, 1); if (e.at > .65) { e.kick = 1; lob(e, clamp(P.x + P.vx * .5, arena ? arena.cx - arena.hw : 0, arena ? arena.cx + arena.hw : 999), clamp(P.z + P.vz * .5, arena ? arena.cz - arena.hh : 0, arena ? arena.cz + arena.hh : 999)); go('idle'); e.wait = rnd(2, 3); } }
  } else if (e.kind === 'shaman') {
    if (e.act === 'idle') { turn(6); kite(5.5, 9); if (e.wait <= 0) { e.type = enemies.some(o => o !== e && o.hp < o.maxHp * .8 && dist(o, e) < 7); if (e.type || sees) go('wind'); } }
    else { e.wind = Math.min(e.at / .7, 1); if (e.at > .75) { if (e.type) { for (const o of enemies) if (o !== e && dist(o, e) < 7) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o.d.boss ? .02 : .28)); thud(e, 1.9, 0x5fe08a); emit('u', e.id, 1.9, 0x5fe08a); } else volley(e, a - .18, .18, 3, 6.5); go('idle'); e.wait = rnd(2, 3); } }
  } else if (e.kind === 'wolf') {                     // lượn quanh rồi vồ
    if (e.act === 'idle') { turn(9); kite(2.8, 4.6); if (e.wait <= 0 && d < 5.2 && sees) go('wind'); }
    else if (e.act === 'wind') { turn(e.at < .3 ? 9 : 2); e.wind = Math.min(e.at / .4, 1); if (e.at > .44) { go('pounce'); e.done = false; e.swing = e.swingMax = .35; sfxAt(e, 'dash', .8, 1.2); } }
    else { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 13 * slow; if (!e.done && d < e.r + P.r + .3) { e.done = true; hitWho(P, 1 + bite(e), a); } if (e.at > .36) { go('idle'); e.wait = rnd(.7, 1.5); e.orbit *= -1; } }
  } else if (e.kind === 'shroom') {                   // đi chậm, tỏa bào tử; chết để lại đám bào tử
    if (e.act === 'idle') { turn(5); if (d > 1.6) chase(); if (e.wait <= 0 && d < 7 && sees) go('wind'); }
    else { e.wind = Math.min(e.at / .7, 1); if (e.at > .75) { if (d < 2.6) mark(e.x, e.z, 1.7, .5, 4); else volley(e, e.aim, TAU / 8, 8, 3.8); go('idle'); e.wait = rnd(2, 3); } }
  } else if (e.kind === 'thorn') {                    // đứng yên: bắn gai hoặc đâm rễ dưới đất
    if (e.act === 'idle') { turn(5); if (e.wait <= 0 && d < 11 && sees) { go('wind'); e.type = d < 6 && Math.random() < .55; } }
    else { if (e.at < .5) turn(7); e.wind = Math.min(e.at / .6, 1); if (e.at > .65) { const x = Math.sin(e.aim), z = Math.cos(e.aim); if (e.type) mark(e.x + x * 1.2, e.z + z * 1.2, .7, .5, 1, x, z, 7, .07); else volley(e, e.aim - .2, .2, 3, 8, 'thorn'); go('idle'); e.wait = rnd(1.3, 2.2); } }
  } else if (e.kind === 'bat') {                      // bay nhanh, lúc bổ nhào lúc phun băng
    if (e.act === 'idle') { turn(8); kite(3, 5.8); mx += Math.sin(time * 4 + e.id) * .5; mz += Math.cos(time * 3.3 + e.id) * .5; if (e.wait <= 0 && d < 7.5 && sees) { go('wind'); e.type = Math.random() < .5; } }
    else if (e.act === 'wind') { turn(e.at < .28 ? 9 : 2); e.wind = Math.min(e.at / .4, 1); if (e.at > .42) { if (e.type) { volley(e, a - .13, .26, 2, 7.5, 'shard'); go('idle'); e.wait = rnd(1.2, 2.2); } else { go('swoop'); e.done = false; sfxAt(e, 'dash', .7, 1.35); } } }
    else { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 11 * slow; if (!e.done && d < e.r + P.r + .2) { e.done = true; hitWho(P, 1 + bite(e), a); } if (e.at > .5) { go('idle'); e.wait = rnd(1, 1.9); } }
  } else if (e.kind === 'crystal') {
    if (e.act === 'idle') { turn(6); kite(4.2, 8); if (e.wait <= 0 && sees) { go('wind'); e.type = Math.random() < .5; e.n = 0; } }
    else { turn(4); e.wind = Math.min(e.at / .75, 1); if (e.at > .8 + e.n * .22) { if (e.type) volley(e, 0, TAU / 11, 11, 4.4, 'shard'); else volley(e, a, 0, 1, 8.5, 'shard'); if (e.type || ++e.n > 2) { go('idle'); e.wait = rnd(1.8, 2.8); } } }
  } else if (e.kind === 'yeti') {                     // gần thì đập đất, xa thì gọi băng rơi
    if (e.act === 'idle') { turn(6); chase(); if (e.wait <= 0 && sees && d < 9) { go('wind'); e.type = d < 2.9; e.done = false; if (e.type) mark(e.x, e.z, 2.2, .7, 7); } }
    else { e.wind = Math.min(e.at / .65, 1); if (e.at > .7) { e.swing = e.swingMax = .3; if (e.type) thud(e, 1.6, 0x9fe4ff); else for (let i = 0; i < 3; i++) mark(P.x + P.vx * .35 * i + rnd(-.5, .5), P.z + P.vz * .35 * i + rnd(-.5, .5), 1.05, .7 + i * .18, 5); go('idle'); e.wait = rnd(1.5, 2.4); } }
  } else if (e.kind === 'imp') {                      // ném lửa rồi né sang bên
    if (e.act === 'idle') { turn(9); kite(3.6, 6.6); if (e.wait <= 0 && sees && d < 9) go('wind'); }
    else if (e.act === 'wind') { turn(8); e.wind = Math.min(e.at / .45, 1); if (e.at > .5) { e.swing = e.swingMax = .2; volley(e, a - .16, .16, 3, 7.6, 'ember'); go('dodge'); e.orbit = pick([-1, 1]); sfxAt(e, 'dash', .4, 1.4); } }
    else { mx = Math.cos(a) * e.orbit; mz = -Math.sin(a) * e.orbit; sp = 9 * slow; if (e.at > .28) { go('idle'); e.wait = rnd(1.8, 3); } }
  } else if (e.kind === 'salam') {                    // bò tới gần rồi phun lửa, quay chậm nên lách được
    if (e.act === 'idle') { turn(6); if (d > 2.4) chase(); if (e.wait <= 0 && sees && d < 4.8) go('wind'); }
    else if (e.act === 'wind') { turn(5); e.wind = Math.min(e.at / .6, 1); if (e.at > .65) { go('breath'); e.n = 0; } }
    else { turn(1.5); if (e.at > e.n * .16) { volley(e, e.aim - .22 + (e.n % 2) * .12, .3, 2, 7, 'ember'); e.n++; } if (e.n > 4) { go('idle'); e.wait = rnd(2.4, 3.4); } }
  } else if (e.kind === 'golem') {                    // gần thì đập đất, xa thì đập cho sàn nứt chạy dài
    if (e.act === 'idle') { turn(5); chase(); if (e.wait <= 0 && sees && d < 8) { go('wind'); e.type = d < 2.8; const x = Math.sin(a), z = Math.cos(a); if (e.type) mark(e.x + x * 1.1, e.z + z * 1.1, 1.9, .75, 0); } }
    else { if (!e.type && e.at < .5) turn(6); e.wind = Math.min(e.at / .7, 1); if (e.at > .75) { e.swing = e.swingMax = .35; bump(e, 1.4, 0x9fe8ff); if (!e.type) { const x = Math.sin(e.aim), z = Math.cos(e.aim); mark(e.x + x * 1.3, e.z + z * 1.3, .8, .4, 0, x * 1.15, z * 1.15, 7, .08); } go('idle'); e.wait = rnd(1.6, 2.5); } }
  } else if (e.kind === 'golemhorse') {               // lao thẳng, đâm vào tường thì choáng
    if (e.act === 'idle') { turn(6); kite(3.6, 7.5); if (e.wait <= 0 && sees && d < 9.5) go('wind'); }
    else if (e.act === 'wind') { if (e.at < .55) turn(8); e.wind = Math.min(e.at / .7, 1); if (Math.random() < dt * 12) fx.dust(e.x, e.z, 1, .5); if (e.at > .75) { go('charge'); e.done = false; sfxAt(e, 'dash'); } }
    else { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = 13 * slow; if (!e.done && d < e.r + P.r + .4) { e.done = true; hitWho(P, 2 + bite(e), a); } if (e.bump && e.at > .1) { bump(e, 1.8, 0x9fe8ff); e.stun = 1.5; go('idle'); e.wait = rnd(.8, 1.4); } else if (e.at > .85) { go('idle'); e.wait = rnd(1.4, 2.3); } }
  } else if (e.kind === 'golembeast') {               // nhảy bổ tới rồi dậm vỡ đất
    if (e.act === 'idle') { turn(8); if (d > 3.4) chase(); else kite(2.6, 4.4); if (e.wait <= 0 && sees && d < 6) go('wind'); }
    else if (e.act === 'wind') { turn(e.at < .3 ? 9 : 2); e.wind = Math.min(e.at / .45, 1); if (e.at > .5) { go('pounce'); e.swing = e.swingMax = .4; sfxAt(e, 'dash', .8, .8); } }
    else if (e.act === 'pounce') { mx = Math.sin(e.aim); mz = Math.cos(e.aim); sp = Math.min(12, d * 5) * slow; if (e.at > .36) { go('stomp'); mark(e.x, e.z, 1.7, .45, 0); } }
    else if (e.at > .5) { bump(e, 1.2, 0x9fe8ff); go('idle'); e.wait = rnd(1.3, 2.2); }
  } else bossThink(e, d, a, dt, { turn, chase, kite, go, move: (x, z, s) => { mx = x; mz = z; sp = s; } });
  if (d < e.r + P.r + .05 && !e.d.boss) { mx -= Math.sin(a) * .8; mz -= Math.cos(a) * .8; }
  for (const o of enemies) if (o !== e) { const q = dist(o, e), m = o.r + e.r + .15; if (q < m && q > .01) { mx += (e.x - o.x) / q * (m - q) * 3; mz += (e.z - o.z) / q * (m - q) * 3; } }
  { const t = !e.d.boss && !FLY[e.kind] && tileAt(e); if (t) sp *= t === 'boost' ? 1.35 : .6; }
  const f = Math.min(1, dt * 10); e.vx += (mx * sp - e.vx) * f; e.vz += (mz * sp - e.vz) * f; e.kx *= Math.exp(-dt * 8); e.kz *= Math.exp(-dt * 8);
  e.x += (e.vx + e.kx) * dt; e.z += (e.vz + e.kz) * dt; e.bump = L.push(e);
}
/* ---------- tinh anh bản 4: máy chủ quyết lúc nào bật (e.on), máy nào cũng tự vẽ và tự tính cho người chơi của mình ---------- */
function eliteStep(e, dt) {
  const o = e.kit; if (auth()) {
    e.et = (e.et ?? 0) + dt; if (e.el === 5) e.on = e.et % 4.2 > 2.4;
    if (e.el === 6) { e.see = e.flash > .5 || e.act !== 'idle' || e.stun > 0 || e.frozen > 0 ? 1.2 : Math.max(0, (e.see ?? 1) - dt); e.on = e.see <= 0; }
    if (e.el === 9 && !(e.fear > 0) && (e.spit = (e.spit ?? 1.8) - dt) <= 0) { const p = target(e); if (dist(e, p) < 10 && L.sees(e, p)) { e.kick = 1; e.spit = rnd(3, 4.2); mark(p.x + p.vx * .45, p.z + p.vz * .45, 1.25, .95, 8); } else e.spit = .5; }
  }
  // Sức mạnh đòn đánh: tụ sáng lúc lấy đà, bung sóng lúc ra tay. Máy nào cũng tự vẽ theo nhịp lấy đà
  { const w = e.wind || 0, c = ELITE[e.el].c; if (w > .05 && !e.gone) { if (Math.random() < dt * 45) { const q = rnd(0, TAU), R = rnd(1.1, 1.7); fx.add({ x: e.x + Math.sin(q) * R, y: rnd(.2, 1.9), z: e.z + Math.cos(q) * R, vx: -Math.sin(q) * R * 3.4, vz: -Math.cos(q) * R * 3.4, c, s0: .16, s1: .42, life: .27 }); } e.top = Math.max(e.top || 0, w); }
    else if (e.top > .6) { e.top = 0; const x = e.x + Math.sin(e.aim) * .9, z = e.z + Math.cos(e.aim) * .9; ring(e.x, e.z, c, 2.5, .34); ring(x, z, 0xffffff, 1.5, .22); fx.star(x, 1, z, c, 2.6, .16); fx.light(x, z, c, 24, .28); fx.burst(x, .8, z, c, e.aim, 12, 12, .8); fx.dust(e.x, e.z, 6, 1); spark(x, .3, z, c, 10, 5, .14, 5); if (e.d.melee) slash(e, 2.3, 2, e.id % 2 ? 1 : -1, c); if (dist(e, P) < 9) shake = Math.max(shake, .2); sfxAt(e, 'slam', .5, 1.15); } else e.top = 0; }
  if (e.model.wings) e.model.wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (.35 + Math.sin(time * (e.el === 2 ? 22 : 5) + e.id) * .3); });
  if (e.el === 1 && Math.random() < dt * 6) spark(e.x + rnd(-.4, .4), rnd(.9, 1.5), e.z, 0xff5a30, 1, .6, .1, 3, .6);
  if (e.el === 2 && Math.hypot(e.vx, e.vz) > 1.5 && Math.random() < dt * 26) fx.add({ x: e.x + rnd(-.3, .3), y: rnd(.2, 1), z: e.z + rnd(-.3, .3), vx: -e.vx * .3, vz: -e.vz * .3, c: 0x8dff5a, s0: .3, s1: .05, life: .35 });
  if (e.el === 4 && Math.random() < dt * 14) fx.add({ x: e.x + rnd(-.35, .35), y: rnd(.4, 1.3), z: e.z + rnd(-.3, .3), vy: 1.4, c: Math.random() < .5 ? 0x8a2aff : 0x4a10a0, s0: .42, s1: .08, life: .55 });
  if (e.el === 9 && Math.random() < dt * 8) spark(e.x + rnd(-.4, .4), rnd(.5, 1.2), e.z + rnd(-.3, .3), 0xc8f03a, 1, .5, .11, 3, .8);
  if (e.el === 5) { const on = !!e.on; if (on && !o.visible) { sfxAt(e, 'metal', .35, 1.7); fx.star(e.x, 1, e.z, 0xffffff, 1.8, .14); } o.visible = on; o.rotation.y += dt * 3.2; }
  if (e.el === 6 && !!e.on !== !!e.gone) veil(e, !!e.on);
  if (e.el === 6 && e.on && Math.random() < dt * 5) spark(e.x + rnd(-.3, .3), rnd(.1, 1), e.z + rnd(-.3, .3), 0x3fe0d0, 1, .4, .06, 1.5, .5);
  if (e.el === 7 && P.hp > 0 && !(P.guard > 0) && dist(e, P) < DRAIN && P.mp > 0 && L.sees(e, P)) {
    P.mp = Math.max(0, P.mp - 11 * dt); if (Math.random() < dt * 22) { const a = ang(P, e), v = dist(e, P) / .35; fx.add({ x: P.x, y: rnd(.5, 1.1), z: P.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, c: Math.random() < .5 ? 0x5ab4ff : 0xff5ad8, s0: .34, s1: .16, life: .35 }); }
    if ((e.sip = (e.sip ?? 0) - dt) <= 0) { e.sip = 1; num(P.x, P.z, '-11 mana', '#ff8ae4'); sfxAt(P, 'mana', .5, .55); }
  }
  if (e.el === 10 && Math.random() < dt * 8) { const a = rnd(0, TAU); spark(e.x + Math.sin(a) * HOLY, .1, e.z + Math.cos(a) * HOLY, 0xffe08a, 1, .2, .08, 3, .7); }
}
// Tàng hình: thân gần trong suốt, giấu vũ khí và vòng màu. Trúng đòn hoặc ra đòn thì lộ ra
function veil(e, on) { e.gone = on; for (const m of e.model.mats) { m.transparent = on; m.opacity = on ? .13 : 1; m.depthWrite = !on; } e.model.mesh.castShadow = !on; e.model.hand.visible = !on; for (const o of e.halo ?? []) o.visible = !on; fx.smoke(e.x, e.z, 3, .8, 0x7fd8d0, .4); sfxAt(e, 'dash', .25, on ? .7 : 1.3); }
const guarded = e => enemies.some(o => o.el === 10 && !o.dead && dist(o, e) < HOLY);
// Đạn chạm gương: dội ngược về hướng bay tới. Vũ khí tự bay về tay thì chỉ quay về
function mirrored(s, e) {
  fx.star(s.x, .9, s.z, 0xffffff, 1.6, .12); sfxAt(e, 'metal', s.ghost ? .25 : .5, 1.6); if (s.shot === 'axe' || s.w?.boomer) { s.hit.add(e); if (!s.back) turnBack(s); return; } const a = Math.atan2(-s.vx, -s.vz); kill(s);
  if (time < (e.rf ?? 0)) return; e.rf = time + .14; foeShot({ x: s.x, z: s.z, r: .05 }, a, 8);
}
/* Xích lửa nối từng cặp tinh anh loại 8: còn xích thì cả hai chỉ chịu nửa sát thương, người chạm xích bị bỏng. Hạ một con là con kia choáng */
let chains = []; const chainMat = new THREE.MeshBasicMaterial({ color: 0xffa01e, toneMapped: false }), chainGeo = new THREE.TorusGeometry(.13, .038, 6, 12);
function stepChains() {
  const l = enemies.filter(e => e.el === 8 && !e.dead && time - e.born > .7).sort((a, b) => a.id - b.id); for (const e of enemies) if (e.link && !l.includes(e.link)) e.link = null;
  for (let i = 0; i + 1 < l.length; i += 2) { l[i].link = l[i + 1]; l[i + 1].link = l[i]; } if (l.length % 2) l.at(-1).link = null;
  chains = chains.filter(c => c.a.link === c.b && !c.a.dead && !c.b.dead || (scene.remove(c.o), spark((c.a.x + c.b.x) / 2, .7, (c.a.z + c.b.z) / 2, 0xffa01e, 12, 4, .14, 4), false));
  for (let i = 0; i + 1 < l.length; i += 2) {
    const a = l[i], b = l[i + 1]; let c = chains.find(c => c.a === a && c.b === b); if (!c) { c = { a, b, o: new THREE.InstancedMesh(chainGeo, chainMat, 40) }; c.o.frustumCulled = false; scene.add(c.o); chains.push(c); sfxAt(a, 'metal', .7, .6); }
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, n = Math.min(40, Math.max(2, Math.round(d / .2))), q = Math.atan2(dx, dz); c.o.count = n;
    for (let k = 0; k < n; k++) { const t = (k + .5) / n; dm.position.set(a.x + dx * t, .72 - Math.sin(t * Math.PI) * .22 + Math.sin(time * 9 + k) * .02, a.z + dz * t); dm.rotation.set(k % 2 ? Math.PI / 2 : 0, q + Math.PI / 2, 0, 'YXZ'); dm.scale.set(1.25, .8, 1); dm.updateMatrix(); c.o.setMatrixAt(k, dm.matrix); } dm.rotation.order = 'XYZ'; c.o.instanceMatrix.needsUpdate = true;
    if (Math.random() < .3) { const t = Math.random(); fx.flame(a.x + dx * t, .6, a.z + dz * t, .3); }
    if (auth() && d > 6.5) { const f = (d - 6.5) * .5; a.kx += dx / d * f; a.kz += dz / d * f; b.kx -= dx / d * f; b.kz -= dz / d * f; }
    const t = clamp(((P.x - a.x) * dx + (P.z - a.z) * dz) / (d * d), 0, 1), px = P.x - a.x - dx * t, pz = P.z - a.z - dz * t; if (state === 'play' && Math.hypot(px, pz) < P.r + .1) hitPlayer(1, Math.atan2(px, pz));
  }
}
/* Thùng đạn: vỡ ra thì lõi nháy đỏ một nhịp rồi bắn 4 hoặc 8 hướng, trúng cả người lẫn quái */
let kegs = [];
function armKeg(x, z, n) { kegs.push({ x, z, n, t: .5 }); sfxAt({ x, z }, 'warn', .9, 1.3); for (let i = 0; i < n; i++) { const a = i / n * TAU; flat(spikeGeo, 0xff3a2a, x + Math.sin(a) * .3, z + Math.cos(a) * .3, .5, (m, k) => { m.rotation.y = a; m.scale.set(.32, 1, 1.5 + k); m.material.opacity = .25 + .5 * k; }, .05, false); } flat(discGeo, 0xff5a30, x, z, .5, (m, k) => { m.scale.setScalar(.35 + .1 * Math.sin(k * 40)); m.material.opacity = .9; }, .08); }
function stepKegs(dt) {
  for (const b of [...kegs]) { if ((b.t -= dt) > 0) continue; kegs.splice(kegs.indexOf(b), 1); for (let i = 0; i < b.n; i++) shoot({ x: b.x, z: b.z, a: i / b.n * TAU, speed: 8.5, shot: 'orb', dmg: 1, r: .17, foe: true, keg: true, life: 4 }); sfxAt(b, 'orb', 1, .8); fx.star(b.x, .7, b.z, 0xff6a50, 2.2, .14); fx.light(b.x, b.z, 0xff5030, 22, .25); ring(b.x, b.z, 0xff6a50, 1.3, .25); fx.smoke(b.x, b.z, 3, .7, 0x5a4a48, .4); }
}
/* Ô sàn: tăng tốc, mạng nhện, đầm lầy. Quái cũng bị, trừ loại bay và trùm */
const tileAt = u => L.tiles.get(idx(Math.round(u.x), Math.round(u.z)));
function stepTile(dt) {
  const t = P.steel ? tileAt(P) === 'boost' && 'boost' : tileAt(P); if (t === 'boost') { if (P.haste <= 0) { sfx('dash', .5, 0, 1.4); ring(P.x, P.z, 0x5fe8ff, 1.2, .25); } P.haste = .45; } P.tile = t;
  if (P.haste > 0 && Math.hypot(P.vx, P.vz) > 3 && Math.random() < .5) spark(P.x, .15, P.z, 0x7ff0ff, 1, .6, .09, 1.5, .4);
  if (t === 'bog' && P.dash <= 0) { P.mire += dt; if (Math.random() < dt * 9) spark(P.x + rnd(-.3, .3), .1, P.z + rnd(-.3, .3), 0x9ab03a, 1, .5, .11, 2, .5); if (!P.sunk && P.mire > .5) { P.sunk = true; num(P.x, P.z, 'Lún bùn!', '#b8c860'); } if (P.mire > 2) { P.mire = .6; hitPlayer(1, Math.atan2(P.vx, P.vz)); } } else { P.mire = Math.max(0, P.mire - dt * 2); if (!P.mire) P.sunk = false; }
}
/* ---------- vùng báo trước: vòng đỏ đầy dần rồi nổ. Mỗi máy tự tính người chơi của mình có trúng không ---------- */
// loại 0: đập đất, 1: gai (xương, rễ, băng tùy khu), 2: nhảy bổ xuống, 3: lửa, 4: bào tử, 5: băng rơi, 6: đá lửa rơi, 7: hơi lạnh
const MARK = [{ c: 0xffb050, dmg: 1 }, { c: 0xe9e0c8, dmg: 1 }, { c: 0xff5030, dmg: 2 }, { c: 0xff7a20, dmg: 1, fire: 1 }, { c: 0xc58ae0, dmg: 0 }, { c: 0x9fe4ff, dmg: 1, chill: 1, fall: 'icespike' }, { c: 0xff7a20, dmg: 1, fire: 1, fall: 'cinder' }, { c: 0x9fe4ff, dmg: 1, chill: 1 }, { c: 0xc8e81e, dmg: 0, goo: 1 }, { c: 0xff3a5a, dmg: 1, ray: 1 }];   // 9: tia laze của nấm già, dx dz là vectơ từ gốc tới cuối tia
function rayLine(m, w, c, life, fn, y = .8) { const g = new THREE.Mesh(box(1, 1, 1, .02), new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, toneMapped: false })), l = Math.hypot(m.dx, m.dz); g.position.set(m.x + m.dx / 2, y, m.z + m.dz / 2); g.rotation.y = Math.atan2(m.dx, m.dz); g.scale.set(w, w, l); scene.add(g); decals.push({ o: g, t: 0, life, fn: (o, k) => fn(o, k, w, l) }); }
function fireRay(m) {
  const l = Math.hypot(m.dx, m.dz) || 1, ux = m.dx / l, uz = m.dz / l, thin = (o, k, w, l) => { o.scale.set(w * (1 - k), w * (1 - k), l); o.material.opacity = 1 - k * k; }; rayLine(m, .34, 0xff3a5a, .3, thin); rayLine(m, .14, 0xffffff, .22, thin); sfxAt(m, 'beam', 1.6, .8); sfxAt(m, 'zap', .7, 1.3);
  const x = m.x + m.dx, z = m.z + m.dz; fx.star(m.x + ux * .5, .8, m.z + uz * .5, 0xffc0cc, 2.2, .14); fx.star(x, .8, z, 0xff5a78, 2, .16); fx.light(m.x + ux * 2, m.z + uz * 2, 0xff3a5a, 34, .25); fx.light(x, z, 0xff3a5a, 26, .25); spark(x, .8, z, 0xff8aa0, 14, 5, .14, 5); for (let i = 1; i < l; i += 1.2) spark(m.x + ux * i, .8, m.z + uz * i, 0xff6a84, 1, 1.4, .1, 1, .4);
  const t = clamp((P.x - m.x) * ux + (P.z - m.z) * uz, 0, l); if (t > .2 && Math.hypot(P.x - m.x - ux * t, P.z - m.z - uz * t) < m.R + P.r * .6) hitPlayer(1, Math.atan2(ux, uz), false, true);
}
const TALK = ['Tư Tế đang hồi máu, đánh để chặn!', 'Đã chặn phép hồi máu'], talk = i => { say(TALK[i]); emit('q', i); };
function mark(x, z, R, t, kind, dx = 0, dz = 0, n = 1, gap = 0) { emit('t', r2(x), r2(z), R, t, kind, r2(dx), r2(dz), n, gap); markFx(x, z, R, t, kind, dx, dz, n, gap); }
function markFx(x, z, R, t, kind, dx, dz, n, gap) {
  if (!MARK[kind]) return; sfxAt({ x, z }, 'warn', R > 1.5 ? 1.2 : .8, R > 1.5 ? .84 : 1);
  if (MARK[kind].ray) { const m = { x, z, R, t, kind, dx, dz }; marks.push(m); rayLine(m, .05, 0xff2a48, t, (o, k, w, l) => { if (!marks.includes(m)) { o.visible = false; return; } o.scale.set(w + k * .05, .02, l); o.material.opacity = .45 + .5 * Math.abs(Math.sin(k * 16)); }, .07); return; }
  for (let i = 0; i < n; i++) {
    const mx = x + dx * i, mz = z + dz * i, T = t + gap * i; if (!L.roomAt(mx, mz)) break;
    marks.push({ x: mx, z: mz, R, t: T, kind });
    if (MARK[kind].fall) dropIn(MARK[kind].fall, mx, mz, T); if (MARK[kind].goo) { const o = new THREE.Mesh(ball(.26), new THREE.MeshBasicMaterial({ color: 0xc8e81e, toneMapped: false })); o.position.set(mx, 30, mz); scene.add(o); decals.push({ o, t: 0, life: T, fn: (m, k) => { const left = (1 - k) * T; m.position.y = left > .6 ? 30 : left * 16 + .2; m.scale.set(.85, 1.4, .85); if (left < .6 && Math.random() < .6) spark(mx, m.position.y + .3, mz, 0xc8e81e, 1, .5, .1, 1, .4); } }); }
    flat(ringGeo, 0xe01818, mx, mz, T, (m, k) => { m.scale.setScalar(R); m.material.opacity = .5 + .45 * k; }, .06, false); flat(discGeo, 0xe01818, mx, mz, T, (m, k) => { m.scale.setScalar(R * k); m.material.opacity = .38; }, .05, false);
  }
}
function dropIn(name, x, z, T) { const o = new THREE.Group(), g = model(name); if (name === 'icespike') { g.rotation.x = Math.PI; g.position.y = 1.2; } else g.scale.setScalar(2); o.add(g); o.position.set(x, 30, z); o.material = { dispose() { } }; scene.add(o); decals.push({ o, t: 0, life: T, fn: m => { const left = T - decals.find(d => d.o === m).t; m.position.y = left > .5 ? 30 : left * 20; if (name === 'cinder') { m.rotation.x = left * 9; if (left < .5) fx.flame(x, m.position.y + .4, z, 1); } } }); }
function popUp(o, x, z, life) { o.position.set(x, -1.3, z); o.material = { dispose() { } }; scene.add(o); decals.push({ o, t: 0, life, fn: (m, k) => { m.position.y = k < .15 ? -1.3 * (1 - k / .15) : k > .6 ? -1.3 * (k - .6) / .4 : 0; } }); }
function stepMarks(dt) {
  for (const m of [...marks]) {
    if ((m.t -= dt) > 0) continue; marks.splice(marks.indexOf(m), 1); const d = MARK[m.kind], big = m.R > 1.5; if (d.ray) { fireRay(m); continue; }
    ring(m.x, m.z, d.c, m.R, .35); if (d.goo) { addZone('venom', m.x, m.z); spark(m.x, .3, m.z, 0xc8e81e, 14, 4, .14, 4, .6); fx.scar(SPLAT, m.x, m.z, 2.6, 0x7a8a1a, 5); sfxAt(m, 'splat', .7, 1.2); continue; } if (m.kind === 4) { addZone('spore', m.x, m.z); surge(m.x, m.z, m.R, d.c, .8); fx.smoke(m.x, m.z, 5, 1.1, 0xb070c8, .5); continue; }
    if (big && m.kind !== 1) quake(m.x, m.z, m.R, d.c); else { crack(m.x, m.z, m.R * 1.15, d.fire || d.chill ? d.c : boss?.d.col ?? d.c, d.fall ? 3 : 0); rubble(m.x, m.z, m.R * .8, 5); if (d.fall) { surge(m.x, m.z, m.R * 1.3, d.c, .9, .3); fx.star(m.x, .6, m.z, 0xffffff, 2, .1); fx.dust(m.x, m.z, 2, .7); } if (dist(m, P) < 12) shake = Math.max(shake, d.fall ? .2 : .13); }
    if (m.kind === 1) { popUp(prop[L.theme.spike](), m.x, m.z, .8); if (big) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; popUp(prop[L.theme.spike](), m.x + Math.sin(a) * m.R * .7, m.z + Math.cos(a) * m.R * .7, .9); } }
    if (d.chill) { fx.scar(FROST, m.x, m.z, m.R * 1.9, 0xd4f3ff, 4); spark(m.x, .4, m.z, 0xd8f6ff, big ? 26 : 9, big ? 8 : 4, .15, 5); if (big) { fx.ice(m.x, m.z, m.R * .8); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; popUp(prop.icespike(), m.x + Math.sin(a) * m.R * .8, m.z + Math.cos(a) * m.R * .8, .6); } } }
    if (d.fire) { fx.ray(m.x, m.z, 0xff7a20, m.R * 1.25, .4); for (let i = 0; i < 6; i++) fx.flame(m.x + rnd(-.3, .3) * m.R, rnd(.1, 1), m.z + rnd(-.3, .3) * m.R, 1.2); fx.light(m.x, m.z, 0xff7a20, 26, .4); fx.scar(SCORCH, m.x, m.z, m.R * 1.9, 0x0d0907, 5); }
    sfxAt(m, big ? 'slam' : d.fire ? 'fire' : d.chill ? 'shatter' : 'bone', big ? 1 : .7); if (dist(m, P) < m.R + P.r * .5 && !(m.trap && P.steel)) hitPlayer(d.dmg, ang(m, P), d.chill || m.kind === 1 && L.theme.wild === 'ice');
  }
}
/* ---------- tường xương: báo trước, mọc lên chặn đường và chặn đạn, rồi tan ---------- */
function raise(list) { if (!list.length) return; emit('w', ...list.flat()); wallFx(list.flat()); }
function wallFx(a) {
  for (let i = 0; i + 1 < a.length; i += 2) { const x = Math.round(N(a[i])), z = Math.round(N(a[i + 1])); if (L.solid(x, z)) continue; if (!i) sfxAt({ x, z }, 'warn'); walls.push({ x, z, t: -.8, o: null }); flat(discGeo, 0xff3a2a, x, z, .8, (m, k) => { m.scale.setScalar(.5); m.material.opacity = .3 + .4 * k; }, .05, false); }
}
function stepWalls(dt) {
  for (const w of [...walls]) {
    w.t += dt; if (w.t < 0) continue;
    if (!w.o) { w.o = prop[L.theme.wallUp](); w.o.position.set(w.x, -1.7, w.z); scene.add(w.o); L.walls.add(idx(w.x, w.z)); spark(w.x, .2, w.z, 0x8a7a6a, 6, 4, .16, 4); fx.dust(w.x, w.z, 1, .8); sfxAt(w, 'bone'); if (Math.abs(P.x - w.x) < .5 + P.r * .6 && Math.abs(P.z - w.z) < .5 + P.r * .6) hitPlayer(1, ang(w, P)); }
    w.o.position.y = w.t > 4.2 ? -1.7 * Math.min(1, (w.t - 4.2) / .4) : -1.7 * Math.max(0, 1 - w.t / .16); if (w.t > 4.6) { L.walls.delete(idx(w.x, w.z)); scene.remove(w.o); walls.splice(walls.indexOf(w), 1); }
  }
}
function dropWalls() { for (const w of walls) { if (w.o) { scene.remove(w.o); spark(w.x, .6, w.z, { forest: 0x7a5430, ice: 0xc4ecfa }[L.theme.wild] ?? 0xe9e0c8, 8, 4, .16, 4); } L.walls.delete(idx(w.x, w.z)); } walls = []; }
/* ---------- phần của trùm mà máy nào cũng chạy: nhảy bổ và nổi giận ---------- */
function jump(e, x, z, t) { emit('j', e.id, r2(x), r2(z), t); jumpFx(e, x, z, t); }
function jumpFx(e, x, z, T) { e.jump = { x0: e.x, z0: e.z, x, z, t: 0, T }; spark(e.x, .1, e.z, 0x8a7a6a, 14, 5, .18, 4); fx.dust(e.x, e.z, 7, 1.4); sfxAt(e, 'dash', 1.2, .7); quake(e.x, e.z, 1.5, e.d.col); }
function stepBoss(e, dt) {
  if (e.kind === 'mistdragon') { if (!!e.on !== !!e.gone) veil(e, !!e.on); if (Math.random() < dt * (e.on ? 26 : 7)) fx.smoke(e.x + rnd(-1.6, 1.6), e.z + rnd(-1.6, 1.6), 1, e.on ? 2.2 : 1.3, 0xd4ecf6, .4, .5); }   // sương bốc quanh mình rồng
  if (!e.mad && e.hp < e.maxHp * .5) { e.mad = true; say(e.d.boss + ' nổi giận'); sfx('roar', 1, 0, 1.12); shake = Math.max(shake, .45); fx.light(e.x, e.z, e.d.col, 60, .8, 2); fx.smoke(e.x, e.z, 8, 2, 0x5a4a50, .5); quake(e.x, e.z, 4, e.d.col); for (let i = 0; i < 18; i++) soul(e, e.x + rnd(-1.5, 1.5), rnd(.2, 2.4), e.z + rnd(-1.5, 1.5), 1.1); glow(e.x, 1.2, e.z, e.d.col, 2, 7, .5); }
  if (e.mad && Math.random() < dt * 12) spark(e.x + rnd(-.6, .6), rnd(.3, 2), e.z + rnd(-.6, .6), e.d.col, 1, .5, .13, 2.5); if (e.mad && Math.random() < dt * 14) fx.add({ x: e.x + rnd(-.8, .8), y: rnd(.2, 1.8), z: e.z + rnd(-.8, .8), c: e.d.col, vy: 1.6, s0: .7, s1: .1, a: .55, life: .5 });
  if (e.mad && Math.random() < dt * 16) soul(e, e.x + rnd(-.9, .9), rnd(.1, 1.4), e.z + rnd(-.9, .9), .7); const j = e.jump; if (!j) return; j.t += dt; soul(e, e.x, (e.y || 0) + 1, e.z, 1); if ((j.g = (j.g || 0) - dt) <= 0) { j.g = .06; fx.ghost(e.model.root, e.d.col); } const k = Math.min(1, j.t / j.T); e.y = Math.sin(k * Math.PI) * 4.2; if (auth()) { e.x = j.x0 + (j.x - j.x0) * k; e.z = j.z0 + (j.z - j.z0) * k; } if (k >= 1) { e.y = 0; e.jump = null; }
}

/* ========== TRÙM ========== */
const every2 = (e, t) => e.at > (e.n + 1) * t && !!++e.n;
function bossThink(e, d, a, dt, { turn, chase, kite, go, move }) {
  const mad = e.hp < e.maxHp * .5, near = d < e.r + 2.9, few = enemies.length < 3 + awake().length;
  if (e.act === 'idle') {
    turn(e.kind === 'dragon' || e.kind === 'mistdragon' || e.kind === 'treant' ? 4 : 6); if (e.kind === 'gobking' || e.kind === 'queen') kite(3.6, 7.5); else if (d > 2.6) chase();
    if (e.wait <= 0) {
      let o;
      if (e.kind === 'gobking') { o = ['bombs', 'hex', 'rain']; if (near) o.push('slam', 'slam', 'slam'); if (few) o.push('call', 'call'); if (e.hp < e.maxHp * .7 && time > (e.healAt ?? 0)) o.push('heal', 'heal'); }
      else if (e.kind === 'treant') { o = ['roots', 'spores', 'leaves', 'cage']; if (near) o.push('maul', 'maul', 'maul'); if (few) o.push('call', 'call'); }
      else if (e.kind === 'queen') { o = ['shards', 'hail', 'lances', 'wall', 'blink']; if (near) o.push('nova', 'nova', 'blink'); if (few) o.push('call'); }
      else if (e.kind === 'dragon') { o = ['breath', 'breath', 'meteor', 'cross', 'leap']; if (near) o.push('tail', 'tail', 'tail'); if (few && mad) o.push('call'); }
      else if (e.kind === 'mistdragon') { o = ['breath', 'breath', 'dive', 'hail', 'lances', 'mist']; if (near) o.push('tail', 'tail', 'tail'); if (mad) o.push('dive', 'mist'); if (few && mad) o.push('call'); }
      else if (e.kind === 'skelking') { o = ['wall', 'thorns', 'bones']; if (near) o.push('sweep', 'sweep', 'sweep'); if (few) o.push('call'); }
      else { o = ['ring', 'spiral', 'charge', 'fan']; if (near) o.push('smash', 'smash'); if (mad) o.push('leap', 'leap', 'leap'); if (mad && enemies.length < 4) o.push('call'); }
      o = o.filter(x => x !== e.last); e.next = e.last = pick(o); go('wind');
    }
    return;
  }
  if (e.act === 'wind') { turn(7); e.wind = Math.min(e.at / .6, 1); if (e.at > (mad ? .5 : .68)) { go(e.next); e.n = 0; e.done = false; e.hits = new Set(); if (['smash', 'charge', 'sweep'].includes(e.next)) sfxAt(e, 'dash', 1, .8); } return; }
  const fin = w => { go('idle'); e.wait = w * (mad ? .55 : 1); }, every = (t, n, f) => { if (e.at > e.n * t) { f(e.n); return ++e.n >= n; } }, R = arena ?? room, inR = p => [clamp(p.x, R.cx - R.hw, R.cx + R.hw), clamp(p.z, R.cz - R.hh, R.cz + R.hh)];
  ACTS[e.act]({ e, d, a, mad, turn, chase, go, move, fin, every, R, inR });
}
const spit = e => e.kind === 'dragon' ? 'ember' : 'shard';
const ACTS = {
  /* --- Tư Tế Goblin --- */
  bombs({ e, mad, turn, fin, every, inR }) { turn(5); if (every(.3, mad ? 6 : 4, n => { const ps = standing(), p = ps[n % ps.length]; if (!p) return; const k = n < 2 ? 0 : 1.6; e.kick = 1; lob(e, ...inR({ x: p.x + p.vx * .6 + rnd(-k, k), z: p.z + p.vz * .6 + rnd(-k, k) })); })) fin(1.7); },
  hex({ e, a, mad, turn, fin, every }) { turn(5); if (every(.42, mad ? 4 : 3, n => volley(e, a - .56 + (n % 2) * .14, .28, 5, 5.4))) fin(1.5); },
  rain({ e, mad, fin, every }) { if (every(.55, mad ? 3 : 2, n => volley(e, n * .2, TAU / 12, 12, 4.2))) fin(1.5); },
  slam({ e, mad, fin }) { e.wind = 1; if (!e.done) { e.done = true; mark(e.x, e.z, 2.9, .6, 0); } if (e.at > .62) { e.kick = 1; if (mad) volley(e, 0, TAU / 10, 10, 5); fin(1); } },
  call({ e, mad, fin }) { const k = { skelking: ['skeleton'], treant: ['wolf', 'shroom'], queen: ['bat'], dragon: ['imp'], mistdragon: ['golembeast'] }[e.kind] ?? (e.kind === 'gobking' ? mad ? ['goblin', 'goblin', 'bomber'] : ['goblin'] : ['goblin', 'archer']); for (let i = 0; i < 2 + (awake().length > 2); i++) summon(pick(k), L.spot(arena ?? room, awake(), 3)); fin(1.6); },
  heal({ e, fin, every }) {                          // đánh đủ 5% máu trong lúc niệm thì chặn được
    e.wind = 1; if (!e.done) { e.done = true; e.hp0 = e.hp; e.healAt = time + 14; talk(0); }
    if (e.hp0 - e.hp > e.maxHp * .05) { talk(1); e.stun = 1.8; return fin(.6); }
    if (every(.5, 5, () => bump(e, 1.8, 0x5fe08a))) { for (const o of enemies) o.hp = Math.min(o.maxHp, o.hp + o.maxHp * (o === e ? .1 : .6)); fin(1.2); }
  },
  /* --- Vua Xương --- */
  sweep({ e, a, d, mad, turn, move, fin, every }) { turn(6); if (d > 1.8) move(Math.sin(e.aim), Math.cos(e.aim), 4.5); if (every(.5, mad ? 3 : 2, () => { chop(e, 3.7, 2.7, 0x9fe8ff, .28); for (const p of standing()) if (dist(e, p) < 3.7 && Math.abs(wrap(ang(e, p) - e.aim)) < 1.45) hitWho(p, 1 + bite(e), ang(e, p)); })) fin(1.2); },
  thorns({ e, mad, fin }) { if (!e.done) { e.done = true; bump(e, 1.8, 0xe9e0c8); for (const p of standing()) for (const o of mad ? [-.55, 0, .55] : [0]) { const q = ang(e, p) + o, x = Math.sin(q), z = Math.cos(q); mark(e.x + x * 1.6, e.z + z * 1.6, .85, .65, 1, x * 1.2, z * 1.2, 10, .06); } } if (e.at > .9) fin(1.4); },
  bones({ e, mad, fin, every }) { if (every(.42, mad ? 4 : 3, n => volley(e, n * .17, TAU / 13, 13, 5, 'foebone'))) fin(1.4); },
  wall({ e, a, d, mad, turn, fin, R }) {             // dựng hành lang xương rồi bắn dọc hành lang
    if (!e.done) {
      e.done = true; const p = e.tar ?? P, alongX = Math.abs(p.x - e.x) > Math.abs(p.z - e.z), c = Math.round(alongX ? p.z : p.x), from = alongX ? e.x : e.z, to = alongX ? p.x : p.z, s = Math.sign(to - from) || 1, list = [];
      for (let i = 1; i <= Math.min(12, Math.abs(to - from) + 4); i++) for (const o of [-2, 2]) { const u = Math.round(from + s * i), x = alongX ? u : c + o, z = alongX ? c + o : u; if (Math.abs(x - R.cx) <= R.hw && Math.abs(z - R.cz) <= R.hh && !L.solid(x, z) && list.length < 20) list.push([x, z]); }
      raise(list);
    }
    turn(7); e.wind = e.at < .9 ? 1 : 0; if (e.at > .95 + e.n * .3) { volley(e, a - .16, .16, 3, 9, e.kind === 'queen' ? 'shard' : 'foebone'); if (++e.n > (mad ? 4 : 2)) fin(1.3); }
  },
  /* --- Cổ Thụ Ma --- */
  maul({ e, mad, turn, fin }) {                      // đập hai tay xuống trước mặt
    e.wind = e.done === 2 ? 0 : 1; const x = e.x + Math.sin(e.aim) * 2.1, z = e.z + Math.cos(e.aim) * 2.1; if (!e.done) { e.done = 1; mark(x, z, 2.5, .62, 0); }
    if (e.at > .6 && e.done === 1) { e.done = 2; chop(e, 3.6, 2, 0xc8e07a, .3); if (mad) for (const o of [-.6, 0, .6]) { const q = e.aim + o, u = Math.sin(q), v = Math.cos(q); mark(e.x + u * 4.4, e.z + v * 4.4, .85, .35, 1, u * 1.2, v * 1.2, 7, .06); } } if (e.at > .95) fin(1.1);
  },
  roots({ e, mad, turn, fin, every }) { turn(4); if (every(.55, mad ? 4 : 3, () => { e.kick = 1; for (const p of standing()) { const q = Math.atan2(p.x + p.vx * .4 - e.x, p.z + p.vz * .4 - e.z), x = Math.sin(q), z = Math.cos(q); mark(e.x + x * 1.8, e.z + z * 1.8, .85, .6, 1, x * 1.2, z * 1.2, 11, .06); } })) fin(1.4); },
  spores({ e, mad, fin, every, inR }) { if (every(.3, mad ? 8 : 5, n => { const ps = standing(), p = ps[n % ps.length]; if (!p) return; const k = n % 3 ? 2.6 : .3; e.kick = 1; mark(...inR({ x: p.x + rnd(-k, k), z: p.z + rnd(-k, k) }), 1.6, .8, 4); })) fin(1.5); },
  leaves({ e, mad, fin, every }) { if (every(.16, 20, n => volley(e, n * .29, TAU / (mad ? 4 : 3), mad ? 4 : 3, 4.5, 'thorn'))) fin(1.4); },
  cage({ e, turn, fin, R }) {                        // nhốt một người trong rào rễ, chừa hai khe nam bắc để chạy ra
    turn(4); e.wind = e.at < 1 ? 1 : 0;
    if (!e.done) { e.done = true; const p = e.tar ?? P, cx = Math.round(p.x), cz = Math.round(p.z), list = []; for (let i = -2; i <= 2; i++) { list.push([cx - 3, cz + i], [cx + 3, cz + i]); if (i) list.push([cx + i, cz - 3], [cx + i, cz + 3]); } raise(list.filter(([x, z]) => Math.abs(x - R.cx) <= R.hw && Math.abs(z - R.cz) <= R.hh && !L.solid(x, z))); mark(cx, cz, 2.3, 1.9, 1); }
    if (e.at > 1.1 + e.n * .35) { volley(e, e.aim - .3, .2, 4, 7, 'thorn'); if (++e.n > 2) fin(1.3); }
  },
  /* --- Nữ Hoàng Băng --- */
  shards({ e, a, mad, turn, fin, every }) { turn(6); if (every(.32, mad ? 6 : 4, n => volley(e, a - .5 + (n % 2) * .1, .2, 6, 7, 'shard'))) fin(1.3); },
  nova({ e, mad, fin }) { e.wind = 1; if (!e.done) { e.done = true; mark(e.x, e.z, 3.1, .72, 7); } if (e.at > .74) { e.kick = 1; volley(e, 0, TAU / (mad ? 18 : 12), mad ? 18 : 12, 5, 'shard'); fin(1); } },
  hail({ e, mad, fin, every, inR }) { e.wind = .6; if (every(.17, mad ? 17 : 11, n => { const ps = standing(), p = ps[n % ps.length]; if (!p) return; const k = n % 3 ? 3.2 : .4; mark(...inR({ x: p.x + p.vx * .4 + rnd(-k, k), z: p.z + p.vz * .4 + rnd(-k, k) }), 1.05, .85, 5); })) fin(1.4); },
  lances({ e, mad, fin, every }) { if (every(.7, mad ? 3 : 2, n => { e.kick = 1; const k = mad ? 8 : 6; for (let i = 0; i < k; i++) { const q = (i + n * .5) / k * TAU, x = Math.sin(q), z = Math.cos(q); mark(e.x + x * 1.5, e.z + z * 1.5, .8, .6, 1, x * 1.2, z * 1.2, 10, .05); } })) fin(1.3); },
  blink({ e, mad, fin, R }) { if (!e.done) { e.done = true; const p = L.spot(R, awake(), 4); jump(e, p.x, p.z, .55); } if (e.at > .6 && !e.jump && !e.n) { e.n = 1; volley(e, 0, TAU / 14, 14, 5.4, 'shard'); } if (e.at > .85) fin(mad ? .5 : .9); },
  /* --- Rồng Dung Nham --- */
  breath({ e, mad, turn, fin, every }) { turn(1.7); if (every(.1, mad ? 20 : 14, n => volley(e, e.aim + Math.sin(n * .55) * .38 - .12, .24, 2, 8.5, spit(e)))) fin(1.3); },
  tail({ e, mad, fin }) { if (!e.done) { e.done = 1; mark(e.x, e.z, 3.5, .62, 0); } e.wind = e.at < .6 ? 1 : 0; if (e.at > .6) { e.aim += .28; if (e.done === 1) { e.done = 2; chop(e, 3.7, 6, e.kind === 'dragon' ? 0xff8a30 : 0x9fe4ff, .35); if (mad) volley(e, 0, TAU / 14, 14, 5, spit(e)); } } if (e.at > .98) fin(1); },
  meteor({ e, mad, fin, every, inR }) { e.wind = .7; if (every(.2, mad ? 18 : 11, n => { const ps = standing(), p = ps[n % ps.length]; if (!p) return; const k = n % 3 ? 3.6 : .5; mark(...inR({ x: p.x + p.vx * .5 + rnd(-k, k), z: p.z + p.vz * .5 + rnd(-k, k) }), 1.3, .95, 6); })) fin(1.4); },
  cross({ e, mad, fin, every }) { if (every(.75, mad ? 3 : 2, n => { bump(e, 2, 0xff7a20); for (let i = 0; i < 6; i++) { const q = (i + n * .5) / 6 * TAU, x = Math.sin(q), z = Math.cos(q); mark(e.x + x * 2, e.z + z * 2, .9, .55, 3, x * 1.3, z * 1.3, 8, .07); } })) fin(1.3); },
  /* --- Rồng Sương --- */
  dive({ e, mad, fin, inR }) {                       // bay lên rồi bổ xuống liên tiếp, mỗi lần một người
    const N = mad ? 3 : 2; if (e.n < N && !e.jump && e.at > e.n * 1.2) { const ps = standing(), p = ps[e.n % ps.length] ?? P, [x, z] = inR({ x: p.x + p.vx * .3, z: p.z + p.vz * .3 }); mark(x, z, 2.3, .95, 7); jump(e, x, z, .95); e.n++; }
    if (e.n >= N && !e.jump && e.at > N * 1.2) { volley(e, rnd(0, 1), TAU / 14, 14, 5, 'shard'); fin(1.3); }
  },
  mist({ e, a, mad, turn, move, fin }) {              // tan vào sương, vòng ra chỗ khác rồi hiện ra với vòng băng
    turn(6); if (!e.done) { e.done = 1; e.on = true; e.side = pick([-1, 1]); }
    if (e.at < 2) { const q = a + e.side * 1.15; move(Math.sin(q), Math.cos(q), 6.5); if (every2(e, .55)) volley(e, a, 0, 1, 6.5, 'shard'); }
    else if (e.done === 1) { e.done = 2; e.on = false; mark(e.x, e.z, 3, .7, 7); }
    if (e.at > 2.75) { volley(e, 0, TAU / (mad ? 20 : 14), mad ? 20 : 14, 5.2, 'shard'); fin(1.1); }
  },
  /* --- Hắc Kỵ Vương --- */
  smash({ e, fin }) { if (!e.done) { e.done = true; chop(e, 3.7, 2.8, 0xff5030, .28); bump(e, 2.4, 0xff5030); for (const p of standing()) if (dist(e, p) < 3.7 && Math.abs(wrap(ang(e, p) - e.aim)) < 1.5) hitWho(p, 2 + bite(e), ang(e, p)); volley(e, e.aim - .75, .25, 7, 5.5); } if (e.at > .5) fin(1.1); },
  charge({ e, a, move, fin }) { if (e.at < .06) e.aim = a; move(Math.sin(e.aim), Math.cos(e.aim), 13); for (const p of standing()) if (!e.hits.has(p) && dist(e, p) < 1.8) { e.hits.add(p); hitWho(p, 2 + bite(e), ang(e, p)); } if (e.at > .75 || e.bump && e.at > .12) { bump(e, 3, 0xff5030); volley(e, 0, TAU / 16, 16, 5.2); fin(1.3); } },
  ring({ e, mad, fin, every }) { if (every(.4, mad ? 4 : 3, n => volley(e, (n % 2) / 36 * TAU, TAU / 18, 18, 4.8))) fin(1.4); },
  spiral({ e, mad, fin, every }) { if (every(.07, 35, n => { const k = mad ? 3 : 2; volley(e, n * .27 % TAU, TAU / k, k, 5); e.aim += .27; })) fin(1.3); },
  fan({ e, a, turn, fin, every }) { turn(5); if (every(.28, 4, () => volley(e, a - .48, .16, 7, 7.5))) fin(1.2); },
  leap({ e, fin }) {                                 // chỉ dùng khi còn nửa máu: nhảy bổ rồi nứt lửa bốn hướng
    if (!e.done) { e.done = true; const p = e.tar ?? P; mark(p.x, p.z, 2.5, .95, 2); jump(e, p.x, p.z, .95); }
    if (e.at > 1 && !e.jump && !e.n) { e.n = 1; bump(e, 3, 0xff5030); const o = pick([0, TAU / 8]); for (let i = 0; i < 4; i++) { const q = o + i * TAU / 4, x = Math.sin(q), z = Math.cos(q); mark(e.x + x * 2, e.z + z * 2, .9, .5, 3, x * 1.3, z * 1.3, 8, .07); } }
    if (e.at > 1.7) fin(1.4);
  },
};
/* ========== MỘT BƯỚC MÔ PHỎNG (60 lần/giây) ========== */
function step(dt) {
  time += dt; clock += dt;
  let ix = (keys.has('KeyD') || keys.has('ArrowRight')) - (keys.has('KeyA') || keys.has('ArrowLeft')), iz = (keys.has('KeyS') || keys.has('ArrowDown')) - (keys.has('KeyW') || keys.has('ArrowUp')); const l = Math.hypot(ix, iz) || 1; ix /= l; iz /= l; if (touch.id !== null) { ix = touch.x; iz = touch.z; } if (overlay || P.pour) ix = iz = 0;
  stepZones(dt); stepBombs(dt); stepSpikes(); stepTraps(dt); stepMarks(dt); stepWalls(dt); stepPortal(dt); stepSecret(dt); stepKegs(dt);
  for (const k of ['cd', 'dash', 'dashWait', 'rage', 'rageWait', 'safe', 'swing', 'chill', 'mcd', 'mwait', 'guard', 'clank', 'burstWait', 'haste', 'bRun', 'bRage', 'bHot', 'bTiny', 'blitz', 'claw', 'shade', 'fierce']) P[k] = Math.max(0, (P[k] || 0) - dt);
  if (P.bRage > 0) { P.rageWait = Math.max(0, P.rageWait - dt); P.mwait = Math.max(0, P.mwait - dt); } P.r = P.bTiny > 0 ? .19 : .34; if (P.bHot > 0 && Math.random() < dt * 14) fx.flame(P.x + rnd(-.2, .2), rnd(.3, 1.2), P.z, .35); if (P.bRun > 0 && Math.hypot(P.vx, P.vz) > 3 && Math.random() < dt * 30) fx.dust(P.x, P.z, 1, .6);
  stepSkill(P, dt); for (const q of [...later]) if ((q.t -= dt) <= 0) { later.splice(later.indexOf(q), 1); q.go(); }
  if (luck.length && state === 'play') stray(); if (state === 'play') { petStep(P, dt); crewStep(P, dt); if ((flushAt -= dt) <= 0) { flushAt = 1; flush(); } }
  if (state === 'play' && P.hp <= 0) { P.charge = 0; P.vx = P.vz = 0; const h = standing().some(p => p.mate && dist(p, P) < 1.7), q = savers().find(q => dist(q, P) < 1.15); P.rev = clamp(P.rev + (h ? dt / 2.5 : q ? dt / 3 : -dt / 4), 0, 1); if (q && !h && Math.random() < dt * 12) fx.add({ x: q.x + rnd(-.3, .3), y: .8, z: q.z, vx: (P.x - q.x) * 1.5, vz: (P.z - q.z) * 1.5, vy: .8, c: 0xff7a9a, s0: .34, s1: .12, life: .6 }); if (P.rev >= 1) { if (h || !q) revive(3); else wake(q); } else if (!coop && !savers().length) fatal(P.aim); }
  else if (state === 'play') {
    if (P.dash > 0) { const v = P.mount ? MOUNTS[P.mount.k].rush : P.lunge ? 23 : 15; if (P.lunge) plow(); P.vx = P.dx * v; P.vz = P.dz * v; if (P.mount) ram(); if (Math.random() < .6) spark(P.x, .2, P.z, 0xb9b2ae, 1, 1, .12, 1.5); }
    stepTile(dt); if (!(P.dash > 0)) { const c = idx(Math.round(P.x), Math.round(P.z)), slip = L.ice.has(c) && !P.steel, f = Math.min(1, dt * (slip ? 2.4 : 14)), s = P.speed * (P.claw > 0 ? 1.15 : 1) * (P.mount ? MOUNTS[P.mount.k].speed : 1) * (P.rage > 0 ? 1.12 : 1) * (P.guard > 0 ? .85 : 1) * (P.chill > 0 ? .62 : 1) * (P.charge > 0 ? .72 : 1) * (P.haste > 0 ? 1.45 : 1) * (P.bRun > 0 ? 2 : 1) * (P.tile === 'web' ? .55 : P.tile === 'bog' ? .6 : 1) * (slip ? 1.12 : 1); if (L.lava.has(c) && !P.steel) { P.hot += dt; if (Math.random() < .3) fx.flame(P.x, .1, P.z, .5); if (P.hot > .22) { P.hot = -.75; hitPlayer(1, Math.atan2(P.vx, P.vz)); } } else P.hot = Math.min(P.hot + dt, 0); if (P.chill > 0 && Math.random() < .2) spark(P.x + rnd(-.3, .3), .7, P.z + rnd(-.3, .3), 0xc8f4ff, 1, .4, .07, 1.5); P.vx += (ix * s - P.vx) * f; P.vz += (iz * s - P.vz) * f; }
    if (P.pour) pourWalk(dt); for (let n = Math.ceil(Math.hypot(P.vx, P.vz) * dt / .2) || 1, i = n; i--;) { P.x += P.vx * dt / n; P.z += P.vz * dt / n; L.push(P); } trigger(dt);   // lướt nhanh thì chia nhỏ bước, kẻo xuyên cửa đang khóa
    P.calm += dt; if (P.ar >= P.maxAr) P.calm = 0; else if (P.calm >= ARMOR_WAIT) { P.calm = 0; P.ar = Math.min(P.maxAr, P.ar + 1); num(P.x, P.z, '+1 giáp', '#c9d2e0'); spark(P.x, .8, P.z, 0x9fc0ff, 5, 2, .1, 2, .5); }
    const r = L.roomAt(P.x, P.z); if (r) { if (r !== room || !r.seen) { room = r; r.seen = true; hudSlow(); } }
  }
  if (auth() && state === 'play' && !arena) for (const p of standing()) { const r = L.roomAt(p.x, p.z, 1); if (r && !r.done) { enterRoom(r, p); break; } }
  if (coop?.host && state === 'play') { downT = standing().length || awake().some(p => p === P ? savers().length : p.aid) ? 0 : downT + dt; if (downT > 1.2) end(false); }
  if (auth()) for (const s of [...spawns]) if ((s.t -= dt) <= 0) { spawns.splice(spawns.indexOf(s), 1); spawn(s); }
  if (arena && auth() && state === 'play') { if ((flowAt -= dt) <= 0) { flowAt = .25; L.updateFlow(standing(), arena); } if (!enemies.length && !spawns.length) { if (arena.waves > 0) wave(arena); else clearRoom(arena); } }
  for (const e of [...enemies]) { e.swing = Math.max(0, (e.swing || 0) - dt); if (!e.dead && state === 'play') { if (e.bub) e.bub.visible = e.hp > e.maxHp * .5; if (e.d.boss) stepBoss(e, dt); if (e.el) eliteStep(e, dt); if (e.fear > 0 !== !!e.fw) { e.fw = e.fear > 0; if (e.fw) { num(e.x, e.z, 'Sợ!', '#c9b4ff'); fx.star(e.x, 1.2, e.z, 0xb9a0ff, 1.3, .14); } } if (e.weak > 0 !== !!e.ww) { e.ww = e.weak > 0; if (e.ww) num(e.x, e.z, 'Dễ tổn thương', '#ff9ac0'); } if (e.fear > 0 && Math.random() < dt * 9) spark(e.x, 1.3, e.z, 0xd8e8ff, 1, 1.6, .08, 3, .5); if (auth()) { if (!status(e, dt)) continue; think(e, dt); } else follow(e, dt); if ((e.burn > 0 || e.poison > 0) && Math.random() < dt * 14) spark(e.x, .8, e.z, e.burn > 0 ? 0xff9a30 : 0x9fe04a, 1, 1, .11, 3, .5); if (e.burn > 0 && Math.random() < dt * 22) fx.flame(e.x, rnd(.4, 1.1), e.z, .55); if (e.wind > 0 && e.wind < 1 && (e.d.boss || ['mage', 'brute', 'shaman', 'yeti', 'crystal', 'salam'].includes(e.kind)) && Math.random() < dt * 25) spark(e.x, e.kind === 'brute' ? .1 : 1.3, e.z, e.kind === 'mage' ? 0xc45cff : e.kind === 'shaman' ? 0x7dff9a : e.d.boss ? e.d.col : e.d.wild ? BODY[e.kind] : 0x9a8a78, 1, 2, .12, 2); } else e.vx = e.vz = 0; }
  stepChains();
  for (const s of [...shots]) {
    s.t += dt; if (s.orbit) { stepWard(s, dt); continue; } s.x += s.vx * dt; s.z += s.vz * dt; s.o.position.set(s.x, .75, s.z);
    if (s.shot === 'word') { s.o.quaternion.copy(camera.quaternion); s.o.position.y = .95 + Math.sin(s.t * 14) * .08; s.o.scale.setScalar(Math.min(1, .35 + s.t * 5) * (s.big ? 1.7 : 1)); s.o.material.opacity = Math.min(1, (s.life - s.t) * 6); } if (s.shot === 'rainbow') bowStep(s);
    if (s.shot === 'axe' || s.w?.boomer) { if (s.shot === 'axe') s.o.rotation.y += dt * 22; if (s.t > (s.w.boomer ?? .5) && !s.back) turnBack(s); if (s.back) { const a = ang(s, s.by); s.vx = Math.sin(a) * 15; s.vz = Math.cos(a) * 15; if (dist(s, s.by) < .6 || s.t > 5) { kill(s); continue; } } }
    if (s.w?.tesla) coil(s, dt);
    if (s.w?.home) { let b = null, bd = 7; for (const e of enemies) { const d = dist(e, s); if (d < bd && !phased(e) && !s.hit.has(e)) { b = e; bd = d; } } if (b) { const a = Math.atan2(s.vx, s.vz), n = a + clamp(wrap(ang(s, b) - a), -dt * 7, dt * 7); s.vx = Math.sin(n) * s.speed; s.vz = Math.cos(n) * s.speed; s.o.rotation.y = n; } }
    if (s.w?.spin) s.o.rotation.y += dt * s.w.spin; if (s.shot === 'phoenix') fx.flame(s.x, .75, s.z, .55); if (s.gen > 0 && s.t > .2) { splitShot(s); kill(s); continue; }
    if (s.shot === 'spark' && Math.random() < .25) fx.burst(s.x, .75, s.z, 0xfff0a0, rnd(0, TAU), 1, 5, 3);
    if (s.shot === 'bone' || s.shot === 'foebone') s.o.rotation.y += dt * 14; if (s.shot === 'moon') { s.o.material.opacity = Math.min(.85, (s.life - s.t) * 4); if (Math.random() < .5) spark(s.x, .7, s.z, s.c ?? 0xff8a30, 1, 1.5, .11, 2, .4); } if (s.shot === 'hex' && Math.random() < .5) spark(s.x, .8, s.z, 0x9dff4a, 1, .5, .1, 1, .4); if (s.shot === 'fire') { fx.flame(s.x, .7, s.z, .7); if (Math.random() < .12) fx.smoke(s.x, s.z, 1, .5, 0x5a504a, .3, .7); }
    const cx = Math.round(s.x), cz = Math.round(s.z);
    if (s.bn > 0 && L.solid(cx, cz)) { bounceShot(s, dt); continue; }
    if (L.solid(cx, cz) && !s.back || s.t > s.life) { const p = [...L.props.values()].find(p => p.x === cx && p.z === cz); if (p && p.kind !== 'pillar' && (s.foe ? auth() && p.kind !== 'crack' : !s.ghost)) breakProp(p, s.foe ? 2 : s.dmg); if (s.w?.boom) blast(s); else if (s.shot === 'axe' || s.w?.boomer) { turnBack(s); continue; } else spark(s.x, .75, s.z, s.foe ? 0xff5570 : s.shot === 'ice' ? 0xa8ecff : 0xe8dfc6, 4, 2.5, .08), fx.star(s.x, .8, s.z, s.foe ? 0xff5570 : HITC[s.w?.fx] ?? 0xfff0d0, .7, .08); kill(s); continue; }
    if (s.foe && state === 'play' && shielded(s)) continue;
    if (s.keg) { const e = enemies.find(e => !phased(e) && dist(s, e) < e.r + s.r + .08); if (e) { if (auth()) hurt(e, 8, Math.atan2(s.vx, s.vz), 4); kill(s); continue; } }
    if (s.foe) { if (dist(s, P) < P.r + s.r - .06 && P.dash <= 0 && P.hp > 0 && state === 'play') { hitPlayer(s.dmg, s.a, s.shot === 'shard'); kill(s); } else for (const m of mates.values()) if (m.hp > 0 && !m.dash && dist(s, m) < m.r + s.r - .06) { kill(s); break; } }
    else if (s.back && s.w.boomer && !s.w.pierce) continue;   // sách bay về thì không đánh nữa
    else for (const e of [...enemies]) if (!phased(e) && !s.hit.has(e) && dist(s, e) < e.r + s.r + .08) { if (e.el === 5 && e.on) { mirrored(s, e); break; } s.hit.add(e); if (s.w.boom) { blast(s); kill(s); break; } if (s.ghost) spark(s.x, .8, s.z, 0xe8dfc6, 3, 2.5, .08); else hurt(e, s.dmg, Math.atan2(s.vx, s.vz), s.w.kb, s.fx ?? s.w.fx); if (s.w.slap) { sfxAt(e, s.w.slap, s.ghost ? .4 : .8); num(e.x, e.z, 'BỐP!', '#fff0b0'); fx.star(s.x, 1, s.z, 0xfff0c0, 1.5, .13); if (s.shot === 'book') spark(s.x, 1, s.z, 0xfff6e0, 7, 3.4, .14, 3, .7); } if (s.w.boomer && !s.w.pierce) { turnBack(s); break; } if (s.shot === 'egg') spark(s.x, .8, s.z, 0xffd040, 4, 3, .1, 4, .4); if (s.gen > 0) { splitShot(s); kill(s); break; } if (s.w.rebound && s.bn > 0) { knock(s, e); break; } if (s.hop > 0 && hopShot(s)) break; if (!s.w.pierce && !s.pierce) { kill(s); break; } }
  }
  for (const p of [...pickups]) {
    p.t += dt; const d = dist(p, P); if (p.t > .45 && d < (arena ? 2.6 : 9) && state === 'play' && P.hp > 0) { const a = ang(p, P), v = 5 + p.t * 5; p.vx = Math.sin(a) * v; p.vz = Math.cos(a) * v; } else { p.vx *= Math.exp(-dt * 4); p.vz *= Math.exp(-dt * 4); }
    p.vy -= 12 * dt; p.y = Math.max(.16, p.y + p.vy * dt); p.x += p.vx * dt; p.z += p.vz * dt; if (p.t < .45) L.push(p); p.o.position.set(p.x, p.y, p.z); p.o.rotation.set(p.kind === 'coin' ? 1.2 : 0, time * 4 + p.x, 0);
    if (d < .55 && p.t > .3 && state === 'play' && P.hp > 0) collect(p);
  }
  shake = Math.max(0, shake - dt * 1.9);
}

/* ========== VẼ ========== */
const cam = { x: 0, z: 0 }, ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.75), m2 = new THREE.Vector2(); let lampT = 0;
let flushAt = 1, coinN = 0, coinAt = 0, ghostT = 0, heartT = 0;
const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
// Bước chân: bụi và tiếng, theo nhịp chân của dáng chạy
function feet(u, own) { const n = Math.floor((u.walk || 0) / Math.PI); if (n === u.stepN) return; u.stepN = n; if (Math.hypot(u.vx, u.vz) < 2.4 || u.dash) return; fx.dust(u.x, u.z, 1, u.d ? u.r * 1.3 : .38); if (own) sfx('step'); else if (u.d?.boss) { sfxAt(u, 'stomp'); if (near2(u, 9)) shake = Math.max(shake, .07); } }
// Quái: hiện ra thì nảy lên, trúng đòn thì bẹp lại, lấy đà thì có tiếng, đóng băng thì phủ sương
function spookStep(e, dt) {                           // ẩn: gần như trong suốt, chỉ còn đôi mắt. Sắp hiện: chớp nháy và có vòng sáng thu lại dưới chân
  if (!!e.on !== !!e.gone) { veil(e, !!e.on); if (!e.on) { e.told = false; fx.star(e.x, 1, e.z, 0xc8d8ff, 2.2, .16); ring(e.x, e.z, 0xb9a0ff, 1.7, .35); fx.light(e.x, e.z, 0xb9a0ff, 16, .3); sfxAt(e, 'orb', .7, 1.5); } }
  if (e.on) { const w = e.wind || 0; for (const m of e.model.mats) m.opacity = w > 0 ? .16 + .5 * w * Math.abs(Math.sin(time * 22)) : .13; if (w > 0 && !e.told) { e.told = true; flat(ringGeo, 0xc8a8ff, e.x, e.z, .7, (m, k) => { m.position.set(e.x, .06, e.z); m.scale.setScalar(1.7 - k * 1.1); m.material.opacity = .35 + k * .6; }); } if (Math.random() < dt * 5) fx.smoke(e.x + rnd(-.3, .3), e.z + rnd(-.3, .3), 1, .7, 0xb8a8e8, .25, .3); }
}
function juice(e, dt) {
  const k = clamp((time - e.born) / .3, .05, 1), fat = e.el === 11 ? .85 : e.kind === 'oldshroom' ? 1 : 0, s = e.model.scale * (k < 1 ? Math.max(.05, back(k)) : 1) * (1 + fat * (e.sw = (e.sw || 0) + ((fat && e.wind || 0) - (e.sw || 0)) * Math.min(1, dt * 9))), q = (e.flash || 0) * (e.d.boss ? .4 : 1); e.model.root.scale.set(s * (1 + q * .13), s * (1 - q * .16), s * (1 + q * .13)); if (e.sw > .7) e.model.root.position.x += Math.sin(time * 60) * .05 * e.sw; if (e.d.ghost) spookStep(e, dt); if (e.kind === 'oldshroom' && e.wind > .05 && Math.random() < dt * 40) { const a = rnd(0, TAU), R = rnd(.9, 1.6); fx.add({ x: e.x + Math.sin(a) * R, y: rnd(.3, 1.6), z: e.z + Math.cos(a) * R, vx: -Math.sin(a) * R * 3, vz: -Math.cos(a) * R * 3, c: 0xff5a78, s0: .12, s1: .34, life: .3 }); }
  if (e.frozen > 0 && !e.ice) { e.ice = true; fx.ice(e.x, e.z, e.r * 2.4); sfxAt(e, 'freeze'); } else if (!(e.frozen > 0) && e.ice) { e.ice = false; spark(e.x, .7, e.z, 0xc8f4ff, 12, 5, .15, 4); sfxAt(e, 'shatter', .8); }
  if (e.jv > 0) { e.jv -= dt; e.model.root.position.x += rnd(-.07, .07); e.model.root.position.z += rnd(-.05, .05); if (Math.random() < dt * 26) { const a = rnd(0, TAU), b = a + rnd(1.5, 3), r = e.r * 1.1; beam(e.x + Math.sin(a) * r, rnd(.2, .7), e.z + Math.cos(a) * r, e.x + Math.sin(b) * r, rnd(.8, 1.5), e.z + Math.cos(b) * r, .035, true); } }
  const w = e.wind > 0; if (w && !e.wnd && (e.d.boss || ['brute', 'yeti', 'salam'].includes(e.kind))) { sfxAt(e, 'windup', e.d.boss ? 1 : .6, e.d.boss ? 1 : 1.35); fx.add({ x: e.x, y: 1, z: e.z, c: e.d.col ?? 0xffb060, s0: e.r * 7, s1: e.r * 1.5, a: .5, life: .4 }); } e.wnd = w;
  if (w && e.d.boss && Math.random() < dt * 60) { const a = rnd(0, TAU), d = rnd(1.4, 2.6) + e.r, t = .36; fx.add({ cell: TAIL, flat: 1, x: e.x + Math.sin(a) * d, y: rnd(.2, 1.4), z: e.z + Math.cos(a) * d, vx: -Math.sin(a) * d / t * .8, vz: -Math.cos(a) * d / t * .8, c: e.d.col, rot: a + Math.PI, s0: .2, s1: .06, long: .9, life: t, a: .9 }); if (Math.random() < .5) soul(e, e.x + rnd(-.6, .6), rnd(.6, 2), e.z + rnd(-.6, .6), .6 + e.wind * .4); }   // lấy đà: hút sáng vào người
  if (['brute', 'boss', 'gobking', 'skelking', 'yeti', 'treant', 'dragon', 'golem'].includes(e.kind) && !e.jump) feet(e);
}
// Xác: ngã xuống rồi vỡ thành mảnh. Trùm nổ vài nhịp trước khi tan
function shatter(c) { spark(c.x, .5, c.z, c.col, c.big ? 40 : 11, c.big ? 9 : 4.5, c.big ? .34 : .2, 5, .8); fx.smoke(c.x, c.z, c.big ? 10 : 3, c.big ? 2.4 : .8, 0xb8aca0, .4); fx.glow(c.x, .6, c.z, c.col, c.r, c.r * 4, .22, .6); if (c.ooze) fx.scar(SPLAT, c.x, c.z, c.r * 3.6, 0x4a7a22, 7); if (c.big) boom(c.x, c.z, 3.4, 0xffb060); else sfxAt(c, 'pop', .8, clamp(.4 / c.r, .75, 1.3)); }
let posed = false;
function visuals(dt) {
  if (state === 'play' && P.hp > 0 && !overlay && touch.on) autoAim(dt);
  else if (state === 'play' && P.hp > 0 && !overlay) { ray.setFromCamera(m2.set(mouse.x / innerWidth * 2 - 1, 1 - mouse.y / innerHeight * 2), camera); if (ray.ray.intersectPlane(ground, v3)) P.aim = Math.atan2(v3.x - P.x, v3.z - P.z), P.aimD = Math.hypot(v3.x - P.x, v3.z - P.z); }
  for (const m of mates.values()) { const g = Math.min(m.age, .15), x = m.tx + m.vx * g, z = m.tz + m.vz * g, k = Math.hypot(x - m.x, z - m.z) > 4 ? 1 : Math.min(1, dt * 16); m.x += (x - m.x) * k; m.z += (z - m.z) * k; m.swing = Math.max(0, (m.swing || 0) - dt); for (const k of ['blitz', 'claw', 'shade']) m[k] = Math.max(0, (m[k] || 0) - dt); stepSkill(m, dt); if (m.follow && (m.follow.t -= dt) <= 0) { const f = m.follow; m.follow = null; if (m.hp > 0 && state === 'play' && m.sd === L.seed) { m.hnd = 2; m.side = -1; strike(m, f.id, f.q); } } if (m.hp > 0) { m.model.root.rotation.set(0, 0, 0); poseSteed(m, dt); poseUnit(m, dt); } else lie(m); fury(m, m.rage && m.hp > 0, dt); dome(m, m.guard && m.hp > 0, dt); }
  if (P.hp <= 0 && (coop || state === 'play')) lie(P); else if (coop) P.model.root.rotation.set(0, 0, 0);
  if (P.hp > 0) { if (P.safe > 0 && !(P.shade > 0)) P.flash = Math.max(P.flash || 0, .3 + Math.sin(P.safe * 40) * .3); if (P.pour) pourStep(dt); poseSteed(P, dt); poseUnit(P, dt); feet(P, true); } for (const m of mates.values()) if (m.steed && m.hp <= 0) m.steed.model.root.visible = false; fury(P, P.rage > 0 && P.hp > 0, dt); dome(P, P.guard > 0 && P.hp > 0, dt); if (state === 'play') { if (P.charge > .08) chargeFx(P, P.charge, dt); for (const m of mates.values()) if (m.charge && m.hp > 0) chargeFx(m, .7, dt); } for (const e of enemies) { poseUnit(e, dt); juice(e, dt); }
  for (const m of mates.values()) if (m.hp > 0) feet(m);
  poseCrew(P, dt); shrink(P, P.bTiny > 0); bubbles(P, P.bubble > 0 && P.hp > 0); for (const m of mates.values()) { crewStep(m, dt); poseCrew(m, dt); shrink(m, m.tiny); } for (const m of mates.values()) petStep(m, dt); for (const u of [P, ...mates.values()]) { if (u.petU) { poseUnit(u.petU, dt); u.petU.model.root.position.y += lift(u.petU); } if (!L.floor && state !== 'menu') u.model.root.position.y += lift(u) + bedUp(u); }
  if ((ghostT -= dt) <= 0) { ghostT = phone ? .08 : .045; for (const u of [P, ...mates.values()]) if (u.dash && u.hp > 0 && state === 'play') { if (u.steed) fx.ghost(u.steed.model.root, 0xffd070); fx.ghost(u.model.root, TEAM[u.mate ? u.c : coop ? coop.c : 0].ring); fx.dust(u.x, u.z, 1, .7); } }
  setMood(!arena || state !== 'play' && state !== 'pick' ? 'calm' : arena.type === 'boss' ? 'boss' : 'fight');
  for (const c of [...corpses]) { c.t += dt; const r = c.model.root, k = Math.min(c.t / .38, 1), b = c.k * Math.exp(-c.t * 5) * dt; c.x += Math.sin(c.a) * b * 2; c.z += Math.cos(c.a) * b * 2; r.visible = true; r.rotation.set(0, 0, 0); fall(c.model, c.t / .7, dt); r.position.set(c.x, (FLY[c.model.kind] ?? 0) * Math.max(0, 1 - c.t * 3), c.z); for (const m of c.model.mats) m.emissiveIntensity = Math.max(0, 1 - c.t * 6); if (c.big) { const n = [.2, .5, .8, 1.05].filter(t => c.t > t).length; if (n > (c.n ?? 0)) { c.n = n; boom(c.x + rnd(-1, 1), c.z + rnd(-1, 1), 1.3, 0xffa040); } } if (c.t > (c.big ? 1.35 : .62) && !c.keep) { shatter(c); scene.remove(r); corpses.splice(corpses.indexOf(c), 1); } }
  for (const g of L.gates.values()) { const to = g.room.locked ? 1 : 0; if (g.up !== to) { g.up = clamp(g.up + Math.sign(to - g.up) * dt * 5, 0, 1); g.o.position.y = -1.7 * (1 - g.up); g.o.visible = g.up > 0; } }
  forgeStep(dt);
  for (const t of [...things]) { if (t.anim) t.anim(t, dt); if (t.kind === 'mount') poseUnit(t.u, dt); if (t.open < 1) { t.open = Math.min(1, t.open + dt * 4); t.o.lid.rotation.x = -1.9 * t.open; } if (t.kind === 'weapon') { t.o.w.rotation.y += dt * 1.6; t.o.w.position.y = .35 + Math.sin(time * 3) * .06; } if (t.kind === 'portal') { const o = t.o, k = t.on; o.lit.color.setScalar(.22 + k * (.9 + Math.sin(time * 3) * .2)); o.swirl[0].rotation.z = -time * 1.5; o.swirl[1].rotation.z = -time * 2.7; o.swirl[0].material.opacity = k; o.swirl[1].material.opacity = k * .75; o.core.material.opacity = k * (.75 + Math.sin(time * 5) * .2); for (const s of [...o.swirl, o.core]) s.visible = k > .02; o.bars.visible = k < 1; o.bars.position.y = -3.4 * k; o.pad.material.opacity = .22 + k * (.62 + Math.sin(time * 3) * .16); o.beam.visible = k > .02; o.beam.material.opacity = k * (.4 + Math.sin(time * 2.3) * .1); o.arrows.forEach((a, i) => { a.visible = k > .5; a.material.opacity = .15 + .85 * Math.max(0, Math.sin(time * 5 - i * 1.1)); }); if (Math.random() < dt * 22 * k) { const q = rnd(0, TAU); spark(t.x + Math.sin(q) * 1.2, .1, t.z + Math.cos(q) * 1.2, Math.random() < .5 ? 0x8fdcff : 0xb98bff, 1, .2, .1, 6, 1); } } }
  // đuốc
  if ((lampT -= dt) < 0) { lampT = .3; const n = [...L.torches].sort((a, b) => dist(a, cam) - dist(b, cam)); lamps.forEach((l, i) => { const t = n[i]; if (t) l.position.set(t.x, 1.7, t.z + .3); l.on = t && dist(t, cam) < 20; }); }
  lamps.forEach((l, i) => l.intensity = l.on ? 11 + Math.sin(time * 11 + i * 2) * 1.3 + Math.sin(time * 23 + i) * .9 : 0);
  for (const t of L.torches) if (t.o.flame && Math.abs(t.x - cam.x) < 16) { t.o.flame.scale.set(1 + Math.sin(time * 13 + t.x) * .12, 1 + Math.sin(time * 17 + t.x * 3) * .22, 1); if (Math.random() < dt * 3) spark(t.x, 1.6, t.z, 0xffa040, 1, .25, .05, 2.2, .7); }
  // hạt
  let i = 0; for (let k = parts.length - 1; k >= 0; k--) { const p = parts[k]; p.t += dt; if (p.t > p.life) { parts.splice(k, 1); continue; } p.vy -= 9 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < .05) { p.y = .05; p.vy *= -.35; p.vx *= .6; p.vz *= .6; } dm.position.set(p.x, p.y, p.z); dm.rotation.set(p.rot + p.t * 6, p.rot, p.t * 5); dm.scale.setScalar(p.size * (1 - p.t / p.life)); dm.updateMatrix(); pm.setMatrixAt(i, dm.matrix); pm.setColorAt(i++, cc.set(p.c)); }
  pm.count = i; pm.instanceMatrix.needsUpdate = true; pm.instanceColor.needsUpdate = true;
  if (!L.floor && L.rooms[1]) { const k = P.x > L.rooms[1].cx - 11 ? 1 : 0, f = Math.min(1, dt * 2.5); sun.intensity += (L.theme.light + k * .9 - sun.intensity) * f; }   // ra vườn thì nắng hơn
  if (L.boost) L.boost.offset.y = -time * .9; if (L.hot) L.hot.material.map.offset.set(time * .012, Math.sin(time * .3) * .03); fx.frame(dt, { cam, time, shots, torches: L.torches, zones, lamp: L.theme.lamp, air: L.theme.wild, fog: L.theme.fog });
  for (const d of [...decals]) { d.t += dt; const k = d.t / d.life; if (k >= 1) { scene.remove(d.o); d.o.material.dispose(); d.o.own?.dispose(); decals.splice(decals.indexOf(d), 1); } else d.fn(d.o, k); }
  // máy quay
  const f = 1 - Math.exp(-dt * 7); let ax = state === 'play' && !touch.on ? (mouse.x / innerWidth - .5) * 2.6 : 0; const az = state === 'play' && !touch.on ? (mouse.y / innerHeight - .5) * 2 : 0; if (state === 'menu') ax = -3.4; cam.x += (P.x + ax - cam.x) * f; cam.z += (P.z + az - cam.z) * f;
  { const d = Math.exp(-dt * 16); camK.x = clamp(camK.x * d, -.4, .4); camK.z = clamp(camK.z * d, -.4, .4); } const on = cfg.shake ? 1 : 0, s = shake * shake * 1.6 * on, sx = rnd(-s, s) + camK.x * on, sz = rnd(-s, s) + camK.z * on; zoom *= Math.exp(-dt * 9); { const v = 38 - zoom * 1.9 * on; if (Math.abs(camera.fov - v) > .01) { camera.fov = v; camera.updateProjectionMatrix(); } } const far = Math.max(1, 1.35 / camera.aspect); camera.position.set(cam.x + sx, 17.2 * far, cam.z + 9.4 * far + sz); camera.lookAt(cam.x + sx, 0, cam.z + sz);
  if (state === 'menu') {                            // màn hình đầu: máy quay hạ thấp, nhìn thẳng nhân vật
    const wide = innerWidth >= 720 && innerWidth >= innerHeight || innerWidth >= 560 && innerHeight <= 520, h = wide ? 5.6 : 5.7; P.z = L.rooms[0].cz - 1.5; P.aim = wide ? -.25 : 0; camera.position.set(P.x + Math.sin(time * .25) * .25, 2.5, P.z + h); camera.lookAt(P.x, .95, P.z); camera.setViewOffset(innerWidth, innerHeight, wide ? -innerWidth * .22 : 0, wide ? 0 : innerHeight * .13, innerWidth, innerHeight); posed = true;
  } else if (posed) { posed = false; camera.clearViewOffset(); }
  sun.position.set(cam.x - 7, 17, cam.z + 5); sun.target.position.set(cam.x, 0, cam.z);
  hud(dt);
}
const bar = (id, v, m) => { $(id).firstElementChild.style.transform = `scaleX(${clamp(v / m, 0, 1)})`; };
let icons = {};
// Biểu tượng chiêu của bốn nhân vật: hai kiếm, tia sét, ba dao, thánh giá tỏa sáng
const FIST = 'M4 9.500C4 7.500 5.500 6.500 7 7V5.500C7 3.500 10 3.500 10.500 5.200 11 3.300 14 3.300 14.300 5.300 15 3.800 17.500 4.200 17.600 6.300 19 5.600 20.500 6.600 20.500 8.500V13c0 3-1.500 4.500-3 5.500V22H8v-3.500C5.500 17 4 14.500 4 12zM7 10v2h6.500c1.500 0 1.500 2.200 0 2.200H11v1.600h3c3.500 0 3.500-5.800 0-5.800z';
const SKILL_ICON = ['M2 2l5 1 7.6 7.6-2 2L5 5zM22 2l-5 1L6.8 13.2l-1.6-1.6-1.6 1.6 2.3 2.3L2 19.4 4.6 22l3.9-3.9 2.3 2.3 1.6-1.6-1.6-1.6L21 7zM13.6 15.2l2-2 1.6 0 1.6-1.6 1.6 1.6-2.3 2.3L22 19.4 19.4 22l-3.9-3.9-2.3 2.3-1.6-1.6z', 'M14 1L4 14h6l-2 9L20 9h-7z', 'M12 1l2.4 5v8H9.6V6zM8.6 15h6.8v2h-2.3v6h-2.2v-6H8.6zM3.2 5.2l4 2.4 1.2 6.6-3.2 1.4-3-6.200zM20.800 5.200l-4 2.400-1.200 6.600 3.200 1.400 3-6.200zM5.200 17l2.600-1 1.800 4.600-2 .8zM18.800 17l-2.600-1-1.800 4.600 2 .8z', 'M10 5h4v4h4v4h-4v8h-4v-8H6V9h4zM11 0h2v3h-2zM3.500 2.500L5 1.100l2.200 2.200-1.400 1.400zM20.500 2.500L19 1.100l-2.200 2.200 1.400 1.400zM0 10h3.500v2H0zM20.500 10H24v2h-3.500z', 'M12 1l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V4zM10.7 6v4H7v2.600h3.700V18h2.600v-5.400H17V10h-3.700V6z', 'M22 2L9 11l-2-1-1.500 1.500 2 2L2 19l3 3 5.500-5.500 2 2L14 17l-1-2zM2 3l8 2-7 2zM2 9l5 1-5 2z', 'M12 1l3.500 6H13v9h-2V7H8.500zM4 6l2.500 4.500H5V18H3v-7.500H1.500zM20 6l2.500 4.500H21V18h-2v-7.500h-1.500zM8 18l4 5 4-5z', 'M3 1c5 5 6 12 3 21C5 14 4 8 3 1zM10 1c5 5 6 12 3 21-1-8-2-14-3-21zM17 1c5 5 6 12 3 21-1-8-2-14-3-21z', 'M6 22v-6L2 11l2-2 3 2.500V4h2.300v6h1V1.500h2.300V10h1V3h2.300v7.500h1V6H19v10l-3 6z', '', 'M8 1h8v9h4l-8 8-8-8h4zM1 20h6l2 3H1zM23 20h-6l-2 3h8z', 'M11 0h2v4l3-2v3l-3 2v3.300l3-1.700V5.500l2.500-1.500v3l3.500-.5-1 2.500-3 1.500 3 1.500 1 2.500-3.500-.5v3L16 15.500v-3.100l-3-1.700V14l3 2v3l-3-2v7h-2v-7l-3 2v-3l3-2v-3.300l-3 1.700v3.100L5.500 17v-3l-3.500.5L3 12l3-1.500L3 9 2 6.500l3.500.5V4L8 5.500v3.100l3 1.700V7L8 5V2l3 2z', 'M5 20a4 4 0 010-8 5 5 0 012-8 6 6 0 0110 1 5 5 0 013 8 4 4 0 01-1 7z', 'M12 1l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 7-2-7-5 2 2-5-5-2 5-2-2-5 5 2z', 'M9 3l10 3v6c0 5-4 8-8 10V3zM1 6h6v2.500H1zM0 11h7v2.500H0zM2 16h6v2.500H2z', 'M12 1C6 1 4 6 4 11v12l3-3 2.500 3 2.500-3 2.500 3 2.500-3 3 3V11c0-5-2-10-8-10zM8 9l3 1.500L8 12zM16 9v3l-3-1.500z', 'M4 1h2v8h2l-3 5-3-5h2zM11 6h2v8h2l-3 5-3-5h2zM18 1h2v8h2l-3 5-3-5h2zM3 21h18v2H3z', 'M2 9h5l7-7v20l-7-7H2zM16 7c3 3 3 7 0 10zM19 3c5 5 5 13 0 18z', 'M12 2a10 10 0 1010 10h-3a7 7 0 11-7-7zM12 8a4 4 0 104 4h-2.500A1.500 1.500 0 1112 10.500zM16 1h6v6z'];
// Biểu tượng của thú cưỡi: [đánh thường, chiêu lớn]
const MOUNT_ICON = {
  stag: ['M20 3C9 3 4 9 4 15c0 1.500.3 3 1 4l-2 2 1.500 1.500L7 20c7 2 14-3 13-17zM7 17c2-5 5-8 9-10-3 3-6 6-7.500 10.500z', 'M12 1l2 7 6-4-4 6 7 2-7 2 4 6-6-4-2 7-2-7-6 4 4-6-7-2 7-2-4-6 6 4z'],
  wolf: ['M5 2c4 5 5 11 3 20C4 15 3 8 5 2zM12 2c4 5 5 11 3 20-4-7-5-14-3-20zM19 2c3.500 5 4 11 2 18-3-6-4-12-2-18z', 'M2 9h4l5-5v16l-5-5H2zM14 8c2 2 2 6 0 8l1.500 1.500c3-3 3-8 0-11zM18 5c4 4 4 10 0 14l1.500 1.500c5-5 5-12 0-17z'],
  bull: ['M7 4l7-1 6 5 1 8-6 5H7l-5-6 1-7z', 'M11 1l-2 7 4 3-3 5 3 7 1-7 4-3-4-4 1-8zM1 12l6 3-3 6zM23 11l-5 4 3 6z'],
  slime: ['M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z', 'M12 7a5 5 0 1 0 .1 0zM4 3a2.200 2.200 0 1 0 .1 0zM20 3a2.200 2.200 0 1 0 .1 0zM4 16.500a2.200 2.200 0 1 0 .1 0zM20 16.500a2.200 2.200 0 1 0 .1 0zM12 0a1.900 1.900 0 1 0 .1 0zM12 20a1.900 1.900 0 1 0 .1 0z'],
};
// Nút chiêu: đang nộ thì vòng đỏ cạn dần, đang chờ thì mờ và đếm giây, dùng được thì sáng vàng
function skillHud() {
  const b = $('tRage'), left = P.mount ? P.mwait : P.rageWait, full = P.mount ? P.mwaitMax || 1 : skillWait(), up = Math.max(P.rage, P.guard), on = !P.mount && up > 0, w = !on && left > 0, c = on ? 'on' : w ? 'wait' : 'set', s = on ? Math.ceil(up) : w ? Math.ceil(left) : ''; if (b.className !== c) b.className = c; b.style.setProperty('--p', (on ? up / 4 : w ? 1 - left / full : 1).toFixed(3)); const e = b.children[2]; if (e.textContent !== String(s)) e.textContent = s;
  const d = $('tDash'), k = P.dashWait > 0; d.classList.toggle('wait', k); d.style.setProperty('--p', (k ? 1 - P.dashWait / (P.dashMax || P.dashCd) : 1).toFixed(3));
}
// Nút dung hợp chỉ hiện khi hai món đang cầm ghép được
let fuseKey = '';
function fuseHud() {
  const [a, b] = P.guns, out = state === 'play' && P.hp > 0 && !P.fuse && !P.mount && mix(a, b), k = out ? a + b : ''; if (k === fuseKey) return; fuseKey = k; const e = $('bFuse'); e.hidden = !out; if (!out) return;
  [a, b, out].forEach((g, i) => { const m = e.querySelectorAll('img')[i]; m.src = icons[g]; m.alt = WEAPONS[g].name; }); e.style.setProperty('--c', RAR[WEAPONS[out].rar][1]); $('fName').textContent = WEAPONS[out].name; sfx('get');
}
function mixList() {
  const has = m => (state === 'pause' || overlay) && (P.guns.includes(m[0]) || P.guns.includes(m[1])), rows = [...MIX].sort((x, y) => has(y) - has(x) || WEAPONS[x[2]].rar - WEAPONS[y[2]].rar);
  $('mixRows').replaceChildren(...rows.map(m => { const li = document.createElement('li'), t = document.createElement('div'), n = document.createElement('b'), s = document.createElement('small'), im = g => { const i = new Image(); i.src = icons[g]; i.alt = ''; return i; }; n.textContent = WEAPONS[m[2]].name; n.style.color = RAR[WEAPONS[m[2]].rar][1]; s.textContent = `${WEAPONS[m[0]].name} + ${WEAPONS[m[1]].name}`; t.append(n, s); li.append(im(m[0]), '+', im(m[1]), '→', im(m[2]), t); li.classList.toggle('has', has(m)); return li; })); $('mix').showModal(); $('mix').scrollTop = 0;
}
function floorText() { const n = L.floor, s = mode === 1 ? `${place(n)} · ${mmss(clock)}` : n >= HARDEST ? place(n) : `Tầng ${n} / ${LAST}${mode ? ' · Thử thách ngày' : ''}`; if ($('floor').textContent !== s) $('floor').textContent = s; }
function hudSlow() {
  own();
  document.body.classList.toggle('hall', !L.floor); if (coop || !$('wait').hidden) waitUI();
  for (const [id, g] of [['tHit', P.guns[P.cur]], ['tSwap', P.guns[P.cur ^ 1]]]) { const b = $(id), im = b.firstChild; if (im.dataset.g !== g) { im.dataset.g = g; im.src = icons[g]; im.alt = WEAPONS[g].name; b.style.borderColor = RAR[WEAPONS[g].rar][1]; } } $('tHit').children[1].textContent = (P.mount ? MOUNTS[P.mount.k].shot : WEAPONS[P.guns[P.cur]]).mana || ''; { const k = P.mount?.k, M = MOUNTS[k], id = k ?? 's' + skillId(P), r = $('tRage'); if (r.dataset.k !== id) { r.dataset.k = id; r.querySelector('path').setAttribute('d', k ? MOUNT_ICON[k][1] : SKILL_ICON[skillId(P)]); r.setAttribute('aria-label', 'Chiêu ' + (k ? M.skill.name : skillOf(P.cls, P.sk).skill)); $('pad').classList.toggle('ride', !!k); $('tSwap').setAttribute('aria-label', k ? 'Xuống thú cưỡi' : 'Đổi vũ khí'); $('tHit').setAttribute('aria-label', k ? M.shot.name : 'Đánh'); if (k) { $('tHit').querySelector('path').setAttribute('d', MOUNT_ICON[k][0]); $('tHit').style.setProperty('--m', '#' + M.shot.w.col.toString(16).padStart(6, '0')); } } } { const bare = !P.mount && P.model.gun === 'fist'; $('pad').classList.toggle('bare', bare); if (bare) { $('tHit').querySelector('path').setAttribute('d', FIST); $('tHit').setAttribute('aria-label', 'Đánh tay không'); } else if (!P.mount) $('tHit').setAttribute('aria-label', 'Đánh'); } floorText();
  const g = $('map').getContext('2d'); g.clearRect(0, 0, 150, 126); const X = r => 25 + r.gx * 50, Z = r => 21 + r.gz * 42;
  const seenRoom = r => r !== L.secret || L.open; for (const r of L.rooms) if (r.seen) for (const o of r.links.filter(seenRoom)) { g.strokeStyle = '#7a6a52'; g.lineWidth = 5; g.beginPath(); g.moveTo(X(r), Z(r)); g.lineTo(X(o), Z(o)); g.stroke(); }
  for (const r of L.rooms) if (seenRoom(r) && (r.seen || r.links.some(o => o.seen))) { g.fillStyle = r === room ? '#f3d489' : r.seen ? '#a08c6a' : '#4a4150'; g.fillRect(X(r) - 15, Z(r) - 12, 30, 24); const c = r.type === 'boss' ? r.done ? '#a050ff' : '#c2362c' : r.type === 'secret' ? '#4fe0d0' : r.type === 'vault' ? r.done ? '#a050ff' : '#f3b52e' : r.type === 'treasure' && '#f3b52e'; if (c) { g.fillStyle = c; g.beginPath(); g.arc(X(r), Z(r), 6, 0, TAU); g.fill(); } }
  [...mates.values()].forEach((m, i) => { const r = L.roomAt(m.x, m.z); if (r) { g.fillStyle = '#' + TEAM[m.c].ring.toString(16).padStart(6, '0'); g.beginPath(); g.arc(X(r) - 8 + i * 8, Z(r) + 8, 3.5, 0, TAU); g.fill(); } });
}
/* ---------- bảng phòng chờ ---------- */
const hostMate = () => { let h = null; for (const m of mates.values()) if (m.d?.w && (!h || m.d.w.e > h.d.w.e || m.d.w.e === h.d.w.e && before(m, h))) h = m; return h; };
function pressReady() {
  if (!waiting() || state !== 'play' || phase !== 'wait') return;
  if (!coop.host) coop.ready = !coop.ready; else if ([...mates.values()].every(m => m.ready)) { coop.ready = true; phase = 'open'; } else return; sfx('ready'); waitUI(); send();
}
function waitUI() {
  const on = waiting() && state === 'play'; document.body.classList.toggle('waiting', waiting()); $('wait').hidden = !on; if (!on) return;
  const all = [{ name: coop.name, j: coop.j, peer: coop.me, c: coop.c, cls: P.cls, ready: coop.ready, host: coop.host, me: true }, ...[...mates.values()].map(m => ({ ...m, host: !coop.host && m === hostMate() }))].sort((a, b) => before(a, b) ? -1 : 1), left = all.filter(p => !p.host && !p.ready).length, open = phase === 'open';
  const key = JSON.stringify([all.map(p => [p.name, p.c, p.cls, p.ready, p.host, p.me]), open, touch.on]); if (key === waitKey) return; waitKey = key;
  $('wRows').replaceChildren(...[0, 1, 2, 3].map(i => { const p = all[i], d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'); if (p) { b.textContent = p.name + (p.me ? ' (bạn)' : ''); d.title = CLASS[p.cls]?.name ?? ''; d.style.borderColor = '#' + (TEAM[p.c] ?? TEAM[0]).ring.toString(16).padStart(6, '0'); s.textContent = p.host ? '♛ Chủ phòng' : p.ready || open ? '✔ Sẵn sàng' : 'Chưa sẵn sàng'; s.className = p.ready || p.host && !left ? 'ok' : ''; } else { b.textContent = 'Chỗ trống'; b.className = 'free'; } d.append(b, s); return d; }));
  $('wCls').hidden = open; const r = $('bReady'); r.disabled = open || coop.host && left > 0; r.classList.toggle('on', !coop.host && coop.ready || open);
  r.textContent = open ? 'Cổng đã mở' : coop.host ? left ? `Chờ ${left} người sẵn sàng` : 'Sẵn sàng, mở cổng' : coop.ready ? '✔ Đã sẵn sàng' : 'Sẵn sàng';
  $('wNote').textContent = open ? 'Đi vào vòng sáng trước cổng để vào hầm ngục.' : all.length < 2 ? net.web ? 'Gửi link mời cho bạn bè. Họ mở link là vào đội này.' : 'Gửi link này cho bạn bè. Họ bấm Chơi chung là vào đây.' : coop.host ? 'Mọi người sẵn sàng thì bạn mở cổng được.' : coop.ready ? 'Đang chờ chủ phòng mở cổng.' : `Chọn nhân vật rồi bấm Sẵn sàng${touch.on ? '' : ' (phím R)'}.`;
}
let waitKey = '';
/* ---------- hướng dẫn ván đầu: mỗi bài chỉ hiện khi cần tới, làm được thì thôi ---------- */
const LESSON = {
  move: { on: () => true, pc: ['Di chuyển', 'Bấm W A S D để chạy. Đi qua cửa để tìm quái.'], tap: ['Di chuyển', 'Kéo ngón tay ở nửa trái màn hình để chạy.'] },
  hit: { on: () => foe(), at: () => foe(), cue: 'tHit', pc: ['Đánh quái', 'Đưa chuột vào quái, giữ chuột trái để đánh liên tục.'], tap: ['Đánh quái', 'Giữ nút vũ khí to, nhân vật tự ngắm quái.'] },
  rage: { on: () => foe(7) && !P.mount && (P.rageWait <= 0 || P.rage > 0 || P.guard > 0), cue: 'tRage' },
  chest: { on: () => loot(t => t.kind === 'chest'), at: () => loot(t => t.kind === 'chest'), pc: ['Mở rương', 'Lại gần rương rồi bấm E. Vàng và mana tự bay vào người.'], tap: ['Mở rương', 'Lại gần rương rồi chạm ô Mở rương.'] },
  pick: { on: () => loot(good), at: () => loot(good), pc: ['Nhặt đồ', 'Đứng cạnh món đồ rồi bấm E. Bạn mang được hai vũ khí, bấm Q để đổi.'], tap: ['Nhặt đồ', 'Lại gần rồi chạm ô tên món đồ. Nút nhỏ để đổi vũ khí.'] },
};
const foe = (R = 11) => { let b = null, d = R; for (const e of enemies) { const k = dist(e, P); if (k < d) { d = k; b = e; } } return b; }, good = t => t.kind === 'weapon' && !P.mount || t.kind === 'potion';
const loot = f => { if (arena) return null; let b = null, d = 6; for (const t of things) { const k = dist(t, P); if (k < d && !t.used && f(t)) { d = k; b = t; } } return b; };
const coach = { did: new Set(), cur: null, ok: 0, n: 0, kills: 0, x: 0, z: 0 };
try { for (const k of JSON.parse(localStorage.getItem('hiepsi-huongdan') || '[]')) if (LESSON[k]) coach.did.add(k); } catch { }
const coachSave = () => { try { localStorage.setItem('hiepsi-huongdan', JSON.stringify([...coach.did])); } catch { } };
function learned(k) { if (coach.did.has(k)) return; coach.did.add(k); coachSave(); if (coach.cur === k) { coach.ok = 1; sfx('ready'); } }
function coachStep(dt) {
  const box = $('coach'), live = state === 'play' && !overlay && L.floor > 0 && P.hp > 0; let k = coach.cur;
  if (live && coach.did.size < 5 && !coach.ok) {
    if (k === 'move') { coach.n += Math.min(1, Math.hypot(P.x - coach.x, P.z - coach.z)); if (coach.n > 3) learned(k); }
    if (k === 'hit') { if (mouse.down) coach.n += dt; if (coach.n > 0 && kills > coach.kills) learned(k); }
  }
  coach.x = P.x; coach.z = P.z;
  if (coach.ok > 0) { if ((coach.ok -= dt) <= 0) { coach.ok = 0; coach.cur = null; } }
  else { const c = k && !coach.did.has(k) && LESSON[k].on() ? k : null; coach.cur = live ? c ?? (Object.keys(LESSON).find(i => !coach.did.has(i) && LESSON[i].on()) || null) : null; if (coach.cur && coach.cur !== k) { coach.n = 0; coach.kills = kills; } }
  k = live ? coach.cur : null; const S = LESSON[k], done = coach.ok > 0, key = k ? k + done + touch.on + skillId(P) : '';
  if (box.dataset.k !== key) {
    box.dataset.k = key; box.hidden = !k; box.classList.toggle('ok', done); for (const b of ['tHit', 'tRage']) $(b).toggleAttribute('data-cue', !!k && !done && S.cue === b);
    if (k) { const [h, t] = k === 'rage' ? [skillId(P) ? 'Dùng chiêu ' + skillOf(P.cls, P.sk).skill : 'Nổi cơn cuồng nộ', `${touch.on ? 'Chạm nút đang sáng' : 'Bấm chuột phải'}: ${skillId(P) ? skillOf(P.cls, P.sk).text.split('. ')[0] : 'đánh bằng hai vũ khí trong 4 giây'}.`] : S[touch.on ? 'tap' : 'pc']; $('cNo').textContent = done ? '✔' : coach.did.size + 1 + '/5'; $('cHead').textContent = done ? 'Làm tốt lắm!' : h; $('cText').textContent = done ? '' : t; }
  }
  const p = k && !done && S.at?.(), a = $('cArrow'); a.toggleAttribute('hidden', !p); if (p) { const [x, y] = toScreen(p.x, p.kind === 'chest' || p.kind === 'potion' ? 1.5 : 2.1, p.z); a.style.transform = `translate(${clamp(x, 20, innerWidth - 20)}px,${clamp(y + Math.sin(performance.now() / 160) * 5, 40, innerHeight - 40)}px) translate(-50%,-100%)`; }
}
$('cSkip').onclick = () => { $('cSkip').blur(); for (const k in LESSON) coach.did.add(k); coach.cur = null; coach.ok = 0; coachSave(); };
$('bCoach').onclick = () => { coach.did.clear(); coach.cur = null; coach.ok = 0; coachSave(); $('how').close(); if (state === 'pause' || overlay) pause(false); };
function hud(dt) {
  bar('hp', P.hp, P.maxHp); $('hp').lastElementChild.textContent = `Máu ${Math.ceil(P.hp)} / ${P.maxHp}`; bar('ar', P.ar, P.maxAr); $('ar').lastElementChild.textContent = `Giáp ${Math.floor(P.ar)} / ${P.maxAr}`; bar('mp', P.mp, P.maxMp); $('mp').lastElementChild.textContent = `Mana ${Math.floor(P.mp)} / ${P.maxMp}`;
  $('gold').textContent = `${L.floor ? P.gold : bank()} vàng`; skillHud(); if (mode === 1 && L.floor) floorText();
  $('mt').hidden = !P.mount; if (P.mount) { const M = MOUNTS[P.mount.k]; bar('mt', P.mount.hp, M.hp); $('mt').lastElementChild.textContent = `${M.name} ${P.mount.hp} / ${M.hp}`; }
  if (boss) $('boss').querySelector('i').style.transform = `scaleX(${Math.max(0, boss.hp / boss.maxHp)})`;
  fuseHud(); beltHud(); coachStep(dt);
  const t = state === 'play' && P.hp > 0 && !P.pour && near(), box = drawBox(t), pair = t?.kind === 'weapon' && (mix(P.guns[P.cur], t.id) ? P.guns[P.cur] : mix(P.guns[P.cur ^ 1], t.id) ? P.guns[P.cur ^ 1] : ''), msg = state === 'play' && P.hp <= 0 ? P.rev > 0 ? `Đang được cứu ${Math.round(P.rev * 100)}%` : savers().length ? `${savers()[0].D.name} đang chạy tới cứu bạn` : 'Bạn đã gục. Đồng đội đứng cạnh để cứu' : t && !box ? (touch.on ? '' : 'E · ') + (t.kind === 'weapon' && P.mount ? `${WEAPONS[t.id].name} · xuống thú cưỡi rồi mới nhặt được` : t.kind === 'weapon' ? `Nhặt ${WEAPONS[t.id].name} · ${RAR[WEAPONS[t.id].rar][0]}${pair ? `, dung hợp với ${WEAPONS[pair].name} thành ${WEAPONS[mix(pair, t.id)].name}` : WEAPONS[t.id].how ? ', ' + WEAPONS[t.id].how : WEAPONS[t.id].fx ? ', ' + FXN[WEAPONS[t.id].fx] : ''}` : t.kind === 'potion' ? potionTip(t) : t.tip ? t.tip() : t.text) : ''; $('tip').hidden = !msg; if ($('tip').textContent !== msg) { $('tip').textContent = msg; $('tip').style.color = t?.kind === 'weapon' && P.hp > 0 ? RAR[WEAPONS[t.id].rar][1] : ''; }
  const pts = state === 'play' ? things.filter(t => t.kind === 'portal' && !t.hid) : [], pt = pts.sort((a, b) => dist(a, P) - dist(b, P))[0], pl = $('plab'); pl.hidden = !pt;
  if (pt) { const open = portalOpen(pt), s = !open ? pt.way === 1 ? 'Cổng bị phong ấn · hạ trùm tầng này để mở' : 'Cổng đang khóa' + (mode ? ' · ' + MODES[mode] : '') : pt.under && P.hp > 0 ? 'Bước ra rồi vào lại vòng sáng' : pt.n && pt.n < pt.all ? `Đợi đồng đội ${pt.n}/${pt.all} · ${Math.ceil(pt.cd)} giây` : pt.n ? 'Đang dịch chuyển' : pt.way === 2 ? 'Bước vào để về sảnh, nhận chiến thắng' : L.floor ? `Bước vào để tới ${wayName(pt)}${L.floor === LAST ? ' · tầng khó' : ''}` : mode ? 'Bước vào · ' + MODES[mode] : 'Bước vào để vào hầm ngục', [x, y] = toScreen(pt.x, 3.9, pt.z - 2); if (pl.textContent !== s) pl.textContent = s; pl.classList.toggle('off', !open); const w = pl.offsetWidth / 2 + 10, top = clamp(x, w, innerWidth) - w < 250 ? 185 : 60; pl.style.transform = `translate(${clamp(x, w, ($('wait').hidden || $('wait').offsetWidth > innerWidth * .6 ? innerWidth : $('wait').offsetLeft) - w)}px,${clamp(y, top, innerHeight - 20)}px) translate(-50%,-100%)`; }
  for (const m of mates.values()) { const [x, y] = toScreen(m.x, (m.hp > 0 ? 2 + (m.rideY || 0) : 1) + lift(m), m.z); m.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; m.tag.classList.toggle('down', m.hp <= 0); }
  if ((sayT -= dt) < 0) $('msg').style.opacity = 0; { const low = state === 'play' && P.hp > 0 && P.hp <= Math.min(2, P.maxHp / 2), o = $('hurt').style.opacity - dt * 2.5; $('hurt').style.opacity = Math.max(low ? .26 + Math.sin(time * 6.5) * .12 : 0, o); if (low && (heartT -= dt) < 0) { heartT = .97; sfx('heart'); } }
  for (const n of nums) if (!n.e.hidden) { n.t += dt; if (n.t > .7) { n.e.hidden = true; continue; } const [x, y] = toScreen(n.x, 1.7 + n.t * 1.6, n.z); n.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${1 + Math.max(0, .15 - n.t) * 4})`; n.e.style.opacity = n.t > .45 ? (0.7 - n.t) * 4 : 1; }
}
function show(id) { document.body.classList.toggle('busy', !!id); for (const s of ['sMenu', 'sPause', 'sPick', 'sEnd', 'sShop', 'sBook']) $(s).hidden = s !== id; }
function end(win) { closeShop(); finishRun(); sfx(win ? 'win' : 'over'); trophy = win && mode !== 1 || victor; const note = record(win); phase = win ? 'win' : 'end'; state = 'end'; overlay = false; mouse.down = false; $('bAgain').disabled = false; $('bAgain').textContent = coop ? 'Về sảnh' : 'Chơi lại ngay'; $('bHome').textContent = coop ? 'Rời đội' : 'Về sảnh tiêu vàng'; $('endT').textContent = win ? mode === 1 ? 'Đã hạ hết mọi trùm' : L.floor === HARDEST ? 'Phế tích golem đã yên lặng' : 'Hầm ngục đã được giải phóng' : victor ? 'Đã thắng, nhưng gục ở Phế tích golem' : coop ? 'Cả đội đã ngã xuống' : 'Hiệp sĩ đã ngã xuống'; $('endP').textContent = `${note}${place(L.floor)} · Hạ ${kills} quái · nhặt ${P.gold} vàng, kho có ${bank()} vàng${lured ? ` · ${lured} vừa ghé vườn` : ''} · ${Math.floor(clock / 60)} phút ${Math.floor(clock % 60)} giây${trophy ? '. Ván sau bạn được cầm Hắc Vương kiếm' : ''}`; show('sEnd'); }
// Ghi kỷ lục của từng chế độ. Trả về câu báo trên bảng kết thúc
function record(win) {
  const t = Math.max(1, Math.round(clock)); let s = '';
  if (mode === 1) edit(d => { const B = d.best, k = win ? HARDEST : Math.min(beat, HARDEST - 1), old = B.rush; if (win && (!old || t < old)) B.rush = t; s = win ? `Thời gian ${mmss(t)}${!old ? ', kỷ lục đầu tiên' : t < old ? `, phá kỷ lục cũ ${mmss(old)}` : `, kỷ lục ${mmss(old)}`}. ` : `Hạ ${k}/${HARDEST} trùm${k > B.beat ? ', xa nhất từ trước tới nay' : ''}. `; B.beat = Math.max(B.beat, k); });
  else if (mode === 2) { const ok = win || victor ? 1 : 0; edit(d => { const B = d.best, day = today(); if (B.day !== day) { B.day = day; B.lv = B.t = B.ok = 0; } if (ok && !B.ok) { B.days++; d.gold += DAILY; s = `Qua thử thách hôm nay, thưởng ${DAILY} vàng. `; } else s = ok ? 'Đã qua thử thách hôm nay. ' : 'Thử thách hôm nay chưa xong. '; if (ok && (!B.ok || t < B.t)) B.t = t; B.ok = Math.max(B.ok, ok); B.lv = Math.max(B.lv, L.lv); }); }
  if (win && mode !== 1 && L.floor === HARDEST) edit(d => { d.best.deep++; }); return s;
}
// Hạ Hắc Kỵ Vương thì ván kế tiếp cầm kiếm của hắn
function arm() { if (!trophy) return; trophy = false; P.guns[0] = 'dark'; P.cur = 0; hold(); hudSlow(); say('Bạn mang theo Hắc Vương kiếm'); }
function play() { startAudio(); finishRun(); firstCard = null; phase = 'play'; newGame(); arm(); if (saved) { const { f, p } = saved; saved = null; cls = clamp(N(p.cls) | 0, 0, CLASS.length - 1); Object.assign(P, p); dress(); loadFloor(clamp(N(f, 1) | 0, 1, HARDEST)); } else useUp(); $('hud').hidden = false; show(null); state = 'play'; }

/* ========== ĐIỀU KHIỂN ========== */
const pause = on => { if (shopOn) return closeShop(); $('bQuit').textContent = coop ? 'Rời đội' : L.floor ? 'Về sảnh, bỏ lượt này' : 'Màn hình đầu'; $('bExit').hidden = !!coop || !L.floor; if (coop) { if (state === 'play') { overlay = on; mouse.down = false; keys.clear(); $('pauseT').textContent = 'Trận đấu vẫn đang chạy'; show(on ? 'sPause' : null); } return; } $('pauseT').textContent = 'Tạm dừng'; if (on && state === 'play') { state = 'pause'; show('sPause'); mouse.down = false; keys.clear(); } else if (!on && state === 'pause') { state = 'play'; show(null); } };
const swap = () => { if (P.mount) return dismount(); P.cur ^= 1; P.cd = Math.max(P.cd, .12); sfx('swap'); hold(); hudSlow(); };
const rage = () => {
  if (P.mount) return mountHit(1);
  if (P.rageWait > 0) return; const spots = [];
  const s = skillId(P), all = R => enemies.filter(e => dist(e, P) < R + e.r).sort((a, b) => dist(a, P) - dist(b, P)), blast = (R, dmg, kb, f) => { for (const e of all(R)) hurt(e, dmg * P.elem, ang(P, e), kb, f); };
  if (s === 0) P.rage = 4;
  if (s === 6) P.salvo = { n: 0, t: 0 };
  if (s === 7) { P.claw = 1.6; P.clawT = 0; }
  if (s === 8) { const t = all(8.5).slice(0, 5); if (!t.length) return say('Không có quái trong tầm'); for (const e of t) { spots.push(r2(e.x), r2(e.z)); hurt(e, 3 * P.elem, ang(P, e), 0, 'weak'); later.push({ t: .72, go() { for (const o of [...enemies]) if (o === e || dist(o, e) < .9) hurt(o, 11 * P.elem, ang(P, o), 1, 'zap'); } }); } }
  if (s === 10) blast(3.1, 14, 9, 'zap');
  if (s === 11) blast(4.2, 7, 1, 'icy');
  if (s === 12) { blast(3.4, 3, 2, 'weak'); P.haste = 3; P.safe = Math.max(P.safe, .8); }
  if (s === 13) blast(3.2, 5, 13);
  if (s === 5 || s === 14) { P.dash = .21; P.dx = Math.sin(P.aim); P.dz = Math.cos(P.aim); P.lunge = { s, hit: new Set() }; if (s === 5) P.hunt = { t: time + 1.1, ids: P.lunge.hit }; }
  if (s === 15) { P.shade = P.haste = P.safe = 2.5; }
  if (s === 16) { const d = clamp(P.aimD, 1.2, 7.5); let k = .5; while (k < d && !L.solid(Math.round(P.x + Math.sin(P.aim) * (k + .3)), Math.round(P.z + Math.cos(P.aim) * (k + .3)))) k += .15; spots.push(r2(P.x + Math.sin(P.aim) * k), r2(P.z + Math.cos(P.aim) * k)); }
  if (s === 17) { blast(5, 4, 2, 'howl'); P.fierce = 5; }
  if (s === 18) { const t = all(4.4); if (!t.length) return say('Không có quái trong tầm'); for (const e of t.slice(0, 8)) { spots.push(r2(e.x), r2(e.z)); hurt(e, 9 * P.elem, ang(P, e), -2, 'weak'); } const g = Math.min(P.maxMp - P.mp, t.length * 10, 60); P.mp += g; if (g > 0) num(P.x, P.z, `+${Math.round(g)} mana`, '#7fc4ff', true); }
  if (s === 1) { const t = enemies.filter(e => !phased(e) && dist(e, P) < 9.5).sort((a, b) => dist(a, P) - dist(b, P)).slice(0, 4); if (!t.length) return say('Không có quái trong tầm'); for (const e of t) { spots.push(r2(e.x), r2(e.z)); hurt(e, 13 * P.elem, ang(P, e), 2, 'zap'); } }
  if (s === 3) spots.push(r2(P.x), r2(P.z));   // gửi đúng chỗ đặt vòng, máy khác không phải đoán
  if (s === 4) { P.guard = SHIELD.t; P.soaked = 0; }
  learned('rage'); P.rageWait = skillWait(); emit('r', s, ...spots); skillFx(P, s, spots);
};
// Chiêu kéo dài nhiều nhịp: ba mũi tên của tiên, vuốt sói, bóng của sát thủ. Đồng đội thì chỉ vẽ
let later = []; const TRIO = [{ kb: 3 }, { kb: 3 }, { kb: 8, boom: 2.4, fx: 'burn', col: 0x9dff6a }];
function stepSkill(u, dt) {
  const own = u === P; if (own && u.lunge && !(u.dash > 0)) u.lunge = null; if (!(u.hp > 0) || !u.model) return;
  if (u.salvo && (u.salvo.t -= dt) <= 0) {
    const n = u.salvo.n++, big = n === 2, w = TRIO[n]; u.salvo.t = .15; if (big) u.salvo = null; u.kick = u.kr = 1; sfxAt(u, 'bow', own ? 1 : .5, big ? .75 : 1.15); const x = u.x + Math.sin(u.aim) * .7, z = u.z + Math.cos(u.aim) * .7;
    shoot({ x, z, a: u.aim, speed: big ? 21 : 25, shot: 'arrow', dmg: (big ? 16 : 8) * (own ? P.elem : 1), r: big ? .3 : .18, w, by: u, ghost: !own, pierce: !big, big }); fx.star(x, .85, z, 0xb8ff7a, big ? 2.4 : 1.2, .12); if (big) { surge(x, z, 1, 0x9dff6a, .9, .25); if (own) { push(u.aim, -.16); shake = Math.max(shake, .16); } }
  }
  if (u.claw > 0 && (u.clawT = (u.clawT ?? 0) - dt) <= 0) {
    u.clawT = .16; u.side = -(u.side || 1); u.swingSide = u.side; u.swing = u.swingMax = .15; const mad = 1 - clamp(u.hp / u.maxHp, 0, 1), R = 2 + mad * .4, c = mad > .5 ? 0xff4a2a : 0xffb04a; for (const [q, h] of [[1, c], [.78, 0xffe0a0], [.56, c]]) slash(u, R * q, 2.1, u.side, h, u.side * .5); fx.star(u.x + Math.sin(u.aim) * 1.2, .8, u.z + Math.cos(u.aim) * 1.2, c, 1.3, .1); sfxAt(u, 'swing', own ? .9 : .4, 1.25); fx.dust(u.x, u.z, 1, .5);
    if (own) { const hit = (o, r) => dist(o, u) < R + r && (Math.abs(wrap(ang(u, o) - u.aim)) < 1.2 || dist(o, u) < .8); let any = false; for (const e of [...enemies]) if (hit(e, e.r) && L.sees(u, e)) { hurt(e, 5 * (1 + mad) * P.elem, ang(u, e), 2); any = true; } for (const s of [...shots]) if (s.foe && hit(s, .3)) { kill(s); fx.star(s.x, .8, s.z, 0xffffff, 1.2, .12); } for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && hit(p, .4)) breakProp(p, 6); if (any) shake = Math.max(shake, .12); }
  }
  const m = u.model; if (u.shade > 0) { m.tone = 0x3a2c58; m.glow = 0x2a0a50; m.shady = true; if ((m.trail = (m.trail || 0) - dt) <= 0) { m.trail = .07; fx.ghost(m.root, 0x9a6aff); fx.smoke(u.x, u.z, 1, .5, 0x3a2a58, .4, .4); } } else if (m.shady) { m.shady = m.tone = m.glow = undefined; fx.smoke(u.x, u.z, 5, .8, 0x4a3a68, .5, .5); }
}
// Lướt chém và xung phong: trúng mỗi con một lần, xung phong còn phá đạn
function plow() {
  const { s, hit } = P.lunge, ram = s === 14; for (const e of [...enemies]) if (!hit.has(e.id) && dist(e, P) < e.r + (ram ? 1.1 : 1.25)) { hit.add(e.id); hurt(e, (ram ? 12 : 18) * P.elem, ram ? ang(P, e) : P.aim, ram ? 11 : 1, ram ? 'zap' : undefined); fx.star(e.x, .9, e.z, ram ? 0xffd76a : 0xff4a5a, 2.6, .16); shake = Math.max(shake, .2); stop = .03; }
  for (const f of [...shots]) if (f.foe && dist(f, P) < 1.2) { kill(f); fx.star(f.x, .8, f.z, 0xffffff, 1.1, .1); } for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && dist(p, P) < 1.1) breakProp(p, 20);
}
// Bàn tay ma trồi lên tại chỗ rồi nắm lại
function handUp(x, z) {
  const o = wraith(); o.material = o.mats[0]; o.position.set(x, 0, z); o.rotation.y = rnd(-.5, .5); o.scale.setScalar(.01); scene.add(o); flat(ringGeo, 0xb060ff, x, z, .72, (m, k) => { m.scale.setScalar(.95 - k * .25); m.material.opacity = .35 + k * .6; m.rotation.y = k * 3; }, .06, false);
  decals.push({ o, t: 0, life: 1.35, fn(o, k) { const t = k * 1.35, up = clamp((t - .3) / .28, 0, 1), sh = clamp((t - .6) / .13, 0, 1), end = clamp((t - 1.02) / .33, 0, 1); o.scale.setScalar(1.25 * Math.max(.01, up)); o.position.y = -1.3 * (1 - up) - end * .8; for (const f of o.tips) f.rotation.x = sh * 1.5; o.mats[0].opacity = .8 * (1 - end); o.mats[1].opacity = .9 * (1 - end); } });
}

/* Khiên thánh: vòm vàng nhạt chụp quanh người, vòng sáng ở chân, giây cuối nhấp nháy */
const domeMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, uniforms: { k: { value: 1 }, t: { value: 0 } }, vertexShader: 'varying vec3 n, v, o; void main() { o = position; vec4 p = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform float k, t; varying vec3 n, v, o; void main() { float r = pow(1. - abs(dot(n, v)), 2.4), b = smoothstep(.9, 1., sin(o.y * 9. - t * 5.)); gl_FragColor = vec4(mix(vec3(1., .74, .26), vec3(1., .96, .8), r), k * (.1 + r * .62 + b * .1)); }' });
const domeGeo = new THREE.SphereGeometry(1, 40, 16, 0, TAU, 0, Math.PI / 2);
function dome(u, on, dt) {
  const m = u.model; if (!m) return; on = !!on; let d = m.dome; if (!on && !d?.visible) return;
  if (!d) { d = m.dome = new THREE.Group(); const a = new THREE.Mesh(domeGeo, domeMat()), f = (g, c, o) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, toneMapped: false })); d.add(a, f(ringGeo, 0xffd050, .95), f(discGeo, 0xffcf60, .16)); a.renderOrder = 3; d.children[1].position.y = .05; d.children[2].position.y = .04; d.visible = false; m.root.add(d); }
  if (!on) { d.visible = false; ring(u.x, u.z, 0xffe08a, 1.9, .3); spark(u.x, .9, u.z, 0xffe08a, 10, 4, .11, 3, .5); if (u === P && P.soaked > 0) num(P.x, P.z, `+${Math.round(P.soaked)} mana`, '#7fc4ff', true); return; }
  if (!d.visible) { d.visible = true; d.t = 0; } d.t += dt; const left = u === P ? P.guard : SHIELD.t - d.t, R = SHIELD.R * Math.min(1, .25 + d.t / .15 * .75), [a, r, f] = d.children, k = left < 1 ? .55 + .45 * Math.sin(d.t * 28) : 1;
  a.scale.set(R, R * 1.12, R); a.material.uniforms.k.value = k; a.material.uniforms.t.value = d.t; r.scale.setScalar(R); r.material.opacity = .95 * k; f.scale.setScalar(R); f.material.opacity = .16 * k; if (Math.random() < dt * 14) { const q = rnd(0, TAU); spark(u.x + Math.sin(q) * R, .1, u.z + Math.cos(q) * R, 0xffe08a, 1, .2, .08, 3, .7); }
}
function bubbles(u, on) { const m = u.model; let b = m.bub; if (!on) { if (b) b.visible = false; return; } if (!b) { b = m.bub = new THREE.Mesh(ball(.95), new THREE.MeshBasicMaterial({ color: 0xffb0ec, transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending })); b.position.y = .8; m.root.add(b); } b.visible = true; const k = Math.sin(time * 4) * .04; b.scale.set(1 + k, 1 - k, 1 + k); }
/* Nổi giận: cầm hai vũ khí, người đỏ rực, vòng lửa dưới chân, lửa dọc lưỡi vũ khí, bóng đỏ khi chạy */
const bladeA = new THREE.Vector3(), bladeB = new THREE.Vector3();
function fury(u, on, dt) {
  const m = u.model; if (!m?.off) return; if (m.lip) m.lip.visible = !u.ride; m.hand.visible = !u.ride && !u.pour && !(u.claw > 0) && (on || m.gun !== 'book' && !WEAPONS[m.gun]?.jar || !shots.some(s => s.by === u && (s.w?.jar || s.shot === 'book' && s.t < .45)));   // sách đang bay thì tay trống
  on = !!on; const gun = on ? m.gun : null;
  if (m.offGun !== gun) { m.offGun = gun; m.off.clear(); m.lip2?.removeFromParent(); m.lip2 = null; if (gun) { const o = wear(m, gun, true); if (o) m.off.add(o); } }
  if (m.dual && !on) { fx.smoke(u.x, u.z, 5, .9, 0x5a3a34, .45, .5); ring(u.x, u.z, 0xff5a30, 1.2, .3); } m.dual = on;
  if (u === P) { $('fury').style.opacity = !on ? 0 : P.rage < 1 ? .35 + .35 * Math.sin(P.rage * 30) : .7 + .2 * Math.sin(P.rage * 7); }   // giây cuối viền màn hình nháy báo sắp hết
  if (on && !m.aura) {
    const lay = (g, c, map) => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, map: map ?? null, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const a = m.aura = new THREE.Group(); a.add(lay(waveGeo, 0xff2a0c, waveTex), lay(ringGeo, 0xd81404), lay(discGeo, 0xff1c08)); a.children[1].position.y = .05; a.children[2].position.y = .04; m.root.add(a);
  }
  const big = on ? 1.35 : 1; m.hand.scale.setScalar(big); m.off.scale.setScalar(big); if (m.aura) m.aura.visible = on; if (!on) return;
  const k = .5 + .5 * Math.sin(performance.now() / 90), [w, r, d] = m.aura.children; w.scale.set(.74 + k * .08, 1.25 + k * .35, .74 + k * .08); w.material.opacity = .8 + k * .2; r.scale.setScalar(.86 + k * .1); r.material.opacity = .8; d.scale.setScalar(.86); d.material.opacity = .4;
  for (const h of [m.hand, m.off]) { h.updateWorldMatrix(true, false); bladeA.set(0, -.25, 0).applyMatrix4(h.matrixWorld); bladeB.set(0, -1.05, 0).applyMatrix4(h.matrixWorld); if (Math.random() < dt * 60) { const t = Math.random(); fx.flame(bladeA.x + (bladeB.x - bladeA.x) * t, bladeA.y + (bladeB.y - bladeA.y) * t, bladeA.z + (bladeB.z - bladeA.z) * t, .42); } }
  if (Math.random() < dt * 26) { const a = rnd(0, TAU); fx.flame(u.x + Math.sin(a) * .6, .1, u.z + Math.cos(a) * .6, .5); } if (Math.random() < dt * 14) spark(u.x + rnd(-.4, .4), .3, u.z + rnd(-.4, .4), 0xff5a30, 1, .6, .09, 4);
  if ((m.trail = (m.trail || 0) - dt) <= 0 && Math.hypot(u.vx, u.vz) > 2) { m.trail = .1; fx.ghost(m.root, 0xff2410); }
}
function skillFx(p, k, spots) {
  if (k === 5) { sfxAt(p, 'swingbig', 1, 1.35); sfxAt(p, 'dash'); p.blitz = .34; const s = Math.sin(p.aim), c = Math.cos(p.aim), len = 4.6; flat(spikeGeo, 0xff3a50, p.x, p.z, .34, (m, q) => { m.rotation.y = p.aim; m.scale.set(1.5 * (1 - q), 1, len * Math.min(1, .3 + q * 4)); m.material.opacity = .85 * (1 - q); }, .75); flat(spikeGeo, 0xffffff, p.x, p.z, .26, (m, q) => { m.rotation.y = p.aim; m.scale.set(.5 * (1 - q), 1, len * Math.min(1, .3 + q * 4)); m.material.opacity = 1 - q; }, .8); for (let i = 0; i < 9; i++) spark(p.x + s * i * .5, .8, p.z + c * i * .5, 0xff5a6a, 1, 2.5, .1, 2.5, .4); fx.dust(p.x, p.z, 5, .9); fx.star(p.x, .9, p.z, 0xffd84a, 1.8, .14); }
  if (k === 6) { if (p !== P) p.salvo = { n: 0, t: 0 }; ring(p.x, p.z, 0x9dff6a, 1.7, .3); fx.star(p.x, 1.1, p.z, 0xd8ff9a, 2.2, .16); for (let i = 0; i < 8; i++) spark(p.x, .8, p.z, pick([0x9dff6a, 0xe8ffb0]), 1, 2.4, .11, 3.4, .7); }
  if (k === 7) { if (p !== P) { p.claw = 1.6; p.clawT = 0; } sfxAt(p, 'rage', .7, 1.3); ring(p.x, p.z, 0xffa040, 2, .35); fx.dust(p.x, p.z, 6, 1); if (p === P) zoom = .5; }
  if (k === 8) { sfxAt(p, 'soul'); p.model.roar = .5; ring(p.x, p.z, 0xb060ff, 2, .4); surge(p.x, p.z, 1.4, 0xb060ff, 1.3, .4); fx.light(p.x, p.z, 0xb060ff, 34, .5); for (let i = 0; i + 1 < spots.length && i < 10; i += 2) { const x = N(spots[i]), z = N(spots[i + 1]); handUp(x, z); later.push({ t: .72, go() { sfxAt({ x, z }, 'slam', .6, 1.3); crack(x, z, .8, 0xb060ff, 2); fx.light(x, z, 0xb060ff, 26, .3); fx.star(x, 1.2, z, 0xe8c8ff, 2.6, .16); spark(x, .8, z, 0xc88aff, 12, 4, .13, 4); if (p === P) shake = Math.max(shake, .22); } }); } }
  if (k === 10) { sfxAt(p, 'slam'); sfxAt(p, 'boom', .6); quake(p.x, p.z, 2.7, 0xffa040); ring(p.x, p.z, 0xffd08a, 3.2, .4); fx.light(p.x, p.z, 0xffa040, 40, .45); p.model.roar = .3; for (const s of [...shots]) if (s.foe && dist(s, p) < 2.6) kill(s); if (p === P) { shake = Math.max(shake, .5); zoom = 1; } }
  if (k === 11) { sfxAt(p, 'freeze'); p.model.roar = .5; ring(p.x, p.z, 0x9fe4ff, 4.3, .5); surge(p.x, p.z, 4, 0xbfeaff, 1.3, .5); fx.ice(p.x, p.z, 4); glow(p.x, .7, p.z, 0x9fe4ff, 2, 8, .5); spark(p.x, .5, p.z, 0xc8f4ff, 40, 9, .16, 5, .7); fx.light(p.x, p.z, 0x9fe4ff, 45, .5); if (p === P) shake = Math.max(shake, .25); }
  if (k === 12) { sfxAt(p, 'gas'); sfxAt(p, 'boom', .35, 1.6); fx.smoke(p.x, p.z, 16, 2.2, 0x8a8a9a, .9, .7); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; fx.smoke(p.x + Math.sin(a) * 2.2, p.z + Math.cos(a) * 2.2, 2, 1.3, i % 2 ? 0x7a7a8c : 0xa0a0b0, .9, .6); } ring(p.x, p.z, 0xc8c8d8, 3.4, .4); }
  if (k === 13) { sfxAt(p, 'aegis'); p.model.roar = .5; ring(p.x, p.z, 0xfff0b0, 4, .5); surge(p.x, p.z, 3, 0xffe9a8, 1.6, .5); fx.ray(p.x, p.z, 0xfff0b0, 2.2, .8); fx.light(p.x, p.z, 0xffe9a8, 45, .6); if (P.hp > 0 && dist(p, P) < 4 && P.ar < P.maxAr) { const n = Math.min(3, P.maxAr - Math.floor(P.ar)); P.ar = Math.min(P.maxAr, P.ar + 3); num(P.x, P.z, `+${n} giáp`, '#c9d2e0', true); fx.star(P.x, 1, P.z, 0xcfe0ff, 2, .16); } }
  if (k === 14) { sfxAt(p, 'aegis', .8, 1.3); sfxAt(p, 'dash'); p.blitz = .34; const s = Math.sin(p.aim), c = Math.cos(p.aim); fx.star(p.x + s, .9, p.z + c, 0xffe9a8, 2.6, .2); flat(spikeGeo, 0xffcf50, p.x, p.z, .4, (m, q) => { m.rotation.y = p.aim; m.scale.set(2.4 * (1 - q * .7), 1, 4.6 * Math.min(1, .3 + q * 4)); m.material.opacity = .6 * (1 - q); }, .1); for (let i = 1; i < 9; i++) spark(p.x + s * i * .5, .3, p.z + c * i * .5, 0xffe08a, 2, 2, .12, 3, .5); fx.dust(p.x, p.z, 7, 1.1); }
  if (k === 15) { sfxAt(p, 'soul', .7, 1.5); if (p !== P) p.shade = 2.5; fx.smoke(p.x, p.z, 10, 1.1, 0x3a2a58, .7, .6); ring(p.x, p.z, 0x9a6aff, 1.9, .35); fx.star(p.x, 1, p.z, 0xc8a0ff, 2.2, .16); }
  if (k === 16) { sfxAt(p, 'bow'); p.model.roar = .5; addZone('rain', N(spots[0], p.x), N(spots[1], p.z)); zones.at(-1).own = p === P; }
  if (k === 17) { sfxAt(p, 'howl'); p.model.roar = .5; for (const [R, t] of [[2.4, .35], [3.8, .5], [5.2, .65]]) ring(p.x, p.z, 0xc8b0ff, R, t); surge(p.x, p.z, 3.4, 0x9a7bff, 1, .5); fx.light(p.x, p.z, 0xb9a0ff, 34, .5); if (p === P) shake = Math.max(shake, .3); }
  if (k === 18) { sfxAt(p, 'soul', 1, .8); p.model.roar = .5; ring(p.x, p.z, 0x7fc4ff, 4.4, .45); fx.light(p.x, p.z, 0xb060ff, 38, .5); for (let i = 0; i + 1 < spots.length && i < 16; i += 2) { const x = N(spots[i]), z = N(spots[i + 1]); for (let j = 0; j < 7; j++) { const T = .35 + j * .05; fx.add({ x: x + rnd(-.3, .3), y: rnd(.5, 1.1), z: z + rnd(-.3, .3), vx: (p.x - x) / T, vz: (p.z - z) / T, c: j % 2 ? 0xc88aff : 0x7fc4ff, s0: .4, s1: .14, life: T }); } fx.star(x, .9, z, 0xd8a8ff, 1.8, .16); } }
  if (k === 0) { sfxAt(p, 'rage'); ring(p.x, p.z, 0xff5a30, 2.4, .4); glow(p.x, .8, p.z, 0xff5a30, 1, 4, .4); fx.light(p.x, p.z, 0xff5a30, 45, .6); fx.star(p.x, 1, p.z, 0xffa060, 3.4, .22); for (let i = 0; i < 10; i++) fx.flame(p.x, rnd(.1, .9), p.z, 1); fx.dust(p.x, p.z, 6, 1.2); surge(p.x, p.z, 3.2, 0xff2a10, 2.2, .5); surge(p.x, p.z, 1.8, 0xffb080, 1.4, .3); crack(p.x, p.z, 1.6, 0xff4a18, 3); rubble(p.x, p.z, 1.3, 9); fx.ray(p.x, p.z, 0xff3010, 2, .5); p.model.roar = .5; if (p === P) { shake = Math.max(shake, .4); zoom = 1; } }
  if (k === 1) { sfxAt(p, 'storm'); if (p === P) shake = Math.max(shake, .35); ring(p.x, p.z, 0xffe860, 1.6, .3); for (let i = 0; i + 1 < spots.length && i < 8; i += 2) { const x = N(spots[i]), z = N(spots[i + 1]); beam(x + rnd(-1, 1), 8, z - 1.5, x, .3, z, .13); ring(x, z, 0xffe860, 1.3, .3); spark(x, .3, z, 0xffe860, 10, 5, .12, 5); fx.star(x, .5, z, 0xfff4b0, 3, .16); fx.light(x, z, 0xffe860, 50, .3); fx.scar(SCORCH, x, z, 2, 0x0d0907, 6); } }
  if (k === 2) { sfxAt(p, 'throw'); sfxAt(p, 'swingbig', .8); for (let i = 0; i < 14; i++) shoot({ x: p.x, z: p.z, a: p.aim + i / 14 * TAU, speed: 15, shot: 'dart', dmg: DART.dmg, r: .22, life: .75, w: DART, by: p, ghost: !!p.mate }); ring(p.x, p.z, 0x9fe04a, 1.8, .3); }
  if (k === 3) addZone('heal', N(spots[0], p.x), N(spots[1], p.z));
  if (k === 4) { sfxAt(p, 'aegis'); ring(p.x, p.z, 0xffd76a, 2.5, .4); surge(p.x, p.z, 1.7, 0xffe08a, 1.9, .45); fx.ray(p.x, p.z, 0xffd76a, 1.8, .6); fx.light(p.x, p.z, 0xffd76a, 40, .55); fx.star(p.x, 1.2, p.z, 0xfff4c8, 2.6, .18); p.model.roar = .5; if (p === P) shake = Math.max(shake, .15); }
}
/* ---------- thú cưỡi ---------- */
function beast(k) { const m = makeUnit(k, null, MOUNTS[k].scale); if (MOUNTS[k].tint) m.mats[0].color.setRGB(...MOUNTS[k].tint); return m; }
function saddle(u, k) {
  if (u.steed) scene.remove(u.steed.model.root); u.steed = null; u.ride = false; u.rideY = 0; if (u.model?.foot) u.model.foot.position.y = .03; if (!k) return;
  const model = beast(k); scene.add(model.root); u.steed = { k, model, u: { model, x: u.x, z: u.z, vx: 0, vz: 0, r: .5, aim: u.aim, id: 0, swing: 0, swingMax: 1 } }; u.ride = true;
}
function poseSteed(u, dt) {
  const s = u.steed; if (!s) return; const b = s.u, M = MOUNTS[s.k], go = Math.hypot(u.vx, u.vz), hit = u.kick > .5; b.vx = u.vx; b.vz = u.vz; const face = hit || go < .6 ? u.aim : Math.atan2(u.vx, u.vz); b.aim += wrap(face - b.aim) * Math.min(1, dt * (hit ? 24 : go > .6 ? 16 : 6));
  b.x = u.x - Math.sin(b.aim) * M.back; b.z = u.z - Math.cos(b.aim) * M.back;   // người ngồi ngay sau vai, không ngồi trên mông
  if (u.dash) { b.swingMax = M.dash; b.swing = Math.max(.01, u.mate ? (b.swing || M.dash) - dt : u.dash); } else b.swing = 0; if (u.safe > 0 && !u.dash) b.flash = Math.max(b.flash || 0, .25); poseUnit(b, dt); s.model.root.visible = u.hp > 0;
  if (u.model.foot) u.model.foot.position.y = .03 - (u.rideY || 0);
  u.rideY = s.model.root.position.y + M.seat * s.model.yaw.scale.y + (s.k === 'slime' ? 0 : Math.abs(Math.sin(b.walk || 0)) * Math.min(1, go / 5) * .09);
}
// Thú cưỡi gặp ngẫu nhiên như rương: cứ một rương thường hay rương báu hiện ra thì 25% có một con đứng gần. Mỗi lúc chỉ một con
function stray() {
  for (const ri of luck.splice(0)) {
    const r = L.rooms[ri], c = things.find(t => t.kind === 'chest' && t.ri === ri); if (!r || !c || c.used || P.mount || things.some(t => t.kind === 'mount') || Math.random() >= .25) continue;
    const s = L.spot(r, [P, c], 2.2), k = pick(MK); placeMount(k, s.x, s.z); if (r === room) { sfx(MOUNTS[k].snd); fx.dust(s.x, s.z, 8, .9); ring(s.x, s.z, 0xffd070, 1.8, .4); }
  }
}
function placeMount(k, x, z, hp = MOUNTS[k].hp) {
  const m = beast(k), M = MOUNTS[k], o = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: .8, depthWrite: false })); o.scale.setScalar(.62 / M.scale); o.position.y = .03; m.root.add(o);
  return thing('mount', x, z, { k, hp, m, u: { model: m, x, z, vx: 0, vz: 0, aim: rnd(-.6, .6), id: 0 }, text: `Cưỡi ${M.name} · ${M.how}` });
}
function mountUp(t) {
  const old = P.mount; scene.remove(t.o); things.splice(things.indexOf(t), 1); if (old) placeMount(old.k, P.x, P.z, old.hp); P.x = t.x; P.z = t.z; P.mount = { k: t.k, hp: t.hp }; P.rage = P.guard = P.claw = P.shade = 0; P.salvo = P.lunge = null; P.swing = 0; P.mcd = .25; hold(); saddle(P, t.k); sfx(MOUNTS[t.k].snd); sfx('get'); fx.dust(P.x, P.z, 8, .9); ring(P.x, P.z, 0xffd070, 1.8, .4); say(MOUNTS[t.k].name); hudSlow();
}
function dismount() { if (!P.mount || P.hp <= 0) return; const { k, hp } = P.mount, s = { x: P.x - Math.sin(P.aim) * 1.1, z: P.z - Math.cos(P.aim) * 1.1, r: .4 }; L.push(s); if (L.solid(Math.round(s.x), Math.round(s.z)) || !L.sees(P, s)) { s.x = P.x; s.z = P.z; } P.mount = null; P.dash = 0; P.cd = Math.max(P.cd, .15); saddle(P, null); placeMount(k, s.x, s.z, hp); sfx('dash'); fx.dust(P.x, P.z, 5, .7); hudSlow(); }
function loseMount(a) {
  const s = P.steed, M = MOUNTS[s.k]; corpses.push({ model: s.model, t: 0, a, x: P.x, z: P.z, y: 0, k: 4, col: 0x9a7a5a, r: .5 }); P.steed = null; P.mount = null; saddle(P, null); P.safe = 1.3; P.dash = 0; P.cd = Math.max(P.cd, .15); sfx('die'); fx.dust(P.x, P.z, 10, 1.1); ring(P.x, P.z, 0xffb45a, 2, .4); say(`${M.name} đã ngã`); hudSlow();
}
// Đang lướt trên lưng thú: húc mọi con quái chạm phải, mỗi con một lần
function ram() {
  const M = MOUNTS[P.mount.k]; for (const e of [...enemies]) if (!P.rammed.has(e.id) && dist(e, P) < e.r + .95) { P.rammed.add(e.id); hurt(e, M.dmg, ang(P, e), M.kb, M.fx); shake = Math.max(shake, .16); }
  if (M.smash) for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && dist(p, P) < 1.25) breakProp(p, 30); if (Math.random() < .6) fx.dust(P.x, P.z, 1, .8);
}
// Đánh thường (big = 0) và chiêu lớn (big = 1) của thú. Máy đồng đội gọi lại đúng hàm này để vẽ, chỉ máy người cưỡi tính sát thương
function mountHit(big) {
  const M = MOUNTS[P.mount.k]; if (big ? P.mwait > 0 : P.mcd > 0) return; const cost = (big ? M.skill : M.shot).mana; if (P.mp < cost) { P.mcd = Math.max(P.mcd, .35); sfx('empty'); num(P.x, P.z, 'Hết mana', '#8fb8ff'); return; } P.mp -= cost;
  if (big) P.mwait = P.mwaitMax = M.skill.cd * P.skillCd / skillOf(P.cls, P.sk).cd; else P.mcd = M.shot.cd;
  emit('k', MK.indexOf(P.mount.k), big, r2(P.x), r2(P.z), r2(P.aim), P.extra); mountFx(P, P.mount.k, big);
}
function mountFx(u, k, big) {
  const M = MOUNTS[k], own = !u.mate, v = own ? 1 : .5, s = M.shot, c = s.w.col, fire = (a, o) => shoot({ x: u.x + Math.sin(a) * .9, z: u.z + Math.cos(a) * .9, a, speed: s.speed, shot: s.shot, dmg: s.dmg, r: s.r, life: s.life, w: s.w, c, by: u, ghost: !own, ...o }); u.kick = 1;
  if (!big) {
    const n = s.n + (u.extra || 0); for (let i = 0; i < n; i++) fire(u.aim + (i - (n - 1) / 2) * s.spread); const x = u.x + Math.sin(u.aim) * 1.1, z = u.z + Math.cos(u.aim) * 1.1; sfxAt(u, s.snd, v); if (k === 'wolf') sfxAt(u, 'moon', v * .7); fx.star(x, .85, z, c, 1.2, .09); fx.burst(x, .8, z, c, u.aim, 4, 6, .5); fx.light(x, z, c, 12, .14); if (own) push(u.aim, k === 'bull' ? -.12 : -.05); return;
  }
  sfxAt(u, M.snd, v); ring(u.x, u.z, c, 2.6, .4); fx.light(u.x, u.z, c, 45, .6); fx.star(u.x, 1, u.z, c, 3.2, .2); if (own) { zoom = 1; shake = Math.max(shake, .25); }
  const near = (R, dmg, kb, f) => { if (own) for (const e of [...enemies]) if (dist(e, u) < R + e.r && L.sees(u, e)) hurt(e, dmg, ang(u, e), kb, f); };
  if (k === 'stag') { for (let i = 0; i < 18; i++) fire(u.aim + i / 18 * TAU, { dmg: M.skill.dmg, life: .8 }); sfxAt(u, 'throw', v); surge(u.x, u.z, 3, c, 1.2, .5); }
  if (k === 'wolf') { near(4.6, M.skill.dmg, 7, 'zap'); surge(u.x, u.z, 4.6, c, 1.6, .5); surge(u.x, u.z, 3, 0xffffff, 1, .32); for (const d of [.0, .12, .24]) flat(ringGeo, c, u.x, u.z, .5 + d, (o, q) => { o.scale.setScalar(.3 + 4.6 * q); o.material.opacity = .8 * (1 - q); }); }
  if (k === 'bull') { near(3.8, M.skill.dmg, 13, 'zap'); quake(u.x, u.z, 3.6, 0xffa050); sfxAt(u, 'slam', v); if (own) for (const p of [...L.props.values()]) if (p.kind !== 'pillar' && dist(p, u) < 3.6) breakProp(p, 30); }
  if (k === 'slime') { for (let i = 0; i < 12; i++) fire(u.aim + i / 12 * TAU, { dmg: M.skill.dmg, speed: 11 }); addZone('stink', u.x, u.z); sfxAt(u, 'splat', v); fx.scar(SPLAT, u.x, u.z, 3.4, 0x2a6a9a, 6); spark(u.x, .7, u.z, c, 22, 6, .16, 5); }
}
const dash = () => { if (P.dashWait > 0) return; const m = Math.hypot(P.vx, P.vz); P.dx = m > 1 ? P.vx / m : Math.sin(P.aim); P.dz = m > 1 ? P.vz / m : Math.cos(P.aim); const M = P.mount && MOUNTS[P.mount.k]; P.dash = M ? M.dash : .2; P.dashMax = P.dashWait = P.dashCd * (M ? M.cd : 1) + (M ? M.dash : 0); if (M) { P.rammed = new Set(); if (P.mount.k === 'bull') sfx('stomp'); } sfx('dash'); };
addEventListener('keydown', e => {
  if (e.target.id === 'inName' || $('how').open || $('mix').open) return; if (e.code === 'Escape') return pause(coop ? !overlay : state === 'play'); if (e.code === 'KeyM') return toggleMute(); if (state !== 'play' || overlay) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); keys.add(e.code); if (e.repeat || P.hp <= 0) return;
  if (boxOf && /^Digit[1-9]$/.test(e.code)) $('pRow').children[+e.code[5] - 1]?.click(); if (e.code === 'KeyC') sipJar(); if (e.code === 'KeyR') pressReady(); if (e.code === 'KeyE') interact(); if (e.code === 'KeyQ') swap(); if (e.code === 'KeyG') fuse(); if (e.code === 'Space') dash(); if (e.code === 'KeyF') rage();
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { if (coop) { keys.clear(); mouse.down = false; } else pause(true); });
addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
$('c').addEventListener('mousedown', e => { if (state !== 'play' || overlay || touch.on || P.hp <= 0) return; if (e.button === 0) mouse.down = true; if (e.button === 2) rage(); }); addEventListener('mouseup', e => { if (e.button === 0) mouse.down = false; });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', () => state === 'play' && !overlay && P.hp > 0 && P.cd <= .1 && !P.mount && swap(), { passive: true });
// Cài đặt trong bảng tạm dừng, nhớ cho lần sau
try { Object.assign(cfg, JSON.parse(localStorage.getItem('hiepsi-caidat') || '{}')); } catch { }
function applyCfg() { setVol('music', cfg.music / 100); setVol('fx', cfg.fx / 100); $('oMusic').value = cfg.music; $('oFx').value = cfg.fx; $('oShake').checked = cfg.shake; } applyCfg();
$('opts').oninput = e => { cfg.music = +$('oMusic').value; cfg.fx = +$('oFx').value; cfg.shake = $('oShake').checked; applyCfg(); if (e.target.id === 'oFx') sfx('hit'); try { localStorage.setItem('hiepsi-caidat', JSON.stringify(cfg)); } catch { } };
for (const b of document.querySelectorAll('[data-how]')) b.onclick = () => $('how').showModal(); $('bHow').onclick = () => $('how').close(); for (const b of document.querySelectorAll('[data-mix]')) b.onclick = mixList; $('bMix').onclick = () => $('mix').close(); $('bFuse').onclick = () => { $('bFuse').blur(); fuse(); };
$('bPlay').onclick = () => saved ? play() : toHall(); $('bBack').onclick = () => pause(false); $('bQuit').onclick = $('bHome').onclick = () => !coop && L.floor ? toHall() : goHome();
$('bAgain').onclick = () => { if (!coop) return play(); if (coop.host) return startRun(); emit('n'); $('bAgain').disabled = true; $('bAgain').textContent = 'Đang về sảnh'; };

/* ---------- cảm ứng: kéo nửa trái để chạy, tự ngắm quái gần nhất ---------- */
$('c').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; e.preventDefault(); if (touch.id !== null || e.clientX > innerWidth * .6) return; touch.id = e.pointerId; touch.ox = e.clientX; touch.oy = e.clientY; touch.x = touch.z = 0; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; });
addEventListener('pointerdown', e => { const t = e.pointerType !== 'mouse'; if (t !== touch.on) { touch.on = t; document.body.classList.toggle('touch', t); } }, true);
addEventListener('pointermove', e => { if (e.pointerId !== touch.id) return; let x = (e.clientX - touch.ox) / 52, z = (e.clientY - touch.oy) / 52; const l = Math.max(1, Math.hypot(x, z)); touch.x = x /= l; touch.z = z /= l; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${z * 40}px)`; });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === touch.id) { touch.id = null; $('stick').hidden = true; } });
const press = (id, on, off) => { $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (state === 'play' && !overlay && P.hp > 0) on(); }); if (off) for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $(id).addEventListener(n, off); };
press('tHit', () => mouse.down = true, () => mouse.down = false); press('tDash', () => dash()); press('tRage', () => rage()); press('tSwap', () => swap()); press('tip', () => interact());
$('tMenu').onclick = () => { $('tMenu').blur(); pause(true); }; $('bExit').onclick = () => goHome();
function autoAim(dt) { let b = null, bd = 10; for (const e of enemies) { const d = dist(e, P) + (phased(e) ? 6 : 0); if (d < bd && L.sees(P, e)) { b = e; bd = d; } } P.aimD = b ? bd : 4; const a = b ? ang(P, b) : Math.hypot(P.vx, P.vz) > .5 ? Math.atan2(P.vx, P.vz) : P.aim; P.aim += wrap(a - P.aim) * Math.min(1, dt * 18); }

/* ---------- sảnh: ai mở link cũng thấy các đội đang chơi ---------- */
try { $('inName').value = localStorage.getItem('hiepsi-ten') || ''; } catch { }
const myName = () => { const n = $('inName').value.trim().slice(0, 14) || 'Hiệp sĩ ' + Math.floor(rnd(10, 99)); $('inName').value = n; try { localStorage.setItem('hiepsi-ten', n); } catch { } return n; };
// Chọn nhân vật: hiện ngay trên cảnh nền
function clsText(i, lock) { const K = skillOf(i, save.alt[i]), b = document.createElement('b'); b.textContent = lock ? `${CLASS[i].name}, ${CLASS[i].gold} vàng: ` : K.skill + ': '; $('clsText').replaceChildren(b, lock ? `mở khóa trên gác trong sảnh. Bạn có ${bank()} vàng. Chiêu ${K.skill.toLowerCase()}: ${K.text.split('. ')[0].replace(/\.$/, '')}.` : K.text); }
const menuLocks = () => { for (const g of ['classes', 'wCls']) $(g).childNodes.forEach((b, k) => b.classList.toggle('lock', !mine(k))); };
function choose(i) { if (coop && !(waiting() && phase === 'wait')) return; if (!mine(i)) { clsText(i, true); if (state !== 'menu') say(`${CLASS[i].name}: mở khóa trên gác, ${CLASS[i].gold} vàng`); return; } cls = i; for (const g of ['classes', 'wCls']) $(g).childNodes.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  if (P && (coop || state === 'play' && !L.floor)) { const { x, z, aim, guns } = P; newGame(null); Object.assign(P, { x, z, aim }); if (guns[0] === 'dark') { P.guns = [...CLASS[i].p.guns]; P.gift = undefined; P.guns[0] = 'dark'; gear(); hold(); } roster(); glow(P.x, .8, P.z, 0xfff0c0, 1, 3.4, .35); hudSlow(); }
  clsText(i); try { localStorage.setItem('hiepsi-lop', i); } catch { } if (P && state === 'menu') { Object.assign(P, { cls: i, sk: save.alt[i], cur: 0, guns: [...CLASS[i].p.guns] }); dress(); glow(P.x, .8, P.z, 0xfff0c0, 1, 3.4, .35); } }
const faces = portraits(CLASS.map(c => c.kind));
for (const g of ['classes', 'wCls']) $(g).append(...CLASS.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; if (g === 'classes') { const m = new Image(); m.alt = ''; m.src = faces[i]; b.append(m); } b.append(c.name); if (c.gold) { const s = document.createElement('small'); s.textContent = c.gold + ' vàng'; b.append(s); } b.onclick = () => { choose(i); if (coop) b.blur(); }; return b; }));
menuLocks();
$('bReady').onclick = () => { $('bReady').blur(); pressReady(); };
let net = null, partyKey = '';
openNet().then(n => { net = n; $('bInvite').hidden = !n?.web; if (n?.invited) { $('bHost').textContent = 'Vào đội bạn bè'; $('bHost').classList.remove('alt'); $('bPlay').classList.add('alt'); } $('bHost').disabled = !n; $('netMsg').textContent = !n ? 'Chơi chung cần đăng nhập Claude và được mời vào trang này. Bạn vẫn chơi một mình được.' : n.local ? 'Bản chạy trên máy chỉ nối được các tab trong cùng trình duyệt.' : n.invited ? 'Bạn được mời vào một đội. Chọn nhân vật rồi bấm Vào đội bạn bè.' : ''; }).catch(() => { $('netMsg').textContent = 'Không nối được mạng chơi chung. Bạn vẫn chơi một mình được.'; });
setInterval(() => {
  if (!net) return; net.lobby.presence({ n: coop?.name ?? null, g: coop?.id ?? null, j: coop?.j ?? null, f: coop ? L.lv : null }).catch(() => { });
  if (state !== 'menu') return; const by = new Map(); for (const p of net.lobby.peers()) { const d = p.presence; if (!p.sameTab && typeof d.g === 'string' && /^d[a-z0-9]{4,10}$/.test(d.g)) by.set(d.g, [...(by.get(d.g) ?? []), d]); }
  const rows = [...by].map(([g, l]) => { l.sort((a, b) => a.j - b.j); return [g, String(l[0].n).slice(0, 14), l.length, Math.max(...l.map(x => +x.f || 0))]; }), key = JSON.stringify(rows); if (key === partyKey) return; partyKey = key; partyList = rows;
  $('parties').replaceChildren(...rows.map(([g, n, k, f]) => { const b = document.createElement('button'), s = document.createElement('small'); b.textContent = f ? `Vào giúp ${n}` : `Phòng chờ của ${n}`; s.textContent = f ? `${k}/4 người, đang ở tầng ${f}` : `${k}/4 người, đang chờ`; b.append(s); b.disabled = k >= 4; b.onclick = () => enter(g, false); return b; }));
}, 700);
// Ai bấm Chơi chung cũng vào cùng một phòng chờ. Phòng đầy hoặc đã vào hầm thì sang phòng kế tiếp.
let partyList = [];
$('bInvite').onclick = async () => {
  $('bInvite').blur(); if (!coop) return; const url = net.link(coop.id); if (touch.on && navigator.share) { try { await navigator.share({ title: 'Dungeoneers', text: 'Vào hầm ngục với mình', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); say('Đã chép link mời'); } catch { prompt('Chép link này gửi cho bạn bè', url); }
};
$('bHost').onclick = () => { if (net.web) return enter(net.invited ?? 'd' + Math.random().toString(36).slice(2, 10).padEnd(6, '0'), !net.invited); const w = partyList.find(([, , k, f]) => !f && k < 4); if (w) return enter(w[0], false); let i = 1; while (partyList.some(([g]) => g === 'dphong' + i)) i++; enter('dphong' + i, true); };
async function enter(id, create) {
  startAudio(); const name = myName(); $('bHost').disabled = true; $('netMsg').textContent = 'Đang vào đội';
  let room; try { room = await net.join(id); } catch { $('netMsg').textContent = 'Chưa vào được đội. Thử lại sau ít giây.'; $('bHost').disabled = false; return; }
  $('netMsg').textContent = ''; $('bHost').disabled = false; coop = { id, room, name, host: false, epoch: 0, j: Date.now(), c: 0, ready: false, wait: create ? 1.5 : net.web ? 14 : 3, lost: 0, acc: 0, k: 0, me: '' }; ev = []; phase = 'wait'; firstCard = null; runId = ''; mates.clear();
  newGame(0); $('hud').hidden = false; show(null); state = 'join'; say(net.web && !create ? 'Đang tìm đội của bạn bè' : 'Đang vào phòng chờ');
}
function goHome() {
  closeShop(); finishRun(); if (coop) { coop.room.leave().catch(() => { }); coop = null; for (const m of mates.values()) dropMate(m); } overlay = false; firstCard = null; phase = 'play'; state = 'menu'; newGame(); $('hud').hidden = true; show('sMenu'); partyKey = '';
}

/* ========== CHƠI CHUNG ==========
   Máy chủ (một người trong đội) tính quái, phòng, rương. Mỗi máy tự tính hiệp sĩ của mình: đi, đánh, trúng đòn.
   20 lần mỗi giây, ai cũng gửi trạng thái mới nhất kèm các sự kiện trong 1,2 giây gần đây, nên rớt vài gói vẫn không mất gì. */
function emit(...a) { if (coop) ev.push({ t: performance.now(), d: [++seq, ...a] }); }
const before = (a, b) => a.j < b.j || a.j === b.j && a.peer < b.peer, N = (v, d = 0) => Number.isFinite(v) ? v : d;
function startRun(epoch = coop.epoch + 1) { coop.host = true; coop.epoch = epoch; runId = Math.random().toString(36).slice(2, 7); phase = 'wait'; coop.ready = false; downT = 0; firstCard = null; blessing = null; finishRun(); newGame(0); arm(); gear(); show(null); overlay = false; state = 'play'; }
function dropMate(m) { saddle(m, null); unpet(m); dropCrew(m); scene.remove(m.model.root); m.tag.remove(); m.row.remove(); mates.delete(m.peer); }
function addMate(peer, d) {
  const el = (c, p) => { const e = document.createElement('div'); e.className = c; e.innerHTML = '<span></span><div class="bar"><i></i></div>'; p.append(e); return e; };
  const m = { mate: true, peer, name: String(d.n ?? '').slice(0, 14) || 'Hiệp sĩ', j: N(d.j), c: -1, r: .34, x: N(d.p[0]), z: N(d.p[1]), vx: 0, vz: 0, aim: 0, hp: 7, maxHp: 7, gun: -1, age: 0, side: 1, reach: 1, extra: 0, tag: el('tag', $('nums')), row: el('row panel', $('team')) };
  m.tag.firstChild.textContent = m.row.firstChild.textContent = m.name; m.seen = d.ev?.at(-1)?.[0] ?? 0; mates.set(peer, m); say(`${m.name} đã vào đội`); return m;
}
function readMate(m, d) {
  const p = d.p, hp0 = m.hp; m.tx = N(p[0]); m.tz = N(p[1]); m.vx = N(p[2]); m.vz = N(p[3]); m.aim = N(p[4]); m.hp = N(p[5]); m.maxHp = N(p[6], 7); m.rage = p[8] & 1; m.dash = p[8] & 2; m.charge = p[8] & 4; m.guard = p[8] & 8; m.tiny = p[8] & 16; m.aid = p[8] & 32; m.crewN = clamp(N(p[11]) | 0, 0, 255); m.rd = d.rd; m.ready = d.rdy === 1; if (d.sd !== m.sd) { m.sd = d.sd; m.x = m.tx; m.z = m.tz; } m.j = N(d.j);
  if (m.hp < hp0) { m.flash = 1; if (m.hp <= 0) say(`${m.name} đã gục, đến cứu!`); }
  const c = clamp(N(d.c) | 0, 0, 3), k = clamp(N(d.cl) | 0, 0, CLASS.length - 1), sk = clamp(N(d.cs) | 0, 0, 2), gun = clamp(N(p[7]) | 0, 0, NK.length - 1);
  if (c !== m.c || k !== m.cls || sk !== m.cs) { if (m.model) scene.remove(m.model.root); m.c = c; m.cls = k; m.cs = sk; m.model = knight(c, k, sk); m.gun = -1; m.row.style.borderColor = m.tag.style.color = '#' + TEAM[c].ring.toString(16).padStart(6, '0'); }
  const mk = MK[N(p[9]) - 1]; if (mk !== m.steed?.k) { const gone = m.steed && !mk; saddle(m, mk); fx.dust(m.x, m.z, 6, .8); if (gone) ring(m.x, m.z, 0xffb45a, 1.6, .3); }
  m.petN = clamp(N(p[10]) | 0, 0, PK.length); if (gun !== m.gun) { m.gun = gun; equip(m.model, NK[gun]); m.melee = !!WEAPONS[NK[gun]].melee; }
  for (const b of [m.tag, m.row]) b.querySelector('i').style.transform = `scaleX(${clamp(m.hp / m.maxHp, 0, 1)})`;
}
function lie(u) { const o = u.model.root; o.rotation.set(0, 0, 0); fall(u.model, 1, .1); o.position.set(u.x, 0, u.z); }
function follow(e, dt) { e.age += dt; const g = Math.min(e.age, .12), k = Math.min(1, dt * 14); e.x += (e.tx + e.vx * g - e.x) * k; e.z += (e.tz + e.vz * g - e.z) * k; e.aim += wrap(e.ta - e.aim) * k; e.cold -= dt; }
// Sự kiện từ một người trong đội
function hear(m, [, type, ...a]) {
  if (type === 'a') { const id = NK[a[0]]; if (!id || state !== 'play' || m.sd !== L.seed) return; Object.assign(m, { x: N(a[1]), z: N(a[2]), aim: N(a[3]), extra: clamp(N(a[4]), 0, 8), reach: clamp(N(a[6], 1), 1, 5), side: a[7] < 0 ? -1 : 1 }); m.rage = a[5]; m.hnd = a[5] ? 1 : 0; const q = clamp(N(a[8], 1), 0, 8), w = WEAPONS[id]; m.follow = m.hnd ? { t: gap(w), id, q: w.combo ? q % w.combo + 1 : q } : null; return strike(m, id, q); }   // tay trái của đồng đội tự nối theo, vì hai đòn gửi riêng sẽ tới cùng một lúc
  if (type === 'b') { if (a[1] === L.floor && L.all[a[0]]) removeProp(L.all[a[0]]); return; }
  if (type === 'y') { const [x, y, z] = a.map(i => WK[i]); if (z && x && y && state === 'play' && m.sd === L.seed) fuseFx(m, x, y, z); return; }
  if (type === 'k') { const k = MK[a[0]]; if (k && state === 'play' && m.sd === L.seed) { Object.assign(m, { x: N(a[2]), z: N(a[3]), aim: N(a[4]), extra: clamp(N(a[5]), 0, 8) }); mountFx(m, k, a[1] ? 1 : 0); } return; }
  if (type === 'p') { const B = POTION[a[0]]; if (B && m.sd === L.seed && state === 'play') { gulp(m, B); } return; }
  if (type === 'g') { if (m.sd === L.seed && state === 'play') armorBurst(N(a[0]), N(a[1])); return; }
  if (type === 'r') { if (m.sd === L.seed) skillFx(m, a[0], a.slice(1)); return; }
  if (coop.host) {
    if (type === 'd') { const e = enemies.find(e => e.id === a[0]); if (e) land(e, clamp(N(a[1]), 0, 300), N(a[2]), clamp(N(a[3]), 0, 20), FX[a[4]], clamp(N(a[5], 1), 1, 6)); }
    if (type === 'o' && a[1] === L.floor) { const t = things.find(t => t.kind === 'chest' && t.ri === a[0]); if (t) openChest(t); }
    if (type === 'n' && state === 'end') startRun(); return;
  }
  if (!m.d.w) return; if (type === 'h') { if (a[0] === coop.me) hitPlayer(clamp(N(a[1]), 0, 5), N(a[2])); return; }
  if (type === 'm') return lobFx(N(a[0]), N(a[1]), N(a[2]), N(a[3]));
  if (type === 't') return markFx(N(a[0]), N(a[1]), clamp(N(a[2], 1), .3, 4), clamp(N(a[3], 1), .2, 3), a[4], N(a[5]), N(a[6]), clamp(N(a[7], 1), 1, 14), N(a[8]));
  if (type === 'w') return wallFx(a.slice(0, 40)); if (type === 'q') return void (TALK[a[0]] && say(TALK[a[0]]));
  const e = enemies.find(e => e.id === a[0]) ?? (type === 'v' ? { x: N(a[1]), z: N(a[2]), r: .4, kind: 'goblin' } : null); if (!e) return;
  if (type === 'v') volleyFx(e, N(a[3]), N(a[4]), clamp(N(a[5]), 0, 24), N(a[6], 5), FOE[a[7]] ?? 'orb', { x: N(a[1]), z: N(a[2]) });
  if (type === 'j') jumpFx(e, N(a[1]), N(a[2]), clamp(N(a[3], 1), .3, 2)); if (type === 's') chopFx(e, clamp(N(a[1], 1), .3, 5), clamp(N(a[2], 1), .2, 6), N(a[3]), clamp(N(a[4], .2), .05, 1)); if (type === 'u') thud(e, N(a[1], 1), N(a[2]));
}
const world = () => ({ e: coop.epoch, r: runId, s: L.seed, f: L.floor, md: mode, bf: fled, ph: phase, t: Math.round(clock), rm: L.rooms.map(r => r.done ? 2 : r.locked ? 1 : 0).join(''), wv: arena?.waves ?? 0, pc: Math.ceil(Math.min(12, ...things.filter(t => t.kind === 'portal').map(t => t.cd))), at: arena ? [arena.at.x, arena.at.z] : 0, bk: L.all.filter(p => p.gone).map(p => p.i),
  ch: things.filter(t => t.kind === 'chest').map(t => [t.ri, t.x, t.z, t.used ? 1 : 0]), sp: spawns.map(s => [EK.indexOf(s.kind), r2(s.x), r2(s.z), r2(Math.max(0, s.t)), s.el || 0]), m: enemies.map(e => [e.id, EK.indexOf(e.kind), r2(e.x), r2(e.z), r2(e.aim), r3(Math.max(.001, e.hp / e.maxHp)), r2(e.wind || 0), (e.cold > 0 ? 1 : 0) + (e.burn > 0 ? 2 : 0) + (e.poison > 0 ? 4 : 0) + (e.stun > 0 ? 8 : 0) + (e.frozen > 0 ? 16 : 0) + (e.fear > 0 ? 32 : 0) + (e.weak > 0 ? 64 : 0) + (e.on ? 128 : 0), Math.round(e.maxHp), e.el]) });
function applyWorld(w) {
  mode = clamp(N(w.md) | 0, 0, 2); fled = clamp(N(w.bf) | 0, 0, HARDEST); const f = clamp(N(w.f, 1) | 0, 0, THEMES.length - 1), fresh = w.r !== runId || w.s !== L.seed; if (w.r !== runId) { runId = w.r; firstCard = null; newGame(f, w.s); arm(); for (let i = 1; i < L.lv; i++) pick(BUFFS)[2](P); show(null); overlay = false; state = 'play'; } else if (f !== L.floor || w.s !== L.seed) { if (firstCard) firstCard(); loadFloor(f, w.s); show(null); state = 'play'; }
  phase = w.ph; for (const t of things) if (t.kind === 'portal') t.cd = N(w.pc, 12); clock = N(w.t, clock); [...w.rm].forEach((c, i) => { const r = L.rooms[i]; if (!r) return; if (c === '1' && !r.locked) { r.at = { x: N(w.at[0]), z: N(w.at[1]) }; lockFx(r, r.at); } if (c === '2' && !r.done) { if (r.locked) doneFx(r); else { r.done = true; openPortal(r); } } }); if (arena) arena.waves = N(w.wv);
  for (const i of w.bk) if (L.all[i]) removeProp(L.all[i], fresh);
  for (const [ri, x, z, open] of w.ch) { const t = things.find(t => t.kind === 'chest' && t.ri === ri) ?? addChest(ri, N(x), N(z)); if (open) openChest(t); }
  const old = new Set(spawns.map(s => s.x + ',' + s.z)); spawns = w.sp.map(([k, x, z, t, el]) => ({ kind: EK[k] ?? 'goblin', x: N(x), z: N(z), t: N(t), el: N(el) })); for (const s of spawns) if (!old.has(s.x + ',' + s.z)) { if (ENEMIES[s.kind].boss) ring(s.x, s.z, 0xff3030, 3, 1.3); else summonFx(s); }
  const live = new Set(); for (const [id, k, x, z, aim, hp, wind, bits, max, el] of w.m) { if (!EK[k]) continue; live.add(id); let e = enemies.find(e => e.id === id); if (!e) { e = spawn({ id, kind: EK[k], x: N(x), z: N(z), el: clamp(N(el) | 0, 0, ELITE.length - 1) }); e.tx = e.x; e.tz = e.z; e.age = .05; uid = Math.max(uid, id + 1); } const t = Math.max(e.age, .03); e.vx = clamp((x - e.tx) / t, -14, 14); e.vz = clamp((z - e.tz) / t, -14, 14); e.tx = N(x); e.tz = N(z); e.ta = N(aim); e.age = 0; e.maxHp = N(max, 1); const h = N(hp) * e.maxHp; if (h < e.hp - .5) e.flash = Math.max(e.flash || 0, .6); e.hp = h; e.wind = N(wind); ['cold', 'burn', 'poison', 'stun', 'frozen', 'fear', 'weak', 'on'].forEach((n, i) => e[n] = bits >> i & 1 ? .25 : 0); }
  for (const e of [...enemies]) if (!live.has(e.id)) die(e, e.la, e.lk);
  if (w.ph === 'pick' && state === 'play') offer(); if ((w.ph === 'end' || w.ph === 'win') && state !== 'end') end(w.ph === 'win');
}
function takeOver() {                                 // máy chủ rời đi: người vào sớm nhất tiếp quản ngay
  if (!runId) return startRun(); coop.host = true; coop.epoch++; pickT = 0; downT = 0; for (const e of enemies) Object.assign(e, { act: 'idle', at: 0, wait: 1, jump: null, y: 0, kx: 0, kz: 0, wind: 0, poison: e.poison > 0 ? 3 : 0 }); if (arena) arena.waves ??= 0;
  if (!arena && mode === 1 && L.floor === HARDEST && phase === 'play' && L.rooms.some(r => r.type === 'boss' && r.done)) end(true);
}
function netTick(dt) {
  const { room } = coop, here = new Set(); for (const q of room.peers()) {
    if (q.sameTab) { coop.me = q.peer; continue; } const d = q.presence; if (q.kind === 'agent' || !Array.isArray(d.p)) continue; here.add(q.peer); const m = mates.get(q.peer) ?? addMate(q.peer, d); m.age += dt; if (d !== m.d) { m.d = d; m.age = 0; m.fresh = true; readMate(m, d); } m.ok = !d.z && m.age < 4;
  }
  for (const m of [...mates.values()]) if (!here.has(m.peer)) { say(`${m.name} đã rời đội`); dropMate(m); }
  const all = [...mates.values()], self = { j: coop.j, peer: coop.me };
  if (state === 'join' && !coop.js && all.some(m => m.d.w)) { coop.js = true; coop.j = self.j = Math.max(coop.j, ...all.map(m => m.j + 1)); }   // đồng hồ các máy lệch nhau: người vào sau luôn xếp sau
  if ((state === 'join' || waiting()) && all.filter(m => before(m, self)).length >= 4) { const n = +(/^dphong(\d+)$/.exec(coop.id)?.[1] ?? 0); goHome(); if (n) enter('dphong' + (n + 1), true); else $('netMsg').textContent = 'Đội này đã đủ 4 người.'; return; }
  if (all.some(m => m.c === coop.c && before(m, self))) { const c = [0, 1, 2, 3].find(i => !all.some(m => m.c === i)); if (c !== undefined) { coop.c = c; dress(); } }
  let h = null; for (const m of all) if (m.d.w && (!h || m.d.w.e > h.d.w.e || m.d.w.e === h.d.w.e && before(m, h))) h = m;
  if (coop.host && h && (h.d.w.e > coop.epoch || h.d.w.e === coop.epoch && before(h, self))) coop.host = false;
  if (coop.host && phase === 'wait' && all.some(m => m.ok && m.sd === L.seed && before(m, self))) { coop.host = false; coop.lost = 0; }   // trong phòng chờ, người vào đầu tiên luôn là chủ phòng
  if (!coop.host) {
    if (h && h.d.w !== coop.last) { coop.last = h.d.w; coop.epoch = h.d.w.e; applyWorld(h.d.w); }
    coop.lost = h?.ok ? 0 : coop.lost + dt; if (coop.lost > (h ? .3 : runId ? .5 : coop.wait) && room.connected() && !document.hidden && !all.some(m => m.ok && before(m, self))) takeOver();
  }
  for (const m of all) if (m.fresh) { m.fresh = false; for (const e of m.d.ev ?? []) if (e[0] > m.seen) { m.seen = e[0]; hear(m, e); } }
  if (coop.host && state === 'pick' && phase === 'pick') { pickT += dt; if (awake().every(p => p.rd === runId + '.' + L.seed) || pickT > 30) nextFloor(); }
  if (coop.k++ % 5 === 0) { for (const m of all) { const r = L.roomAt(m.x, m.z); if (r) r.seen = true; } hudSlow(); } $('team').hidden = false; $('solo').hidden = all.length > 0;
  send();
}
function send() {
  if (!coop) return; const now = performance.now(); ev = ev.filter(e => now - e.t < 1200);
  const o = { n: coop.name, j: coop.j, c: coop.c, k: coop.k, z: document.hidden ? 1 : 0, rd: P.rd ?? '', rdy: coop.ready ? 1 : 0, sd: L.seed, cl: P.cls, cs: save.skin[P.cls], p: [r2(P.x), r2(P.z), r2(P.vx), r2(P.vz), r2(P.aim), P.hp, P.maxHp, NK.indexOf(P.model.gun), (P.rage > 0 ? 1 : 0) + (P.dash > 0 ? 2 : 0) + (P.charge > .08 ? 4 : 0) + (P.guard > 0 ? 8 : 0) + (P.bTiny > 0 ? 16 : 0) + (P.hp <= 0 && savers().length ? 32 : 0), P.mount ? MK.indexOf(P.mount.k) + 1 : 0, PK.indexOf(save.pet) + 1, crewCode()], ev: ev.map(e => e.d), w: coop.host ? world() : null };
  while (!fits(o) && o.ev.length) o.ev.shift(); coop.room.presence(o).catch(() => { });
}
document.addEventListener('visibilitychange', send);

/* ========== CHẠY ========== */
icons = weaponIcons(WK, { ...Object.fromEntries(PLANT.map((_, k) => ['cay' + k, () => prop.crop(k, 2)])), ...Object.fromEntries(FERT.map((_, f) => ['phan' + f, () => prop.loot('bag' + f)])), binh: () => prop.loot('can'), xeng: () => prop.shovel(), lorong: () => prop.vial(undefined, false, true), lorongto: () => prop.vial(undefined, true, true), ...Object.fromEntries(POTION.map((B, k) => ['lo' + k, () => prop.vial(B.col, B.big)])), ...Object.fromEntries(MK.map((_, i) => ['trung' + i, () => prop.egg(i)])), ...Object.fromEntries([0, 1, 2, 3].map(k => ['ban' + k, () => prop.critter(k)])) }); icons.ban4 = faces[0]; icons.ban5 = faces[1]; newGame(); { let i = 0; try { i = clamp(+localStorage.getItem('hiepsi-lop') | 0, 0, CLASS.length - 1); } catch { } choose(mine(i) ? i : 0); } mouse.x = innerWidth / 2; mouse.y = innerHeight * .8;
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(Math.max(now - last, 0) / 1000, .1); last = now; if (coop) { stop = slow = 0; coop.acc += dt; if (coop.acc >= .05) { const t = coop.acc; coop.acc = 0; netTick(t); } } if (state === 'pause' || state === 'pick') return renderer.render(scene, camera);
  if (state === 'menu') time += dt; else if (state === 'play' || state === 'dying') { if (stop > 0) { stop -= dt; } else { const k = slow > 0 ? .3 : 1; slow = Math.max(0, slow - dt); acc += dt * k; while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; } } }
  visuals(slow > 0 ? dt * .4 : dt); if (window.game.draw) renderer.render(scene, camera);
}
requestAnimationFrame(frame);
// Trang được cập nhật giữa lúc chơi một mình thì tầng đang chơi không mất
let saved = null;
const boot = d => { if (d?.f) { saved = d; mode = clamp(N(d.m) | 0, 0, 2); $('bPlay').textContent = `Chơi tiếp tầng ${d.f}`; } }, hot = window.claude?.hot;
hot?.snapshot?.(() => { if (coop || !['play', 'pause', 'pick'].includes(state)) return {}; const p = {}; for (const k in P) if (typeof P[k] === 'number' || k === 'guns') p[k] = P[k]; return { f: L.lv, m: mode, p }; });
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
// Dùng để thử nghiệm trong console
window.game = { MODES, HAUNT, nextOf, phased, get mode() { return mode; }, set mode(v) { mode = v; }, get back() { return fled; }, set back(v) { fled = v; }, get won() { return victor; }, leave, unveil, dayMap, hideOf, record, BOSS, HARDEST, HIDE, mine, skillOf, skillId, stepSkill, menuLocks, POTION, sipJar, jarOut, ALLY, LAND, MAT, setCrew, invite, hurtAlly, farmed, FERT, tend, recipe, opened, plotBox, endPour, openAlbum, LIST, adopt, harvest, feed, play, toHall, PETS, PLANT, get save() { return save; }, edit, bank, flush, near, useUp, finishRun, openShop, closeShop, end, get shopOn() { return shopOn; }, get pickN() { return blessing; }, collect, lift, forged, lockable, lightPath, ELITE, eliteKind, armKeg, land, mark, volley, get chains() { return chains; }, get kegs() { return kegs; }, drop, addChest, openChest, BUFFS, thirsty, get pickups() { return pickups; }, icons: () => icons, MOUNTS, placeMount, mountUp, dismount, mountHit, swap: () => swap(), dash: () => dash(), MIX, mix, fuse, interact, slotFor, mixList, strike, RAR, randomWeapon, LAST, THEMES, BOSS, ACTS, ENEMIES, POOL, get zoneKinds() { return ZONE; }, draw: true, camera, touch, choose, summon, spawn, thing, addZone, rage, breakProp, WEAPONS, CLASS, get zones() { return zones; }, get bombs() { return bombs; }, get marks() { return marks; }, get walls() { return walls; }, get boss() { return boss; }, pressReady, volleyFx, renderer, fx, boom, cfg, skillFx, volleyFx, renderer, get spawns() { return spawns; }, get coop() { return coop; }, get mates() { return mates; }, get arena() { return arena; }, get phase() { return phase; }, get clock() { return clock; }, enter, goHome, hitPlayer, get P() { return P; }, get L() { return L; }, get enemies() { return enemies; }, get shots() { return shots; }, get things() { return things; }, get state() { return state; }, get room() { return room; }, mouse, keys, step, visuals, coach, loadFloor, hurt, interact, attack, hold, hudSlow, play, render: () => renderer.render(scene, camera), info: () => renderer.info.render, toScreen };
