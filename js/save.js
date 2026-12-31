// Kho của người chơi: vàng, vũ khí đã rèn, hạt giống, vườn, rương vật phẩm, thú cưng. Nằm trong trình duyệt nên thua một lượt vẫn còn.
const KEY = 'hiepsi-kho', int = (v, max = 1e9) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0, words = a => Array.isArray(a) ? [...new Set(a.filter(s => typeof s === 'string'))].slice(0, 300) : [];
let memory = false;                                  // trình duyệt không cho lưu: giữ tạm trong lúc chơi

function clean(d) {
  const p = d?.prep ?? {}, plots = Array.isArray(d?.plots) ? d.plots : [], nums = (a, or, max = 999) => or.map((n, i) => Array.isArray(a) ? int(a[i], max) : n), sack = nums(d?.sack, Array(12).fill(0)), list = (a, max, n) => (Array.isArray(a) ? a : []).filter(v => Number.isInteger(v) && v >= 0 && v <= max).slice(0, n);
  if (!Array.isArray(d?.sack)) for (let i = 0; i < int(d?.seeds, 99); i++) sack[i % 3]++;   // hạt của bản cũ chia đều cho ba loại cây cũ
  const old = d?.open === undefined, land = old ? plots.filter(Boolean) : plots, open = old ? Math.max(1, Math.min(6, land.length)) : Math.max(1, int(d.open, 6));   // kho cũ: cây đang trồng dồn về các ô đầu, bấy nhiêu ô được mở sẵn
  return {
    gold: int(d?.gold), forge: words(d?.forge), sack, fert: nums(d?.fert, [0, 0, 0]), stock: nums(d?.stock, [3, 1, 1], 9), can: d?.can === undefined ? 6 : int(d.can, 6), free: int(d?.free, 99), seen: words(d?.seen), got: words([...(Array.isArray(d?.got) ? d.got : []), ...words(d?.forge)]), pets: words(d?.pets), pet: typeof d?.pet === 'string' ? d.pet : '',
    plots: [0, 1, 2, 3, 4, 5].map(i => i < open && land[i] ? { k: int(land[i].k, 11), n: int(land[i].n, 9), w: int(land[i].w, 1), g: int(land[i].g, 1) } : null),
    // seen: quái đã gặp, el1 tới el11 là tinh anh. got: vũ khí đã từng cầm, vũ khí rèn trước đây cũng tính
    // open: số ô đất đã khai hoang. mat: sợi lá, gỗ, pha lê, sắt, thép, hồng ngọc, lam ngọc, hoàng ngọc. plan: bản vẽ đã mở ở lò rèn. pot: bình thuốc đang cất. arms: vũ khí cất. eggs: trứng thú cưỡi. team: thư gọi bạn đồng hành. guest: thú đang ghé vườn
    open, mat: nums(d?.mat, Array(8).fill(0)), plan: words(d?.plan), pot: nums(d?.pot, Array(9).fill(0)), arms: (Array.isArray(d?.arms) ? d.arms : []).filter(s => typeof s === 'string').slice(0, 12), eggs: nums(d?.eggs, [0, 0, 0, 0]), team: nums(d?.team, Array(6).fill(0)), guest: list(d?.guest, 3, 3),
    hero: [...new Set(list(d?.hero, 30, 30))], alt: nums(d?.alt, Array(9).fill(0), 1), skin: nums(d?.skin, Array(9).fill(0), 2), wear: words(d?.wear),   // hero: nhân vật đã mua. alt: đang dùng chiêu thứ hai. skin: bộ đang mặc. wear: bộ đã mua, dạng 'nhân vật:bộ'
    // best: rush kỷ lục đấu trùm (giây), beat số trùm nhiều nhất trong một lượt, day ngày gần nhất chơi thử thách, lv và t kết quả tốt nhất ngày đó, ok đã qua chưa, days số ngày đã qua, won số lần thắng, deep số lần qua tầng khó, nook số lần dọn khu ẩn
    best: Object.fromEntries(['rush', 'beat', 'day', 'lv', 't', 'ok', 'days', 'won', 'deep', 'nook'].map(k => [k, int(d?.best?.[k])])),
    prep: { gun: typeof p.gun === 'string' ? p.gun : '', buff: Number.isInteger(p.buff) ? p.buff : -1, hp: int(p.hp, 4), ar: int(p.ar, 3), mp: int(p.mp, 80), ride: int(p.ride, 4), crew: list(p.crew, 5, 2) },   // ride: 0 là không, còn lại là thú thứ mấy. crew: ai đi cùng. đồ mua cho lượt sắp tới
  };
}
export const noPrep = () => ({ gun: '', buff: -1, hp: 0, ar: 0, mp: 0, ride: 0, crew: [] });
function load() {
  if (memory) return save; try { return clean(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return save ?? clean({}); }
}
export let save; save = load();
// Luôn đọc lại rồi mới sửa, để hai tab cùng mở không ghi đè của nhau
export function edit(f) { save = load(); f(save); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { memory = true; } return save; }
let purse = 0;                                       // vàng vừa nhặt, gom lại rồi ghi một lần
export const earn = n => { purse += n; }, bank = () => save.gold + purse;
export function flush() { if (purse) { const n = purse; purse = 0; edit(s => { s.gold += n; }); } }
export function pay(n, f) { flush(); let ok = false; edit(s => { if (s.gold >= n) { s.gold -= n; f?.(s); ok = true; } }); return ok; }
addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => document.hidden && flush());
