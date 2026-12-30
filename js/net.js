// Kênh nối người chơi. Trên claude.ai dùng "room" của trang; chạy trên máy thì nối các tab cùng trình duyệt.
// Mỗi người chỉ có một "presence": một gói JSON tối đa 4 KB, luôn là trạng thái mới nhất.
const bytes = o => new TextEncoder().encode(JSON.stringify(o)).length;
export const LIMIT = 3900;
export const fits = o => bytes(o) <= LIMIT;

class LocalRoom {
  constructor(name, id) {
    this.id = id; this.mine = { peer: id, sameTab: true, kind: 'viewer', presence: {} }; this.map = new Map(); this.ch = new BroadcastChannel('hiepsi-' + name);
    this.ch.onmessage = e => setTimeout(() => {      // giả lập độ trễ mạng
      const m = e.data; if (m.bye) return this.map.delete(m.peer); if (m.hi) this.dirty = true;
      if (m.presence) this.map.set(m.peer, { peer: m.peer, sameTab: false, kind: 'viewer', presence: m.presence, at: performance.now() });
    }, 60);
    this.timer = setInterval(() => { const now = performance.now(); if (this.dirty || now - this.sent > 1000) { this.dirty = false; this.sent = now; this.ch.postMessage({ peer: id, presence: this.mine.presence }); } for (const [k, p] of this.map) if (now - p.at > 8000) this.map.delete(k); }, 33);
    this.sent = 0; this.ch.postMessage({ peer: id, hi: 1 }); this.off = () => this.leave(); addEventListener('pagehide', this.off);
  }
  async presence(patch) { const o = { ...this.mine.presence, ...patch }; for (const k in o) if (o[k] === null) delete o[k]; if (bytes(o) > 4096) throw new Error('invalid_argument'); this.mine.presence = o; this.dirty = true; }
  peers() { return [this.mine, ...this.map.values()]; }
  connected() { return true; }
  async leave() { clearInterval(this.timer); removeEventListener('pagehide', this.off); this.ch.postMessage({ peer: this.id, bye: 1 }); this.ch.close(); }
}

// Trang đặt ở nơi khác (GitHub Pages...): các máy nối thẳng với nhau bằng WebRTC, thư viện Trystero lo phần tìm nhau.
// Không có sảnh chung: chủ phòng gửi link mời ?doi=<mã đội>, ai mở link thì vào đúng đội đó.
const LIB = 'https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm';
class WebRoom {
  static async open(T, name) { const room = T.joinRoom({ appId: 'dungeoneers-the-fallen-hall', identity: 'none' }, name); try { return new WebRoom(room, (await room.getSelf()).peerId); } catch (e) { room.leave().catch(() => { }); throw e; } }
  constructor(room, id) {
    this.room = room; this.mine = { peer: id, sameTab: true, kind: 'viewer', presence: {} }; this.map = new Map(); this.sent = 0; this.act = room.makeAction('p');
    this.act.onMessage((d, { peerId }) => { if (d && typeof d === 'object' && !Array.isArray(d) && bytes(d) <= 4096) this.map.set(peerId, { peer: peerId, sameTab: false, kind: 'viewer', presence: d, at: performance.now() }); });
    room.onPeerJoin(() => { this.dirty = true; }); room.onPeerLeave(({ peerId }) => this.map.delete(peerId)); room.onError?.(e => console.warn('mạng chơi chung', e?.code ?? e));
    this.timer = setInterval(() => { const now = performance.now(); if (this.dirty || now - this.sent > 1000) { this.dirty = false; this.sent = now; if (Object.keys(this.mine.presence).length) this.act.send(this.mine.presence).catch(() => { }); } for (const [k, p] of this.map) if (now - p.at > 8000) this.map.delete(k); }, 33);
    this.off = () => this.leave(); addEventListener('pagehide', this.off);
  }
  async presence(patch) { const o = { ...this.mine.presence, ...patch }; for (const k in o) if (o[k] === null) delete o[k]; if (bytes(o) > 4096) throw new Error('invalid_argument'); this.mine.presence = o; this.dirty = true; }
  peers() { return [this.mine, ...this.map.values()]; }
  connected() { return true; }
  async leave() { clearInterval(this.timer); removeEventListener('pagehide', this.off); await this.room.leave(); }
}
const query = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), HOSTS = /\.(github\.io|netlify\.app|pages\.dev|vercel\.app)$/, onPC = LOCAL && !query.has('mang');   // ?mang=1: thử mạng thật khi chạy trên máy
async function openWeb() {
  const T = await import(LIB), d = query.get('doi');
  return { web: true, local: false, invited: /^d[a-z0-9]{4,10}$/.test(d ?? '') ? d : null, link: id => { const u = new URL(location.href); u.search = u.hash = ''; if (query.has('mang')) u.searchParams.set('mang', 1); u.searchParams.set('doi', id); return u.href; }, lobby: { presence: async () => { }, peers: () => [] }, join: n => WebRoom.open(T, n) };
}

// Trả về { lobby, join, local } hoặc null nếu trang này không nối được với ai.
export async function openNet() {
  for (let i = 0; i < 20 && !window.claude?.use && !LOCAL && !HOSTS.test(location.hostname); i++) await new Promise(r => setTimeout(r, 150));
  if (window.claude?.use) { const r = await window.claude.use('room'); return r && { lobby: r, join: n => r.join(n), local: false }; }
  if (/(^|\.)claude/.test(location.hostname)) return null;
  if (!onPC) return openWeb();
  const id = Math.random().toString(36).slice(2, 12); return { lobby: new LocalRoom('sanh', id), join: async n => new LocalRoom(n, id), local: true };
}
