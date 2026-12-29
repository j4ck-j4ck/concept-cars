// Stanza fra amici: chi la crea fa da arbitro, gli altri si collegano al suo browser. PeerJS serve solo a farli trovare
const V = 3, MAX = 6, ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', PRE = 'conceptgt-v1-';
const num = (v, a, b, d = 0) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
export const nick = s => String(s ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14);
export const clean = p => ({ n: nick(p?.n) || 'Ospite', m: num(p?.m | 0, 0, 5), c: /^#[0-9a-f]{6}$/i.test(p?.c) ? p.c : '#888888', w: num(p?.w | 0, 0, 3), st: num(p?.st | 0, -1, 1, -1), tag: nick(p?.tag), num: num(p?.num ?? -1, -1, 99, -1) | 0 });
// stato di un'auto in viaggio sulla rete: posto in griglia, istante, posizione lungo il giro, scarto, velocità, rotazione, freno, danni, eliminata, tempo finale, motivo
export const pack = s => [s.slot, Math.round(s.t), +s.prog.toFixed(2), +s.d.toFixed(2), +s.v.toFixed(2), +s.vd.toFixed(2), +s.yaw.toFixed(3), +s.brk.toFixed(1), +s.dm.toFixed(2), +!!s.dead, s.time == null ? -1 : +s.time.toFixed(3), s.why || '', +!!s.ghost + 2 * !!s.soft];
export const unpack = a => Array.isArray(a) && a.length >= 12 && a.slice(0, 11).every(Number.isFinite) ? { slot: num(a[0] | 0, 0, MAX - 1), t: a[1], prog: num(a[2], -200, 1e5), d: num(a[3], -9, 9), v: num(a[4], -40, 140), vd: num(a[5], -40, 40), yaw: num(a[6], -7, 7), brk: num(a[7], 0, 1), dm: num(a[8], 0, 1), dead: !!a[9], time: a[10] < 0 ? null : a[10], why: String(a[11]).slice(0, 60), ghost: !!(a[12] & 1), soft: !!(a[12] & 2) } : null;
// urto fra auto: a chi, da chi, forza, direzione, spinta avanti e di lato, rotazione, se l'ha cercato chi lo manda
export const packHit = h => [h.to, h.from, +h.v.toFixed(2), +h.nx.toFixed(3), +h.nz.toFixed(3), +h.du.toFixed(2), +h.dl.toFixed(2), +h.yr.toFixed(2), +!!h.ag];
const unpackHit = a => Array.isArray(a) && a.length === 9 && a.every(Number.isFinite) ? { to: num(a[0] | 0, 0, MAX - 1), from: num(a[1] | 0, 0, MAX - 1), v: num(a[2], 0, 60), nx: num(a[3], -1, 1), nz: num(a[4], -1, 1), du: num(a[5], -22, 22), dl: num(a[6], -14, 14), yr: num(a[7], -5, 5), ag: !!a[8] } : null;
let lib = null; const load = () => lib ||= new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = new URL('./peerjs.min.js', import.meta.url).href; s.onload = ok; s.onerror = () => { lib = null; no(new Error('lib')); }; document.head.append(s); });
const opt = () => window.__peer || {};
export class Room {
  // on: { lobby, start, go, state, hit, foul, end, closed, left }
  constructor(me, on) { this.me = clean(me); this.on = on; this.list = []; this.links = new Map(); this.off = 0; this.rtt = 1e9; this.set = {}; this.run = 0; this.t0 = null; this.next = 1; }
  now() { return performance.timeOrigin + performance.now() + this.off; }
  peer(id) { return load().then(() => new Promise((ok, no) => { const p = id ? new window.Peer(id, opt()) : new window.Peer(opt()); this.p = p; const t = setTimeout(() => no(new Error('tempo')), 15000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); if (e.type === 'peer-unavailable') this.fail?.(e); no(e); }); p.on('disconnected', () => { if (!this.dead) setTimeout(() => { try { if (!this.dead && !p.destroyed) p.reconnect(); } catch { } }, 1500); }); })); }
  async create() {
    this.host = true; this.id = 0; this.list = [{ id: 0, ...this.me }]; for (let k = 0; ; k++) { const r = crypto.getRandomValues(new Uint32Array(5)); this.code = [...r].map(v => ABC[v % 24]).join(''); try { await this.peer(PRE + this.code); break; } catch (e) { this.p?.destroy(); if (e.type !== 'unavailable-id' || k > 3) throw e; } }
    this.p.on('connection', c => { c.on('data', m => this.fromGuest(c, m)); const bye = () => this.gone(c); c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); }); });
    this.beat = setInterval(() => { const n = performance.now(); for (const [c, l] of this.links) if (n - l.seen > 25000) this.gone(c); }, 3000);
  }
  async join(code) {
    this.code = code; const p = await this.peer(); await new Promise((ok, no) => {
      const c = this.up = p.connect(PRE + code, { serialization: 'json', reliable: false }), t = setTimeout(() => no(new Error('tempo')), 18000); this.fail = e => { clearTimeout(t); no(e); };
      c.on('open', () => c.send({ k: 'hi', v: V, me: this.me })); c.on('data', m => { this.seen = performance.now(); if (m?.k === 'no') { clearTimeout(t); no(new Error(m.why)); if (this.id !== undefined) this.close('fuori'); return; } if (m?.k === 'welcome') { clearTimeout(t); this.id = m.id; ok(); } this.fromHost(m); });
      const bye = () => { clearTimeout(t); no(new Error('chiusa')); this.close('persa'); }; c.on('close', bye); c.on('error', bye); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') bye(); });
    });
    const ping = () => { if (this.up?.open) this.up.send({ k: 'ping', a: performance.now() }); }; for (let i = 0; i < 6; i++) setTimeout(ping, i * 220); this.beat = setInterval(() => { ping(); if (performance.now() - this.seen > 25000) this.close('persa'); }, 4000);
  }
  // urti e penalità passano dall'arbitro, che li consegna all'interessato; i bot sono suoi
  post(m) { if (!this.host) { if (this.up?.open) this.up.send({ ...m, r: this.run }); return; } const to = m.k === 'b' ? m.h[0] : m.to, g = this.grid?.[to]; if (!g) return; if (g.bot || g.id === 0 || !this.list.some(q => q.id === g.id)) return this.take(m); for (const [c, l] of this.links) if (l.q.id === g.id && c.open) c.send({ ...m, r: this.run }); }
  take(m) { if (m.k === 'b') { const h = unpackHit(m.h); if (h) this.on.hit(h); } else this.on.foul({ to: num(m.to | 0, 0, MAX - 1), from: num(m.from | 0, 0, MAX - 1), sec: m.sec === 10 ? 10 : 5 }); }
  // ---- arbitro
  fromGuest(c, m) {
    const l = this.links.get(c); if (l) l.seen = performance.now(); if (!m || typeof m !== 'object') return;
    if (m.k === 'hi') { if (l) return; const why = m.v !== V ? 'versione' : this.list.length >= MAX ? 'piena' : ''; if (why) { c.send({ k: 'no', why }); setTimeout(() => c.close(), 800); return; } const q = { id: this.next++, ...clean(m.me) }; this.list.push(q); this.links.set(c, { q, seen: performance.now() }); c.send({ k: 'welcome', id: q.id }); this.lobby(); return; }
    if (!l) return; if (m.k === 'me') { const q = clean(m.me); if (q.m !== l.q.m) l.q.ok = false; Object.assign(l.q, q); this.lobby(); } else if (m.k === 'ok') { l.q.ok = !!m.v; this.lobby(); } else if (m.k === 'ping') c.send({ k: 'pong', a: m.a, t: this.now() }); else if (m.k === 'ready' && m.r === this.run) { l.ready = m.r; this.check(); } else if (m.k === 's' && m.r === this.run) { const s = unpack(m.s); if (s && this.grid?.[s.slot]?.id === l.q.id) this.on.state(s); } else if ((m.k === 'b' || m.k === 'f') && m.r === this.run) { const f = m.k === 'b' ? m.h?.[1] : m.from; if (this.grid?.[f]?.id === l.q.id) this.post(m.k === 'b' ? { k: 'b', h: m.h } : { k: 'f', to: m.to | 0, from: f, sec: m.sec }); } else if (m.k === 'bye') this.gone(c);
  }
  gone(c) { const l = this.links.get(c); if (!l) return; this.links.delete(c); this.list = this.list.filter(q => q !== l.q); try { c.close(); } catch { } this.on.left(l.q); this.check(); this.lobby(); }
  // pronti: la gara parte solo quando tutti gli ospiti hanno confermato
  get slow() { return this.list.filter(q => q.id !== 0 && !q.ok); }
  ok(v) { if (!this.host && this.up?.open) this.up.send({ k: 'ok', v: +v }); }
  kick(id) { for (const [c, l] of this.links) if (l.q.id === id) { try { c.send({ k: 'no', why: 'fuori' }); } catch { } setTimeout(() => this.gone(c), 300); } }
  cast(m) { for (const c of this.links.keys()) if (c.open) try { c.send(m); } catch { } }
  lobby() { this.on.lobby(); this.cast({ k: 'lobby', list: this.list, set: this.set, run: this.racing ? 1 : 0 }); }
  start(set, grid) { if (this.slow.length) return; this.list.forEach(q => q.ok = false); this.run++; this.racing = true; this.set = set; this.grid = grid; this.t0 = null; this.mine = false; this.links.forEach(l => l.ready = 0); const m = { k: 'start', r: this.run, set, grid }; this.cast(m); this.lobby(); clearTimeout(this.wait); this.wait = setTimeout(() => this.check(true), 60000); this.on.start(m); }
  ready() { if (this.host) { this.mine = true; this.check(); } else this.up?.send({ k: 'ready', r: this.run }); }
  check(force) { if (!this.host || !this.racing || this.t0 != null || !this.mine) return; const w = [...this.links.values()].filter(l => this.grid.some(g => g.id === l.q.id) && l.ready !== this.run); if (w.length && !force) { this.on.waiting?.(w.map(l => l.q.n)); return; } clearTimeout(this.wait); this.t0 = this.now() + 4900; this.cast({ k: 'go', r: this.run, t0: this.t0 }); this.on.go(); }
  end() { this.racing = false; this.t0 = null; this.cast({ k: 'end' }); this.lobby(); }
  // ---- ospite
  fromHost(m) {
    if (!m || typeof m !== 'object') return; if (m.k === 'pong') { const n = performance.now(), r = n - m.a; if (r >= 0 && r < this.rtt + 15) { this.rtt = Math.min(r, this.rtt + 15); this.off = num(m.t, 0, 1e14) + r / 2 - performance.timeOrigin - n; } }
    else if (m.k === 'lobby') { this.list = (Array.isArray(m.list) ? m.list : []).slice(0, MAX).map(q => ({ id: q.id | 0, ...clean(q), ok: !!q.ok })); this.set = m.set || {}; this.racing = !!m.run; this.on.lobby(); }
    else if (m.k === 'start') { this.run = m.r; this.t0 = null; this.grid = (Array.isArray(m.grid) ? m.grid : []).slice(0, MAX).map(g => ({ id: g.id | 0, bot: !!g.bot, k: num(g.k, .8, 1.1, .95), ...clean(g) })); this.on.start({ ...m, grid: this.grid }); }
    else if (m.k === 'go' && m.r === this.run) { this.t0 = m.t0; this.on.go(); } else if (m.k === 's' && m.r === this.run && Array.isArray(m.c)) m.c.slice(0, MAX).forEach(a => { const s = unpack(a); if (s) this.on.state(s); }); else if ((m.k === 'b' || m.k === 'f') && m.r === this.run) this.take(m); else if (m.k === 'end') { this.racing = false; this.on.end(); } else if (m.k === 'bye') this.close('chiusa');
  }
  profile(me) { this.me = clean(me); if (this.host) { Object.assign(this.list[0], this.me); this.lobby(); } else if (this.up?.open) this.up.send({ k: 'me', me: this.me }); }
  close(why) { if (this.dead) return; this.dead = true; clearInterval(this.beat); clearTimeout(this.wait); try { this.host ? this.cast({ k: 'bye' }) : this.up?.send({ k: 'bye' }); } catch { } setTimeout(() => this.p?.destroy(), 400); this.on.closed(why); }
}
export { MAX };
