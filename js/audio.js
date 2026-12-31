// Âm thanh tổng hợp bằng code, không cần file. Mỗi tiếng ghép nhiều lớp, có vài biến thể, dựng sẵn thành mẫu lúc mở trang.
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), SR = 44100;
let ctx = null, master, bus = {}, duck, muted = false, voices = [], bufs = new Map(), last = {}, lastAt = {};
const vol = { music: .7, fx: .8 };

/* ---------- đồ nghề dựng tiếng ---------- */
const noiseData = (() => { const d = new Float32Array(SR * 2); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return d; })();
function kit(c) {
  const nb = c.createBuffer(1, noiseData.length, SR); nb.copyToChannel(noiseData, 0); const p = R(.94, 1.06);   // p: mỗi biến thể lệch cao độ một chút
  const env = (g, v, at, len, atk) => { g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + atk); g.gain.exponentialRampToValueAtTime(.0008, at + len); };
  const k = {
    dst: c.destination,
    tone(type, f0, f1, len, v, at = 0, atk = .002) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0 * p, at); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1 * p), at + len); env(g, v, at, len, atk); o.connect(g).connect(k.dst); o.start(at); o.stop(at + len); return o; },
    hiss(type, f0, f1, len, v, at = 0, q = 1, atk = .002) { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0 * p, at); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * p), at + len); env(g, v, at, len, atk); s.connect(b).connect(g).connect(k.dst); s.start(at, R(0, 1)); s.stop(at + len); },
    ping(f, len, v, at = 0, parts = [1, 2.76, 5.4, 8.93]) { parts.forEach((m, i) => k.tone('sine', f * m, f * m * .995, len / (1 + i * .7), v / (1 + i * .8), at, .001)); },   // tiếng kim loại
    bell(f, len, v, at = 0) { k.tone('sine', f, f, len, v, at); k.tone('sine', f * 2, f * 2, len * .6, v * .4, at); k.tone('triangle', f * 3.01, f * 3, len * .3, v * .18, at); },
    drive(a) { const w = c.createWaveShaper(), t = new Float32Array(257); for (let i = 0; i < 257; i++) t[i] = Math.tanh((i / 128 - 1) * a); w.curve = t; w.connect(c.destination); k.dst = w; },
  };
  return k;
}

/* ---------- danh sách tiếng. g: nhóm, n: số biến thể, len: giây, v: độ to, max: số tiếng cùng lúc ---------- */
export const SOUNDS = {
  // vũ khí
  swing:    { t: 'Vung kiếm', g: 'act', n: 4, len: .24, v: .42, make: k => { k.hiss('bandpass', 700, 2600, .1, .8, 0, 1.6, .03); k.hiss('bandpass', 2600, 900, .13, .6, .07, 1.4); k.ping(2100, .12, .05, .05, [1, 1.5]); } },
  swingbig: { t: 'Vung búa, đại kiếm', g: 'act', n: 3, len: .36, v: .55, make: k => { k.hiss('bandpass', 260, 1100, .17, 1, 0, 1.3, .06); k.hiss('bandpass', 1100, 300, .19, .8, .13, 1.2); k.tone('sine', 95, 60, .3, .35, .03, .05); } },
  bow:      { t: 'Bắn cung', g: 'act', n: 4, len: .22, v: .46, make: k => { k.tone('triangle', 330, 120, .11, .8); k.tone('sawtooth', 190, 90, .05, .3); k.hiss('highpass', 3200, 5200, .13, .3, .015); k.hiss('bandpass', 900, 500, .03, .6, 0, 2); } },
  throw:    { t: 'Ném rìu, ném bom', g: 'act', n: 3, len: .3, v: .42, make: k => { for (let i = 0; i < 3; i++) k.hiss('bandpass', 1300 - i * 150, 700, .08, .7 - i * .18, i * .08, 2, .025); k.tone('sine', 240, 130, .1, .3); } },
  fire:     { t: 'Bắn lửa', g: 'act', n: 4, len: .42, v: .5, make: k => { k.hiss('lowpass', 1900, 260, .4, 1, 0, .8, .012); k.tone('sawtooth', 170, 52, .24, .25); k.hiss('highpass', 4200, 2600, .1, .2); for (let i = 0; i < 5; i++) k.hiss('bandpass', R(1500, 3200), 1200, .02, .35, R(.08, .32), 4); } },
  ice:      { t: 'Bắn băng', g: 'act', n: 5, len: .17, v: .26, make: k => { k.bell(R(1650, 2100), .14, .5); k.tone('sine', 2900, 1500, .06, .25); k.hiss('highpass', 6000, 7500, .05, .25); } },
  zap:      { t: 'Bắn sét', g: 'act', n: 4, len: .3, v: .4, make: k => { k.drive(3); k.tone('sawtooth', 1500, 140, .13, .5); for (let i = 0; i < 6; i++) k.hiss('highpass', R(2200, 4500), 2000, .025, .8, i * .032 + R(0, .012)); k.tone('square', 90, 60, .16, .2); } },
  hex:      { t: 'Phép độc', g: 'act', n: 3, len: .4, v: .42, make: k => { k.tone('sine', 210, 620, .16, .6, 0, .02); k.tone('triangle', 640, 180, .24, .5, .1); k.hiss('bandpass', 700, 1900, .3, .4, .04, 3, .05); } },
  star:     { t: 'Cung tinh tú', g: 'act', n: 4, len: .45, v: .34, make: k => { [1174.7, 1568, 1975.5].forEach((f, i) => k.bell(f, .3, .4, i * .035)); k.hiss('highpass', 5000, 8000, .12, .2); k.tone('triangle', 330, 150, .08, .4); } },
  bone:     { t: 'Phóng xương', g: 'act', n: 4, len: .2, v: .36, make: k => { for (let i = 0; i < 3; i++) k.tone('triangle', R(700, 1100), 420, .05, .7 - i * .2, i * .03); k.hiss('bandpass', 1900, 900, .1, .4, 0, 2); } },
  thrust:   { t: 'Đâm giáo', g: 'act', n: 4, len: .22, v: .46, make: k => { k.hiss('bandpass', 1400, 4200, .07, 1, 0, 2, .015); k.hiss('bandpass', 3600, 1400, .1, .5, .05, 2); k.ping(2600, .14, .1, .05, [1, 1.5]); } },
  charged:  { t: 'Tụ đủ lực', g: 'ui', n: 1, len: .5, v: .42, max: 1, make: k => { k.bell(880, .3, .6); k.bell(1318.5, .4, .6, .06); k.hiss('highpass', 4000, 8000, .2, .25, 0, 1, .05); } },
  beam:     { t: 'Tia sáng', g: 'act', n: 4, len: .42, v: .2, max: 2, make: k => { for (const f of [440, 554.4, 659.3]) k.tone('sawtooth', f, f * 1.01, .38, .24, 0, .05); k.hiss('bandpass', 2600, 3200, .38, .5, 0, 3, .06); } },
  orbs:     { t: 'Gọi cầu hộ thân', g: 'act', n: 2, len: .7, v: .42, make: k => { [523.3, 659.3, 784].forEach((f, i) => k.bell(f, .45, .5, i * .06)); k.tone('sine', 180, 420, .4, .4, 0, .1); } },
  moon:     { t: 'Lưỡi liềm bay', g: 'act', n: 3, len: .4, v: .34, make: k => { k.hiss('bandpass', 900, 3400, .3, .8, 0, 3, .06); k.tone('sine', 620, 1240, .26, .4, 0, .04); k.bell(1568, .3, .2, .04); } },
  slap:     { t: 'Tát cá', g: 'act', n: 4, len: .24, v: .6, max: 3, make: k => { k.hiss('lowpass', 3800, 700, .05, 1, .03); k.tone('sine', 240, 90, .1, .8, .03); k.hiss('bandpass', 700, 400, .12, .6, .05, 1.4); for (let i = 0; i < 3; i++) k.tone('sine', R(500, 900), 300, .04, .25, .08 + i * .04); } },
  strum:    { t: 'Gảy đàn', g: 'act', n: 2, len: .9, v: .5, max: 2, make: k => { [146.8, 220, 293.7, 370, 440].forEach((f, i) => { k.tone('sawtooth', f, f, .75, .3, i * .016, .002); k.tone('triangle', f * 2, f * 2, .5, .22, i * .016); k.hiss('bandpass', f * 6, f * 5, .02, .3, i * .016, 3); }); } },
  plunge:   { t: 'Thụt bồn cầu', g: 'act', n: 4, len: .32, v: .6, max: 3, make: k => { k.tone('sine', 110, 520, .09, 1, .05); k.hiss('lowpass', 500, 1500, .1, .9, 0, 3, .03); k.tone('sine', 480, 160, .12, .6, .13); k.hiss('bandpass', 900, 400, .1, .5, .12, 2); } },
  splat:    { t: 'Phân nổ', g: 'act', n: 5, len: .5, v: .62, max: 3, make: k => { k.hiss('lowpass', 2200, 260, .16, 1); k.tone('sine', 190, 48, .2, .9); for (let i = 0; i < 6; i++) k.hiss('bandpass', R(500, 1400), 300, .05, .6, R(.05, .36), 3); k.tone('sawtooth', 95, 58, .22, .3, .04, .02); } },
  curse:    { t: 'Môi chửi', g: 'act', n: 6, len: .42, v: .4, max: 2, make: k => { let at = 0; for (let i = 0; i < 4; i++) { const f = R(190, 330), l = R(.05, .1); k.tone('sawtooth', f, f * R(.8, 1.3), l, .6, at, .01); k.tone('square', f * R(2.6, 4), f * R(2.2, 3.6), l, .16, at, .01); k.hiss('bandpass', R(1400, 3200), 1200, .025, .4, at, 3); at += l; } } },
  neigh:    { t: 'Ngựa hí, phun cầu vồng', g: 'act', n: 3, len: .62, v: .36, max: 2, make: k => { for (let i = 0; i < 7; i++) { const f = 900 - i * 62; k.tone('sawtooth', f * (i % 2 ? 1.12 : 1), f * .95, .055, .34, i * .045, .008); } [784, 988, 1175, 1568].forEach((f, i) => k.bell(f, .26, .24, .06 + i * .05)); } },
  cluck:    { t: 'Gà đẻ trứng', g: 'act', n: 5, len: .15, v: .34, max: 3, make: k => { const f = R(620, 820); k.tone('triangle', f, f * 1.7, .045, .9); k.tone('sawtooth', f * 1.6, f * .8, .06, .35, .045); k.tone('sine', 300, 700, .05, .5, .03); } },
  slip:     { t: 'Trượt vỏ chuối', g: 'act', n: 3, len: .5, v: .45, max: 2, make: k => { k.tone('sine', 480, 1700, .2, .8, 0, .02); k.tone('sine', 1500, 220, .16, .5, .2); k.hiss('lowpass', 1200, 200, .1, .9, .36); k.tone('sine', 130, 55, .12, .9, .36); } },
  bonk:     { t: 'Sách vào mặt', g: 'act', n: 4, len: .26, v: .62, max: 3, make: k => { k.hiss('lowpass', 2600, 500, .06, 1); k.tone('sine', 300, 95, .13, 1); k.tone('triangle', 520, 240, .07, .5); for (let i = 0; i < 3; i++) k.hiss('highpass', 3600, 2600, .03, .25, .07 + i * .045); } },
  pan:      { t: 'Chảo gang', g: 'act', n: 4, len: .7, v: .46, max: 2, make: k => { k.hiss('bandpass', 900, 2200, .08, .5, 0, 1.4, .03); k.ping(R(480, 560), .62, .7, .05, [1, 2.2, 3.7, 5.9]); k.hiss('highpass', 3000, 2000, .03, .5, .05); } },
  // va chạm
  hit:      { t: 'Đánh trúng quái', g: 'act', n: 5, len: .16, v: .46, max: 4, make: k => { k.hiss('lowpass', 2400, 420, .08, 1); k.tone('sine', 210, 70, .12, .8); k.hiss('bandpass', 1600, 900, .025, .7, 0, 1.5); } },
  crit:     { t: 'Chí mạng', g: 'act', n: 3, len: .34, v: .62, max: 3, make: k => { k.hiss('lowpass', 3600, 380, .13, 1); k.tone('sine', 170, 45, .24, 1); k.ping(880, .28, .28, .005); } },
  metal:    { t: 'Chém vỡ đạn, đỡ đòn', g: 'act', n: 4, len: .4, v: .4, max: 3, make: k => { k.ping(R(1250, 1650), .36, .5); k.hiss('highpass', 5200, 3800, .04, .8); } },
  freeze:   { t: 'Đóng băng', g: 'act', n: 3, len: .5, v: .46, make: k => { for (let i = 0; i < 7; i++) k.bell(R(1800, 4200), .13, .3, i * .035); k.hiss('highpass', 3500, 8000, .34, .35, 0, .8, .04); } },
  shatter:  { t: 'Băng vỡ', g: 'act', n: 3, len: .45, v: .46, make: k => { k.hiss('highpass', 2800, 5200, .16, .9); for (let i = 0; i < 9; i++) k.ping(R(2200, 5200), .1, .22, R(0, .22), [1, 1.7]); } },
  boom:     { t: 'Nổ', g: 'act', n: 3, len: .95, v: .85, max: 3, duck: 1, make: k => { k.drive(1.8); k.hiss('highpass', 1800, 900, .03, 1); k.tone('sine', 150, 28, .55, 1); k.hiss('lowpass', 1500, 90, .75, .9, .005, .8); for (let i = 0; i < 6; i++) k.hiss('bandpass', R(500, 1700), 400, .05, .22, R(.2, .75), 3); } },
  slam:     { t: 'Đập đất', g: 'act', n: 3, len: .6, v: .72, max: 2, make: k => { k.tone('sine', 110, 26, .42, 1); k.hiss('lowpass', 700, 120, .35, .8); for (let i = 0; i < 5; i++) k.hiss('bandpass', R(700, 1600), 500, .04, .3, R(.08, .42), 3); } },
  wood:     { t: 'Vỡ thùng', g: 'act', n: 4, len: .4, v: .52, max: 3, make: k => { k.hiss('bandpass', 950, 420, .08, 1, 0, 1.2); for (let i = 0; i < 6; i++) { k.tone('triangle', R(260, 620), 150, .06, .5, i * .03 + R(0, .03)); k.hiss('bandpass', R(900, 2200), 700, .03, .5, R(.02, .28), 3); } } },
  die:      { t: 'Quái ngã', g: 'act', n: 4, len: .42, v: .42, max: 4, make: k => { k.drive(2); k.tone('sawtooth', R(260, 330), 60, .32, .5, 0, .01); k.tone('square', R(150, 200), 48, .26, .22, .02); k.hiss('lowpass', 1200, 200, .2, .5); } },
  pop:      { t: 'Quái vỡ thành mảnh', g: 'act', n: 4, len: .3, v: .42, max: 3, make: k => { k.tone('sine', 320, 90, .09, 1); k.hiss('lowpass', 2600, 500, .1, .8); for (let i = 0; i < 5; i++) k.tone('triangle', R(300, 800), 200, .04, .35, .05 + i * .035); } },
  bigdie:   { t: 'Trùm ngã', g: 'warn', n: 1, len: 2, v: .85, duck: 1, make: k => { k.drive(2.2); k.tone('sawtooth', 130, 26, 1.7, .6, 0, .04); k.tone('sawtooth', 97, 22, 1.7, .5, 0, .04); k.tone('sine', 80, 20, 1.4, 1); k.hiss('lowpass', 1400, 70, 1.7, .7); } },
  // người chơi
  hurt:     { t: 'Mình mất máu', g: 'warn', n: 2, len: .42, v: .95, max: 1, duck: 1, make: k => { k.drive(2.4); k.tone('sawtooth', 230, 74, .28, .7); k.tone('sine', 130, 46, .34, 1); k.hiss('lowpass', 1700, 300, .16, .9); k.tone('square', 466, 220, .1, .3); } },
  aegis:    { t: 'Dựng khiên thánh', g: 'act', n: 1, len: .9, v: .6, make: k => { k.bell(523.3, .6, .5); k.bell(784, .7, .5, .07); k.tone('sine', 90, 220, .3, .8); k.hiss('bandpass', 800, 3200, .3, .35); } },
  block:    { t: 'Giáp đỡ đòn', g: 'warn', n: 3, len: .4, v: .72, max: 1, make: k => { k.ping(620, .36, .6); k.tone('sine', 150, 60, .16, .9); k.hiss('bandpass', 2400, 1200, .05, .8); } },
  down:     { t: 'Mình gục', g: 'warn', n: 1, len: 1.1, v: .8, duck: 1, make: k => { [293.7, 233.1, 174.6].forEach((f, i) => k.tone('triangle', f, f * .96, .5, .6, i * .17)); k.tone('sine', 90, 30, .9, .8); } },
  heart:    { t: 'Nhịp tim khi máu thấp', g: 'warn', n: 1, len: .42, v: .55, max: 1, make: k => { k.tone('sine', 72, 40, .13, 1); k.tone('sine', 62, 36, .16, .8, .19); } },
  howl:     { t: 'Sói hú', g: 'act', n: 2, len: 1.25, v: .6, make: k => { k.tone('sawtooth', 210, 520, .35, .28, 0, .1); k.tone('sawtooth', 520, 330, .85, .3, .33, .02); k.tone('sine', 210, 520, .35, .5, 0, .1); k.tone('sine', 520, 330, .85, .6, .33, .02); k.hiss('bandpass', 700, 1100, .9, .12, .1); } },
  soul:     { t: 'Gọi hồn', g: 'act', n: 2, len: 1, v: .6, make: k => { k.tone('sine', 420, 70, .8, .6); k.tone('triangle', 640, 96, .7, .3, .06); k.hiss('bandpass', 1800, 240, .8, .5); } },
  dash:     { t: 'Lướt', g: 'act', n: 3, len: .28, v: .46, make: k => { k.hiss('bandpass', 420, 2200, .13, 1, 0, 1.1, .02); k.hiss('bandpass', 2200, 700, .14, .5, .1, 1.1); } },
  step:     { t: 'Bước chân', g: 'step', n: 5, len: .1, v: .15, max: 2, make: k => { k.hiss('lowpass', R(500, 900), 200, .05, 1); k.tone('sine', R(95, 130), 55, .06, .8); k.hiss('bandpass', 2600, 1800, .015, .25); } },
  stomp:    { t: 'Trùm bước đi', g: 'act', n: 3, len: .3, v: .42, max: 2, make: k => { k.tone('sine', 82, 30, .24, 1); k.hiss('lowpass', 380, 110, .16, .7); } },
  swap:     { t: 'Đổi vũ khí', g: 'ui', n: 2, len: .16, v: .34, make: k => { k.ping(1500, .1, .3); k.hiss('bandpass', 1400, 3000, .07, .7, 0, 2, .02); } },
  empty:    { t: 'Hết mana', g: 'ui', n: 2, len: .16, v: .34, max: 1, make: k => { k.tone('square', 150, 105, .06, .5); k.tone('square', 118, 88, .08, .4, .07); } },
  // chiêu và phép
  rage:     { t: 'Cuồng nộ', g: 'act', n: 1, len: .95, v: .7, make: k => { k.drive(2.4); k.tone('sawtooth', 70, 300, .34, .5, 0, .08); k.tone('sawtooth', 104, 440, .34, .3, 0, .08); k.hiss('lowpass', 300, 3000, .34, .6, 0, 1, .15); k.tone('sine', 120, 34, .55, 1, .34); k.hiss('lowpass', 2200, 160, .5, .8, .34); } },
  storm:    { t: 'Gọi sét', g: 'act', n: 2, len: 1.1, v: .75, duck: 1, make: k => { k.drive(2.6); for (let i = 0; i < 9; i++) k.hiss('highpass', R(1500, 4500), 1300, .03, 1, i * .026 + R(0, .01)); k.tone('sawtooth', 1300, 60, .2, .5); k.hiss('lowpass', 900, 70, .95, .8, .06); k.tone('sine', 78, 26, .8, .7, .04); } },
  heal:     { t: 'Hồi máu', g: 'act', n: 1, len: 1.1, v: .42, make: k => [440, 554.4, 659.3, 880, 1108.7].forEach((f, i) => { k.bell(f, .7, .4, i * .075); }) },
  gas:      { t: 'Khí độc xì ra', g: 'act', n: 2, len: .85, v: .34, max: 2, make: k => { k.hiss('bandpass', 1900, 3000, .8, .9, 0, .7, .06); k.tone('sine', 140, 90, .4, .3); } },
  // quái
  foebow:   { t: 'Quái bắn cung', g: 'foe', n: 3, len: .2, v: .4, max: 3, make: k => { k.tone('triangle', 250, 105, .1, .9); k.hiss('bandpass', 1500, 2600, .11, .4, .01); } },
  orb:      { t: 'Quái bắn phép', g: 'foe', n: 4, len: .24, v: .34, max: 3, make: k => { k.tone('sine', 520, 200, .17, .8); k.tone('triangle', 780, 260, .11, .3); k.hiss('bandpass', 1200, 500, .08, .3, 0, 2); } },
  hop:      { t: 'Slime nhảy', g: 'foe', n: 4, len: .2, v: .32, max: 2, make: k => { k.tone('sine', 150, 360, .13, 1, 0, .012); k.hiss('lowpass', 900, 300, .07, .5); } },
  summon:   { t: 'Quái hiện ra', g: 'foe', n: 2, len: .7, v: .44, max: 2, make: k => { k.tone('sine', 90, 240, .55, .7, 0, .2); k.tone('triangle', 135, 340, .5, .35, .05, .2); k.hiss('bandpass', 300, 1600, .6, .6, 0, 2.4, .25); } },
  roar:     { t: 'Trùm gầm', g: 'warn', n: 2, len: 1.3, v: .9, max: 1, duck: 1, make: k => { k.drive(4); for (const f of [58, 73, 88.5]) { k.tone('sawtooth', f * 1.35, f * .8, 1.2, .34, 0, .12); } k.hiss('bandpass', 420, 260, 1.15, 1, 0, 1.6, .1); k.hiss('bandpass', 1050, 640, .9, .4, .05, 3, .1); } },
  // báo trước đòn
  warn:     { t: 'Vùng đỏ báo trước', g: 'warn', n: 1, len: .36, v: .6, max: 2, make: k => { k.tone('triangle', 587.3, 587.3, .13, .8); k.tone('triangle', 880, 880, .2, .7, .1); k.tone('square', 293.7, 293.7, .22, .12, 0, .01); } },
  windup:   { t: 'Trùm lấy đà', g: 'warn', n: 2, len: .62, v: .5, max: 2, make: k => { k.tone('sawtooth', 65, 190, .55, .5, 0, .2); k.hiss('bandpass', 260, 1500, .55, .8, 0, 2, .25); } },
  // giao diện, nhặt đồ
  coin:     { t: 'Nhặt vàng', g: 'ui', n: 3, len: .26, v: .24, max: 3, make: k => { k.bell(1318.5, .08, .5); k.bell(1975.5, .2, .55, .045); } },
  mana:     { t: 'Nhặt mana', g: 'ui', n: 3, len: .14, v: .13, max: 2, make: k => k.tone('sine', 740, 1180, .11, .8, 0, .01) },
  get:      { t: 'Nhặt vũ khí, máu', g: 'ui', n: 1, len: .5, v: .42, make: k => { k.bell(523.3, .3, .6); k.bell(784, .4, .6, .08); k.ping(2300, .2, .12, .02); } },
  fuse:     { t: 'Dung hợp vũ khí', g: 'act', n: 1, len: 2, v: .62, make: k => { k.tone('sine', 160, 980, .78, .35); k.tone('triangle', 240, 1470, .78, .2); k.hiss('bandpass', 500, 5200, .78, .35, 0, 3, .5); k.ping(1750, .5, .5, .8); k.ping(2050, .4, .3, .8); k.tone('sine', 190, 42, .4, .9, .8); [392, 523.3, 659.3, 1046.5].forEach((f, i) => k.bell(f, .9, .4, .84 + i * .06)); } },
  chest:    { t: 'Mở rương', g: 'ui', n: 1, len: 1.2, v: .52, make: k => { k.hiss('bandpass', 420, 900, .16, .7, 0, 4, .05); k.tone('triangle', 130, 90, .1, .8, .12); [523.3, 659.3, 784, 1046.5].forEach((f, i) => k.bell(f, .6, .45, .16 + i * .07)); } },
  gate:     { t: 'Cổng sập', g: 'act', n: 2, len: .7, v: .62, max: 1, make: k => { for (let i = 0; i < 4; i++) k.ping(R(330, 520), .1, .25, i * .045); k.tone('sine', 105, 34, .4, 1, .19); k.hiss('lowpass', 900, 140, .3, .8, .19); k.ping(210, .45, .4, .19); } },
  clear:    { t: 'Dọn sạch phòng', g: 'ui', n: 1, len: 1.3, v: .5, make: k => [392, 493.9, 587.3, 784].forEach((f, i) => { k.tone('triangle', f, f, .6, .6, i * .1, .01); k.bell(f * 2, .6, .22, i * .1); }) },
  ready:    { t: 'Sẵn sàng', g: 'ui', n: 1, len: .5, v: .44, make: k => { k.tone('triangle', 440, 440, .16, .7); k.tone('triangle', 659.3, 659.3, .34, .7, .1); } },
  portal:   { t: 'Cổng dịch chuyển mở', g: 'ui', n: 1, len: 2, v: .55, make: k => { k.tone('sine', 110, 440, 1.5, .5, 0, .6); k.tone('sine', 165, 662, 1.5, .35, 0, .6); k.hiss('bandpass', 300, 2600, 1.4, .5, 0, 3, .6); [587.3, 880, 1174.7].forEach((f, i) => k.bell(f, .9, .3, .9 + i * .08)); } },
  warp:     { t: 'Bước qua cổng', g: 'ui', n: 1, len: 1.2, v: .6, make: k => { k.tone('sine', 220, 1500, .42, .6, 0, .1); k.hiss('bandpass', 500, 5000, .42, .7, 0, 1.4, .2); k.tone('sine', 700, 80, .6, .6, .4); k.hiss('lowpass', 3000, 200, .7, .5, .4); } },
  over:     { t: 'Thua', g: 'ui', n: 1, len: 2.2, v: .55, duck: 1, make: k => [293.7, 277.2, 233.1, 146.8].forEach((f, i) => { k.tone('triangle', f, f, i === 3 ? 1.3 : .5, .6, i * .28, .02); k.tone('sine', f / 2, f / 2, i === 3 ? 1.3 : .5, .5, i * .28, .02); }) },
  win:      { t: 'Thắng', g: 'ui', n: 1, len: 2.4, v: .6, duck: 1, make: k => [[293.7, 0], [370, .16], [440, .32], [587.3, .5], [554.4, .8], [587.3, .96]].forEach(([f, t], i) => { k.tone('triangle', f, f, i > 4 ? 1.3 : .4, .6, t, .015); k.tone('sawtooth', f / 2, f / 2, i > 4 ? 1.2 : .35, .12, t, .03); k.bell(f * 2, .6, .2, t); }) },
};
// Nhạc cụ, dựng cùng một cách
const DRUMS = {
  tom:   { n: 2, len: .5, make: k => { k.tone('sine', 120, 52, .4, 1); k.hiss('lowpass', 900, 200, .06, .5); } },
  frame: { n: 2, len: .22, make: k => { k.hiss('bandpass', 1700, 1100, .14, .8, 0, .9); k.tone('triangle', 230, 160, .09, .6); } },
  shake: { n: 3, len: .08, make: k => k.hiss('highpass', 6500, 7500, .06, .8, 0, 1, .012) },
  taiko: { n: 2, len: 1, make: k => { k.tone('sine', 84, 36, .85, 1); k.tone('sine', 128, 44, .3, .5); k.hiss('lowpass', 600, 130, .12, .7); } },
};

/* ---------- dựng mẫu ---------- */
async function bake(d) {
  const out = []; for (let i = 0; i < d.n; i++) {
    const c = new OfflineAudioContext(1, Math.ceil(SR * d.len), SR); d.make(kit(c)); const b = await c.startRendering(), x = b.getChannelData(0); let pk = 0, a = 0;
    for (const v of x) pk = Math.max(pk, Math.abs(v)); while (a < x.length && Math.abs(x[a]) < pk * .02) a++;                          // cắt khoảng lặng đầu, đưa đỉnh về cùng mức
    const q = new AudioBuffer({ length: Math.max(1, x.length - a), sampleRate: SR, numberOfChannels: 1 }), y = q.getChannelData(0), f = Math.min(400, y.length); for (let j = 0; j < y.length; j++) y[j] = x[a + j] / (pk || 1) * Math.min(1, (y.length - j) / f); out.push(q);
  } return out;
}
function pluck(f, len, damp) {                          // dây đàn: Karplus-Strong
  const n = Math.round(SR / f), b = new AudioBuffer({ length: SR * len, sampleRate: SR, numberOfChannels: 1 }), y = b.getChannelData(0), r = new Float32Array(n); let s = 0; for (let i = 0; i < n; i++) { s = s * .45 + (Math.random() * 2 - 1) * .55; r[i] = s; }
  for (let i = 0; i < y.length; i++) { const j = i % n, v = r[j]; y[i] = v * Math.min(1, (y.length - i) / 2000); r[j] = (v + r[(j + 1) % n]) * .5 * damp; } let pk = 0; for (const v of y) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < y.length; i++) y[i] /= pk; return b;
}
let lute;
export const ready = (async () => { if (typeof OfflineAudioContext === 'undefined') return; lute = pluck(146.83, 2.2, .9965); for (const [k, d] of Object.entries({ ...SOUNDS, ...DRUMS })) bufs.set(k, await bake(d)); })().catch(() => { });
export const samples = () => bufs;

/* ---------- bàn trộn ---------- */
const GROUP = { act: .8, foe: .62, ui: .8, warn: 1, step: .7 };
export function startAudio() {
  if (ctx) { if (ctx.state !== 'running') ctx.resume(); return; }
  ctx = new AudioContext(); master = ctx.createGain(); const cp = ctx.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; cp.attack.value = .003; cp.release.value = .16; const lim = ctx.createWaveShaper(), pre = ctx.createGain(), cv = new Float32Array(2049); pre.gain.value = .4; for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2.5, a = Math.abs(x); cv[i] = Math.sign(x) * (a < .6 ? a : .6 + .36 * Math.tanh((a - .6) / .36)); } lim.curve = cv; master.connect(cp).connect(pre).connect(lim).connect(ctx.destination);   // chặn đỉnh để lúc đông không rè
 
  const room = ctx.createConvolver(), ir = ctx.createBuffer(2, ctx.sampleRate * 1.1 | 0, ctx.sampleRate), wet = ctx.createGain(); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 0; for (let i = 0; i < d.length; i++) { s = s * .6 + (Math.random() * 2 - 1) * .4; d[i] = s * (1 - i / d.length) ** 3.2; } } room.buffer = ir; wet.gain.value = .3; room.connect(wet).connect(master);   // tiếng vang của hầm đá
  for (const k in GROUP) { const g = bus[k] = ctx.createGain(); g.connect(master); if (k !== 'warn') { const s = ctx.createGain(); s.gain.value = k === 'step' ? .15 : .5; g.connect(s).connect(room); } }
  bus.music = ctx.createGain(); duck = ctx.createGain(); bus.music.connect(duck).connect(master); const s = ctx.createGain(); s.gain.value = .6; duck.connect(s).connect(room);
  for (const k of ['lute', 'pad', 'bass', 'drum', 'taiko', 'lead']) { const g = LAY[k] = ctx.createGain(); g.gain.value = 0; g.connect(bus.music); } applyVol(); applyMood(.01); setInterval(music, 90);
}
function applyVol() { if (!ctx) return; const t = ctx.currentTime; master.gain.setTargetAtTime(muted ? 0 : .95, t, .02); for (const k in GROUP) bus[k].gain.setTargetAtTime(GROUP[k] * vol.fx * 1.25, t, .02); bus.music.gain.setTargetAtTime(vol.music * 1.1, t, .02); }
export function setVol(k, v) { vol[k] = Math.max(0, Math.min(1, +v || 0)); applyVol(); }
export function toggleMute() { muted = !muted; applyVol(); return muted; }
// n: tên tiếng, v: to nhỏ, pan: trái phải, rate: nhanh chậm
export function sfx(n, v = 1, pan = 0, rate = 1) {
  const d = SOUNDS[n], b = bufs.get(n); if (!ctx || muted || !d || !b || ctx.state !== 'running' || v < .02) return; const t = ctx.currentTime; if (t - (lastAt[n] ?? -1) < .028) return; lastAt[n] = t;
  voices = voices.filter(o => o.end > t); const same = voices.filter(o => o.n === n), stop = o => { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .012); o.end = t; }; if (same.length >= (d.max ?? 3)) stop(same[0]);
  if (voices.length > 30) { const o = voices.find(o => ['step', 'foe', 'ui'].includes(SOUNDS[o.n].g)) ?? voices.find(o => SOUNDS[o.n].g !== 'warn'); if (o) stop(o); else return; }   // quá đông thì bỏ tiếng ít quan trọng trước
  let i = Math.floor(Math.random() * b.length); if (b.length > 1 && i === last[n]) i = (i + 1) % b.length; last[n] = i;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b[i]; const r = s.playbackRate.value = rate * R(.94, 1.06); g.gain.value = d.v * v * R(.9, 1.08); let o = s.connect(g); if (pan) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.7, Math.min(.7, pan)); o = o.connect(p); } o.connect(bus[d.g]); s.start();
  voices.push({ n, g, end: t + b[i].duration / r }); if (d.duck && v > .4) { duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(.5, t, .012); duck.gain.setTargetAtTime(1, t + .16, .13); }
}

/* ---------- nhạc: một bài Rê thứ, lớp nhạc cụ thêm bớt theo tình hình ---------- */
const LAY = {}, MIX = { calm: { lute: .5, pad: .16, bass: 0, drum: 0, taiko: 0, lead: .16 }, fight: { lute: .34, pad: .2, bass: .4, drum: .34, taiko: 0, lead: .1 }, boss: { lute: .2, pad: .34, bass: .5, drum: .3, taiko: .6, lead: .2 } };
let mood = 'calm', nextNote = 0, beat = 0; const hz = n => 440 * 2 ** ((n - 69) / 12);
export function setMood(m) { if (m === mood || !MIX[m]) return; mood = m; if (m === 'boss') beat = 0; applyMood(m === 'calm' ? 1.4 : .35); }
function applyMood(k) { if (ctx) for (const n in LAY) LAY[n].gain.setTargetAtTime(MIX[mood][n], ctx.currentTime, k); }
// hợp âm: nốt trầm rồi ba nốt trên. Mỗi hợp âm 8 bước
const CH = { calm: [[38, 57, 62, 65], [36, 55, 60, 64], [34, 53, 58, 62], [33, 52, 57, 61], [38, 57, 62, 65], [41, 57, 60, 65], [43, 55, 58, 62], [33, 52, 57, 61]], boss: [[38, 57, 62, 65], [39, 58, 63, 67], [38, 57, 62, 65], [36, 55, 60, 63], [34, 58, 62, 65], [39, 55, 58, 63], [38, 57, 62, 65], [33, 57, 61, 64]] }; CH.fight = CH.calm;
const ORD = [0, 2, 3, 1, 3, 2, 3, 1], AIR = { 0: 69, 3: 72, 4: 74, 8: 72, 11: 71, 12: 72, 16: 70, 19: 69, 20: 65, 24: 64, 28: 61, 32: 62, 36: 69, 40: 72, 43: 74, 44: 77, 48: 74, 51: 72, 52: 70, 56: 69 }, HORN = { 0: 62, 6: 65, 8: 63, 14: 62, 16: 62, 22: 69, 24: 67, 32: 65, 38: 62, 40: 63, 48: 62, 56: 61, 60: 64 };
function play(b, to, at, v, rate = 1) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(to); s.start(at); }
function long(type, f, to, at, len, v, cut, atk) { const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = R(-7, 7); b.type = 'lowpass'; b.frequency.value = cut; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + atk); g.gain.setTargetAtTime(0, at + len, .09); o.connect(b).connect(g).connect(to); o.start(at); o.stop(at + len + .6); return o; }
const drum = (n, to, at, v) => { const b = bufs.get(n); if (b) play(b[Math.floor(Math.random() * b.length)], LAY[to], at, v * R(.85, 1.05), R(.97, 1.03)); };
function music() {
  if (muted || !lute || ctx.state !== 'running' || vol.music === 0) return; const now = ctx.currentTime; if (nextNote < now) nextNote = now + .06;
  while (nextNote < now + .3) {
    const t = nextNote, s = beat % 64, i = s % 8, c = CH[mood][s >> 3], hot = mood !== 'calm', D = mood === 'boss' ? .2 : hot ? .215 : .25;
    play(lute, LAY.lute, t, i ? .5 : .75, hz(c[ORD[i]] + (ORD[i] ? 0 : 12)) / 146.83); if (!hot && i === 0) play(lute, LAY.lute, t, .5, hz(c[0]) / 146.83);
    if (i === 0) for (const n of c.slice(1)) long('sawtooth', hz(n - (hot ? 12 : 0)), LAY.pad, t, D * 7.4, .16, hot ? 900 : 620, hot ? .08 : .5);
    if (hot && [0, 3, 6].includes(i)) long('sawtooth', hz(c[0]), LAY.bass, t, D * (i === 6 ? 1.4 : 2), .5, 420, .012);
    if (hot) { if (i === 0 || i === 3) drum('tom', 'drum', t, i ? .7 : 1); if (i === 4) drum('frame', 'drum', t, .7); if (i === 7 && s > 48) drum('frame', 'drum', t, .45); drum('shake', 'drum', t, i % 2 ? .22 : .36); }
    if (mood === 'boss') { if (i === 0 || i === 6) drum('taiko', 'taiko', t, i ? .6 : 1); if (s >= 60) drum('taiko', 'taiko', t, .4 + (s - 60) * .15); }
    const m = mood === 'boss' ? HORN[s] : AIR[s]; if (m && (mood !== 'calm' || beat % 128 >= 64)) { const o = long(mood === 'boss' ? 'sawtooth' : 'triangle', hz(m - (mood === 'boss' ? 12 : 0)), LAY.lead, t, D * 3, .55, mood === 'boss' ? 760 : 2200, .05), l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = 5; g.gain.value = 9; l.connect(g).connect(o.detune); l.start(t + .2); l.stop(t + D * 3 + .5); }
    nextNote += D; beat++;
  }
}
// Cho trang nghe thử: chơi nhạc theo tình huống
export const info = () => ({ mood, state: ctx?.state, voices: voices.length, muted, ...vol });
