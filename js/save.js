// Kho của người chơi: vàng, vũ khí đã rèn, hạt giống, vườn, thú cưng. Nằm trong trình duyệt nên thua một lượt vẫn còn.
const KEY = 'hiepsi-kho', int = (v, max = 1e9) => Number.isFinite(+v) ? Math.max(0, Math.min(max, Math.floor(+v))) : 0, words = a => Array.isArray(a) ? [...new Set(a.filter(s => typeof s === 'string'))].slice(0, 99) : [];
let memory = false;                                  // trình duyệt không cho lưu: giữ tạm trong lúc chơi

function clean(d) {
  const p = d?.prep ?? {}, plots = Array.isArray(d?.plots) ? d.plots : [];
  return {
    gold: int(d?.gold), forge: words(d?.forge), seeds: int(d?.seeds, 999), free: int(d?.free, 99), pets: words(d?.pets), pet: typeof d?.pet === 'string' ? d.pet : '',
    plots: [0, 1, 2, 3].map(i => plots[i] ? { k: int(plots[i].k, 2), n: int(plots[i].n, 9) } : null),
    prep: { gun: typeof p.gun === 'string' ? p.gun : '', buff: Number.isInteger(p.buff) ? p.buff : -1, hp: int(p.hp, 4) },   // đồ mua cho lượt sắp tới
  };
}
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
