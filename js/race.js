// Avversari e gara: corrono sulla stessa strada, con limiti fisici di aderenza, freni e potenza
import * as THREE from 'three';
import { cut, decalMat, paintDecal } from './decal.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBody, AX } from './body.js';
import { MODELS } from './models.js';
import { lathe } from './surface.js';
import { canvas, tex } from './materials.js';
import { drop, ramp, RAIL } from './track.js';

export const CONTACT = .15, WALL = .6; // quota di danno negli urti fra auto e contro il guardrail
export const LAPS = 3, LINE = 12, G = 9.81;
export const LEVEL = { facile: .43, medio: .57, difficile: .70 };
export const WHO = [{ n: 'Bianca', num: 7, c: '#d8d4c8', st: 0, k: 1.0, m: 1 }, { n: 'Nico', num: 21, c: '#b3131b', st: 1, k: .988, m: 0 }, { n: 'Greta', num: 44, c: '#1746b8', st: 0, k: .975, m: 3 }, { n: 'Tito', num: 5, c: '#e8a20c', st: 1, k: .962, m: 5 }, { n: 'Leo', num: 88, c: '#5b2a86', st: 0, k: .95, m: 4 }];
const cl = (v, a, b) => Math.min(b, Math.max(a, v));

// linea ideale e velocità massima in ogni punto, con frenate e accelerazioni possibili
export function profile(T, mu) {
  const { P, N, ds } = T, line = new Float32Array(N), v = new Float32Array(N);
  for (let i = 0; i < N; i++) { let a = 0, w = 0; for (let m = -14; m <= 14; m++) { const g = Math.exp(-m * m / 70); a += P[(i + m + N) % N].k * g; w += g; } line[i] = 3.0 * Math.tanh(a / w * 170); }
  for (let i = 0; i < N; i++) v[i] = Math.min(93, Math.sqrt(mu * G * 1.25 / Math.max(Math.abs(P[i].k), 1e-4)));
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * 8.6 * mu * ds));
  return { line, v };
}

// alleggerisce una mesh: i vertici nella stessa celletta diventano uno solo, i triangoli schiacciati spariscono
export function thin(g, cell) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, C = new Map(), V = new Map(), id = new Uint32Array(n), cp = [], pos = [], nor = [], ix = [];
  for (let i = 0; i < n; i++) { const a = i * 3, k = (Math.floor(P[a] / cell) + 512) * 1048576 + (Math.floor(P[a + 1] / cell) + 512) * 1024 + Math.floor(P[a + 2] / cell) + 512; let c = C.get(k); if (c === undefined) { C.set(k, c = cp.length / 4); cp.push(0, 0, 0, 0); } cp[c * 4] += P[a]; cp[c * 4 + 1] += P[a + 1]; cp[c * 4 + 2] += P[a + 2]; cp[c * 4 + 3]++;
    const q = c * 64 + Math.round(N[a] * 1.4 + 1.5) * 16 + Math.round(N[a + 1] * 1.4 + 1.5) * 4 + Math.round(N[a + 2] * 1.4 + 1.5); let v = V.get(q); if (v === undefined) { V.set(q, v = pos.length / 3); pos.push(c, 0, 0); nor.push(0, 0, 0); } nor[v * 3] += N[a]; nor[v * 3 + 1] += N[a + 1]; nor[v * 3 + 2] += N[a + 2]; id[i] = v; }
  for (let v = 0; v < pos.length; v += 3) { const c = pos[v] * 4, w = cp[c + 3], l = Math.hypot(nor[v], nor[v + 1], nor[v + 2]) || 1; pos[v + 1] = cp[c + 1] / w; pos[v + 2] = cp[c + 2] / w; nor[v] /= l; nor[v + 1] /= l; nor[v + 2] /= l; pos[v] = -1 - pos[v]; }
  const cellOf = pos.filter((_, i) => i % 3 === 0).map(q => -1 - q); for (let v = 0; v < cellOf.length; v++) pos[v * 3] = cp[cellOf[v] * 4] / cp[cellOf[v] * 4 + 3];
  for (let i = 0; i < n; i += 3) { const a = id[i], b = id[i + 1], c = id[i + 2]; if (cellOf[a] !== cellOf[b] && cellOf[b] !== cellOf[c] && cellOf[a] !== cellOf[c]) ix.push(a, b, c); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(ix); g.dispose(); return o;
}
export function rivalModel(M, Z, wing = Z.def.wing, cell = 0, dress) {
  const L = {}; for (const k in M) L[k] = M[k]; const B0 = buildBody(L, true, Z), { root, wings, struts, livery, warp } = B0; dress?.(B0); root.updateMatrixWorld(true); wings.forEach((g, i) => g.visible = i === wing || (i === 0 && wing === 1)); struts.forEach(o => o.visible = wing < 2);
  const name = new Map(Object.entries(M).map(([k, m]) => [m, k])), to = k => ({ paint: 'paint', stripe: 'stripe', carbon: 'dark', gloss: 'dark', mesh: 'dark', wall: 'dark', blackDS: 'dark', liner: 'dark', dark: 'dark', glass: 'glass', tail: 'tail', tailDim: 'tail', drl: 'drl', lens: 'drl', gold: 'gold', goldDS: 'gold', steel: 'gold', mirror: 'gold', rubber: 'dark', leather: 'dark', leatherDark: 'dark', carpet: 'dark' }[k]), out = {};
  const seen = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; }, liv = livery.map(a => new Set(a));
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !seen(o)) return; const k = name.get(o.material); let t = to(k); if (k === 'black' && (o.geometry.type === 'BoxGeometry' || o.geometry.type === 'ExtrudeGeometry')) t = 'dark'; if (!t) return; if (liv[0].has(o) || liv[1].has(o)) { if (k !== 'stripe') return; t = liv[0].has(o) ? 'st0' : 'st1'; } let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); if (o.matrixWorld.determinant() < 0) return; for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); (out[t] ||= []).push(q); });
  const geo = {}; for (const k in out) { geo[k] = mergeGeometries(out[k]); if (cell) geo[k] = thin(geo[k], cell); } root.traverse(o => o.geometry?.dispose());
  // ruota leggera
  const wheel = (R, W) => { const h = W / 2, r = R - .073, tyre = lathe([[-h, r], [-h, R - .02], [-h + .03, R], [h - .03, R], [h, R - .02], [h, r]], 40), rim = [lathe([[-h + .02, r], [-h + .04, r - .02], [h - .03, r - .02], [h, r + .002]], 40), lathe([[h - .10, .05], [h - .05, .045], [h - .045, 0]], 16)]; for (let k = 0; k < 10; k++) { const b = new THREE.BoxGeometry(r - .03, .024, .022).translate(r / 2 + .02, 0, h - .035).rotateZ(k * Math.PI / 5); rim.push(b); } const disc = lathe([[h - .14, .1], [h - .14, r - .055], [h - .11, r - .055], [h - .11, 0]], 32), cln = q => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); return q; }; return { tyre: cln(tyre), rim: mergeGeometries(rim.map(cln)), disc: cln(disc) }; };
  return { geo, wf: wheel(AX.rf, .255), wr: wheel(AX.rr, .325), warp, Z };
}

export function buildRivals(M, parent, flareT, shadeT, few) {
  const made = {}, modelOf = w => { const m = few && !w.human && w.m !== 1 && w.m !== 4 ? w.m % 2 ? 4 : 0 : w.m, g = w.human ? w.w : MODELS[m].def.wing; return made[m + '-' + g] ||= rivalModel(M, MODELS[m], g, few ? .032 : 0); }, shadow = new THREE.MeshBasicMaterial({ map: shadeT, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }), dark = M.gloss, glass = new THREE.MeshPhysicalMaterial({ color: '#06080a', roughness: .04, clearcoat: 1 }), mats = [glass];
  const make = list => { mats.splice(1).forEach(m => { if (m.polygonOffset) m.map?.dispose(); m.dispose(); }); return list.map((w, i) => {
    const g = new THREE.Group(), body = new THREE.Group(); parent.add(g); g.add(body); g.matrixAutoUpdate = true; const paint = M.paint.clone(); paint.color.set(w.c); paint.side = THREE.DoubleSide; paint.metalness = .45; paint.roughness = .32; paint.clearcoat = 1; paint.clearcoatRoughness = .02; const tail = M.tail.clone(), rim = M.rim.clone(); rim.color.set(['#c9ccd1', '#15161a', '#d0a866', '#2b2d31', '#c9ccd1'][i % 5]); mats.push(paint, tail, rim);
    const model = modelOf(w), W3 = model.warp, lift = model.Z.lift || 0, wk = model.Z.wk || 1; body.position.y = lift; const add = (q, m, p = body) => { if (!q) return; const o = new THREE.Mesh(q, m); p.add(o); return o; }, B = model.geo; const mt = { paint, dark, glass, tail, drl: M.drl, gold: rim, ['st' + w.st]: M.stripe }, skin = Object.keys(mt).map(k => add(B[k], mt[k])).filter(Boolean);
    if (B.paint && (w.tag || w.num >= 0)) { const c = model.cut ||= cut(B.paint, new THREE.Matrix4(), model.Z.cab === 'open'), a = decalMat(), b = decalMat(); paintDecal(a, b, w.tag || w.n, w.num ?? -1, w.c, .5); if (c.side) skin.push(add(c.side, a)); if (c.top && w.num >= 0) skin.push(add(c.top, b)); mats.push(a, b); } const wheels = []; for (const [x, R, z, q, f] of [[AX.f, AX.rf, .835, model.wf, 1], [AX.r, AX.rr, .835, model.wr, 0]]) for (const s of [1, -1]) { const h = new THREE.Group(), sp = new THREE.Group(); { const q3 = W3(x, .4, z); h.position.set(q3[0], R * wk, q3[2] * s); h.scale.setScalar(wk); } if (s < 0) h.rotation.y = Math.PI; h.add(sp); g.add(h); add(q.tyre, M.rubber, sp); add(q.rim, rim, sp); if (!few) add(q.disc, M.steel, h); wheels.push({ h, sp, s, f }); }
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.7), shadow); sh.rotation.x = -Math.PI / 2; sh.position.y = .04; g.add(sh);
    const fl = [[2.1, .56, .72, '#ffffff', 1.5], [-2.36, .715, .665, '#ff2a1a', .75]].flatMap(([x, y, z, c, k]) => [1, -1].map(s => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareT, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); { const q3 = W3(x, y, z); o.position.set(q3[0], q3[1] + lift, q3[2] * s); } o.scale.setScalar(k); o.userData.front = x > 0; g.add(o); return o; }));
    // cartello col nome sopra il tetto
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(canvas(384, 72, (c, W, H) => { c.font = '800 38px "Red Hat Display",system-ui,sans-serif'; c.textBaseline = 'middle'; const tw = Math.min(W - 60, c.measureText(w.n).width), x = (W - tw - 34) / 2; c.shadowColor = '#000000b0'; c.shadowBlur = 7; c.fillStyle = w.c; c.beginPath(); c.arc(x + 11, H / 2, 11, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillText(w.n, x + 34, H / 2 + 3, W - 60); })), transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); lab.position.y = 1.95; g.add(lab); g.visible = false;
    return { ...w, g, body, mt, skin, model, dm: 0, yaw: 0, yr: 0, loss: 0, wheels, tail, fl, lab, prog: 0, d: 0, v: 0, hd: 0, brk: 0, y: 0, vd: 0, time: null, i };
  }); }; return { mats, make, cars: make(WHO) };
}

export class Race {
  constructor(track, car, cars) { this.t = track; this.car = car; this.cars = cars; this.state = 'off'; this.me = { n: 'Tu', me: true, prog: 0, time: null }; this.prof = {}; this.hits = []; this.out = []; }
  prep(level, slot = this.cars.length) {
    this.level = level; this.slot = slot; this.cars.forEach(r => { r.from = null; r.fined = -9; }); const mu = LEVEL[level] * this.t.map.grip * this.car.wx; this.p = this.prof[level + this.car.wx] ||= profile(this.t, mu); this.mu = mu; this.time = 0; this.count = 4.2; this.state = 'grid'; this.done = false;
    this.cars.forEach((r, i) => { const s = r.slot ?? i, pr = -9 - s * 8.5; Object.assign(r, { net: null, shove: -9, by: null, touch: -9, prog: pr, d: s % 2 ? 2.3 : -2.3, v: 0, vd: 0, hd: 0, time: null, brk: 0, bump: 0, y: null, pt: null, react: .12 + ((i * 37) % 10) / 28, off: 0, dm: 0, yaw: 0, yr: 0, loss: 0, dead: false, hurtT: -9, hurtR: -9, foul: -99, push: null }); this.hits = []; this.out = []; r.g.visible = true; });
    const pm = -9 - slot * 8.5; Object.assign(this.me, { time: null, pen: 0, dead: false, why: '' }); this.fouls = []; this.posts = []; this.ghost = 0; this.pushed = null; this.regrid = 0; this.wait = null; this.left = []; this.car.reset(6); this.car.place(LINE + pm, slot % 2 ? 2.3 : -2.3); this.me.prog = pm; this.s0 = this.car.at.s; this.car.hold = true; this.car.trip = 0; this.laps = []; this.mark = 0;
  }
  off() { this.state = 'off'; this.car.hold = false; this.cars.forEach(r => r.g.visible = false); }
  get lap() { return cl(Math.floor(this.me.prog / this.t.L) + 1, 1, LAPS); }
  order() { const x = r => +(!!r.dead && r.time == null); return [this.me, ...this.cars].sort((a, b) => x(a) || x(b) ? x(a) - x(b) || b.prog - a.prog : a.time != null || b.time != null ? (a.time ?? 1e9) - (b.time ?? 1e9) || b.prog - a.prog : b.prog - a.prog); }
  at(prog, d) { const T = this.t, s = ((prog + LINE) % T.L + T.L) % T.L, f = s / T.ds, i = Math.floor(f) % T.N, t = f - Math.floor(f), p = T.P[i], q = T.P[(i + 1) % T.N], m = (a, b) => a + (b - a) * t, tx = m(p.tx, q.tx), tz = m(p.tz, q.tz); return { i, x: m(p.x, q.x) - tz * d, z: m(p.z, q.z) + tx * d, ...(() => { const v = ramp(T, i, t); return { y: v.y + drop(d), gr: v.g }; })(), tx, tz }; }
  update(dt) {
    if (this.state === 'off') return; const T = this.t, N = T.N, c = this.car, L = T.L; this.ev = null;
    if (this.state === 'grid') { const o = Math.ceil(this.count); this.count = this.clk ? -this.clk() : this.count - dt; if (this.count <= 0) { this.state = 'run'; c.hold = false; this.ev = 'go'; } else if (Math.ceil(this.count) !== o && this.count < 3) this.ev = 'tick'; } else this.time = this.clk ? this.clk() : this.time + dt;
    if (this.me.dead && this.wait) { // aspetta che tutti completino il giro in corso, poi riparte dal via
      this.left = this.wait.filter(([r, l]) => !r.dead && r.time == null && Math.floor(r.prog / L) <= l).map(e => e[0]); if (!this.left.length && this.time - this.me.at > 6.5) { const run = this.cars.some(r => !r.dead && r.time == null); if (!run && this.cars.some(r => r.time != null)) { this.wait = null; this.ev = 'out'; } else this.back(); }
    } else if (this.regrid > 0) { const o = Math.ceil(this.regrid); this.regrid -= dt; this.count = this.regrid; if (this.regrid <= 0) { this.regrid = 0; c.hold = false; this.mark = this.time; this.ev = 'go'; } else if (Math.ceil(this.regrid) !== o && this.regrid < 3) this.ev = 'tick'; }
    let ds = c.at.s - this.s0; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; this.s0 = c.at.s; this.me.prog += ds; const lp = Math.floor(this.me.prog / L);
    if (this.state !== 'grid' && this.me.time == null && !this.me.dead && lp > this.laps.length) { this.laps.push(this.time - this.mark); this.mark = this.time; if (lp >= LAPS) { this.me.time = this.time + this.me.pen; this.done = true; this.ev = 'finish'; } else this.ev = 'lap'; }
    const cu = c.u * (c.tx * Math.cos(c.psi) - c.tz * Math.sin(c.psi)), me = { prog: this.me.prog, d: c.at.d, v: cu }, all = this.cars.filter(r => !r.dead); if (!this.me.dead && this.time >= this.ghost) all.push(me);
    const lead = Math.max(this.me.prog, ...this.cars.map(r => r.human ? r.prog : -1e9));
    for (const r of this.cars) {
      if (r.remote) { this.follow(r, dt); continue; } if (r.dead) continue;
      const run = this.state !== 'grid' && this.time > r.react, i = Math.floor((((r.prog + LINE) % L + L) % L) / T.ds) % N, j = (i + Math.ceil(r.v * .10 / T.ds)) % N;
      // leggero elastico: chi è molto avanti rallenta un filo, chi è dietro spinge
      const gap = (lead - r.prog) / 100, el = cl(gap * .018, -.075, .04); let vt = this.p.v[j] * Math.sqrt(r.k) * (1 + el) * (1 - .30 * Math.max(0, r.dm - .25)), want = this.p.line[(i + 6) % N] + r.off; if (r.time != null) vt = Math.min(vt, 42);
      // traffico: sceglie il lato libero, altrimenti si accoda
      let near = null; for (const o of all) if (o !== r) { const a = o.prog - r.prog; if (a > -1 && a < 11 + r.v * .42 && (!near || a < near.a)) near = { o, a }; }
      if (near && near.o.v < r.v + 3) { const o = near.o, side = Math.abs(o.d - r.d) > .6 ? Math.sign(r.d - o.d) : o.d > 0 ? -1 : 1; let p = o.d + side * 2.55; if (Math.abs(p) > 4.5) p = o.d - side * 2.55; want = cl(p, -4.5, 4.5); if (Math.abs(o.d - r.d) < 2.05 && near.a < 6.2 + r.v * .10) vt = Math.min(vt, Math.max(0, o.v - (near.a < 5.4 ? 2.5 : 0) + (near.a - 5.4) * .9)); }
      for (const o of all) if (o !== r && Math.abs(o.prog - r.prog) < 4.9 && Math.abs(o.d - r.d) < 2.25) want = r.d + (Math.sign(r.d - o.d) || (r.i % 2 ? 1 : -1)) * 1.6; want = cl(want, -5.1, 5.1);
      // fuori controllo: l'auto scivola e gira su se stessa finché l'attrito non la ferma, poi si rimette dritta
      if (r.loss) { r.loss += dt; const mg = this.t.map.grip * 9.81, sl = Math.abs(Math.sin(r.yaw)), f = mg * (.22 + .62 * sl) * dt; r.v = Math.max(0, r.v - f); r.vd -= Math.sign(r.vd) * Math.min(Math.abs(r.vd), mg * .55 * dt); r.yaw += r.yr * dt; r.yr *= Math.exp(-dt * (.75 + (r.v < 8 ? 2.2 : 0))); r.a = -f / dt; r.brk += (1 - r.brk) * Math.min(1, dt * 8); r.d += r.vd * dt; this.rail(r); r.prog += r.v * dt * (1 / (1 - r.d * T.P[i].k)); if (r.loss > 1.5 && (r.v < 4 || (Math.abs(r.yr) < .5 && Math.abs(Math.sin(r.yaw)) < .35 && Math.cos(r.yaw) > 0))) { r.loss = 0; r.yaw = Math.atan2(Math.sin(r.yaw), Math.cos(r.yaw)); r.yr = 0; } continue; }
      if (Math.abs(r.yaw) > .22) { vt = Math.min(vt, 7); const w = Math.min(1.5, .35 + r.v * .22) * dt; r.yaw -= Math.sign(r.yaw) * Math.min(Math.abs(r.yaw), w); r.yr = 0; } else { r.yr += (-r.yaw * 26 - r.yr * 7) * dt; r.yaw += r.yr * dt; }
      let a = 0; if (run) { const pw = Math.min(8.6 * this.mu ** .4 * this.t.map.grip ** .4, 330 * r.k / Math.max(r.v, 5)) * (r.v > 0 ? 1 : 1) * (1 - .35 * r.dm) - .00036 * r.v * r.v - .15; a = r.v < vt ? Math.min(pw, (vt - r.v) * 5) : Math.max(-10.5 * this.mu, (vt - r.v) * 5); } r.brk += ((a < -1.5 ? 1 : 0) - r.brk) * Math.min(1, dt * 12); r.a = a; r.v = Math.max(0, r.v + a * dt);
      const lat = cl((want - r.d) * 1.25, -1, 1) * Math.min(3.4, r.v * .16); r.vd += (lat - r.vd) * Math.min(1, dt * 4.5); r.d += r.vd * dt; this.rail(r); r.prog += r.v * dt / (1 - r.d * T.P[i].k); if (r.time == null && r.prog >= LAPS * L) { r.time = this.time - (r.prog - LAPS * L) / Math.max(r.v, 1); if (!this.first && this.me.time == null) this.ev ||= 'won'; }
    }
    this.contact(dt);
  }
  // la mia auto è distrutta: fuori fino al prossimo giro
  die(why, col) { const L = this.t.L, me = this.me; if (me.dead || me.time != null) return; me.dead = true; me.why = why; me.at = this.time; this.out.push({ r: { n: 'Tu', c: col, i: -1 }, lap: this.lap, why }); this.wait = this.cars.filter(r => !r.dead && r.time == null).map(r => [r, Math.floor(Math.max(r.prog, 0) / L)]); this.left = this.wait.map(e => e[0]); this.next = Math.min(Math.floor(Math.max(me.prog, 0) / L) + 1, LAPS - 1); }
  back() { const c = this.car, me = this.me, L = this.t.L; me.dead = false; me.why = ''; this.wait = null; this.left = []; this.pushed = null; this.out = this.out.filter(o => o.r.i !== -1); c.reset(6); c.place(LINE + .5, this.slot % 2 ? 2.3 : -2.3); me.prog = this.next * L + .5; this.s0 = c.at.s; c.hold = true; while (this.laps.length < this.next) { this.laps.push(this.time - this.mark); this.mark = this.time; } this.regrid = 3.9; this.count = 3.9; this.ghost = this.time + 6.5; this.ev = 'back'; }
  // auto guidata altrove: la sua ultima posizione nota, portata avanti fino a questo istante
  follow(r, dt) {
    const s = r.net; if (!s) return; if (r.dead) { if (s.dead || r.time != null) return; r.dead = false; r.dm = 0; r.g.visible = true; r.prog = s.prog; r.y = null; this.out = this.out.filter(o => o.r !== r); } const age = cl((this.wall() - s.t) / 1000, 0, .45), P = this.t.P[this.at(r.prog, r.d).i], k = 1 - Math.exp(-dt * 9), run = s.v / (1 - cl(s.d, -7, 7) * P.k); r.a = (s.v - r.v) / Math.max(dt, .004); r.v += (s.v - r.v) * k; r.vd += (s.vd - r.vd) * k; r.prog += run * dt; const e = s.prog + run * age - r.prog; r.prog += Math.abs(e) > 14 ? e : e * k; const m = RAIL - 1.0; r.d = cl(r.d + r.vd * dt * .8 + (cl(s.d + s.vd * age, -m, m) - r.d) * k, -m, m); const w = s.yaw - r.yaw; r.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k; r.brk += (s.brk - r.brk) * k; r.dm = s.dm; r.time = s.time;
    if (s.dead && r.time == null) { const q = this.at(r.prog, r.d); r.dead = true; r.dm = 1; this.hits.push({ r, v: 20, e: 1, nx: q.tx, nz: q.tz, by: false, boom: true }); this.out.push({ r, lap: cl(Math.floor(r.prog / this.t.L) + 1, 1, LAPS), why: s.why }); }
  }
  // stato da spedire: la mia auto oppure un avversario guidato da questo computer
  wire(r, slot, t) { const c = this.car; if (r !== this.me) return { slot, t, prog: r.prog, d: r.d, v: r.v, vd: r.vd, yaw: r.yaw, brk: r.brk, dm: Math.min(1, r.dm), dead: r.dead, time: r.time, why: r.why }; const cs = Math.cos(c.psi), sn = Math.sin(c.psi), vx = c.u * cs - c.v * sn, vz = -c.u * sn - c.v * cs, v = vx * c.tx + vz * c.tz, vd = -vx * c.tz + vz * c.tx, y = c.psi - Math.atan2(-c.tz, c.tx) + Math.atan2(vd, Math.max(6, v)); return { slot, t, prog: r.prog, d: c.at.d, v, vd, yaw: Math.atan2(Math.sin(y), Math.cos(y)), brk: c.brk, dm: Math.min(1, c.dm), dead: r.dead, time: r.time, why: r.why, ghost: this.time < this.ghost || this.regrid > 0, soft: this.harm === false }; }
  // guardrail: rimbalzo, testacoda e danno
  rail(r) { const m = RAIL - 1.05; if (Math.abs(r.d) <= m) return; const s = Math.sign(r.d); r.d = s * m; const v = r.vd * s; if (v <= 0) return; if (v > 2.2) { const q = this.at(r.prog, r.d); this.hurt(r, v * .8, -q.tz * s, q.tx * s, 'rail'); if ((r.by || (this.me.time == null && !this.me.dead)) && this.time - r.shove < 2 && !(this.time - r.foul < 6)) { r.foul = this.time; const sec = r.dead ? 10 : 5; if (r.by) this.posts.push({ k: 'f', to: r.by.slot, from: r.slot, sec }); else { this.me.pen += sec; this.fouls.push({ r, sec }); } } r.v *= 1 - Math.min(.45, v * .05); this.kick(r, 0, s * v * .16); } r.vd = -s * v * .32; }
  // spinta laterale e rotazione: oltre un certo punto il pilota perde l'auto
  kick(r, vd, yr) { r.vd += vd; r.yr = cl(r.yr + yr, -7, 7); if (!r.loss && (Math.abs(r.yr) > 1.35 || Math.abs(r.vd) > 5.2)) r.loss = .001; }
  // danno all'avversario; n punta dall'avversario verso l'ostacolo; by: 'rail', il giocatore (this.me), un'altra auto o lo scoppio di un'auto
  // fra auto la lamiera cede e il danno è un quarto; contro il guardrail resta pieno
  hurt(r, v, nx, nz, by, blast) {
    const rail = by === 'rail', from = rail ? this.time - r.shove < 3 ? r.by || this.me : null : by, soft = !!from && (from === this.me ? this.harm === false : !!from.net?.soft), key = rail ? 'hurtR' : 'hurtT'; if (r.dead || v < (rail ? 2.2 : 3) || this.time - (r[key] ?? -9) < (rail ? .22 : .35)) return; r[key] = this.time; if (!rail) r.push = { by, t: this.time };
    const e = cl((v - 2.2) / 15.8, 0, 1); r.dm += (.04 + e * .78) * (rail ? WALL : CONTACT) * +!soft; const boom = r.dm >= 1; this.hits.push({ r, v, e, nx, nz, by: by === this.me, boom, soft });
    if (boom) { const w = rail ? r.push && this.time - r.push.t < 4 ? r.push.by : null : by, me = w === this.me; r.dead = true; r.outAt = this.time; r.why = blast ? `nello scoppio di ${w.n}` : rail ? me ? 'guardrail, per una tua spinta' : 'contro il guardrail' : me ? 'per un tuo urto' : `scontro con ${w.n}`; const mine = r.why; if (this.clk && !blast) { const who = me ? this.me.name : w?.human ? w.n : null; if (who) r.why = rail ? `guardrail, spinta di ${who}` : `urto con ${who}`; } this.out.push({ r, lap: cl(Math.floor(r.prog / this.t.L) + 1, 1, LAPS), me, why: me ? mine : r.why }); }
  }
  // onda d'urto di un'esplosione
  blast(r) { const w = o => { const a = o.prog - r.prog, b = (o.d ?? 0) - r.d, D = Math.hypot(a, b); return D < 11 ? { k: 1 - D / 11, a: a / (D || 1), b: b / (D || 1) } : null; }; for (const o of this.cars) if (o !== r && !o.dead && !o.remote) { const q = w(o); if (!q) continue; o.v = Math.max(0, o.v + q.a * q.k * 5); this.kick(o, q.b * q.k * 5, (Math.random() - .5) * q.k * 4); const p = this.at(o.prog, o.d); this.hurt(o, q.k * 8, -p.tx * q.a + p.tz * q.b, -p.tz * q.a - p.tx * q.b, r, true); } return this.clk && !this.bumps ? null : w({ prog: this.me.prog, d: this.car.at.d }); }
  // contatti: niente compenetrazioni, scambio di velocità, testacoda se colpisci l'angolo
  contact(dt) {
    const c = this.car, cs = Math.cos(c.psi), sn = Math.sin(c.psi), live = this.cars.filter(r => !r.dead && !r.remote);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) { const p = live[i], q = live[j], a = p.prog - q.prog, b = p.d - q.d, px = 4.35 - Math.abs(a), pd = 1.85 - Math.abs(b); if (px <= 0 || pd <= 0) continue; const T = this.at(p.prog, p.d);
      if (pd < px * .55) { const s = Math.sign(b) || 1, dv = Math.max(0, (q.vd - p.vd) * s); p.d += s * pd * .5; q.d -= s * pd * .5; this.kick(p, s * dv * .6, s * a * .10 * dv); this.kick(q, -s * dv * .6, s * a * .10 * dv); this.hurt(p, dv, T.tz * s, -T.tx * s, q); this.hurt(q, dv, -T.tz * s, T.tx * s, p); }
      else { const s = Math.sign(a) || 1, dv = Math.max(0, (q.v - p.v) * s); p.prog += s * px * .5; q.prog -= s * px * .5; p.v = Math.max(0, p.v + s * dv * .6); q.v = Math.max(0, q.v - s * dv * .6); if (dv > 3) { this.kick(p, b * dv * .08, -s * b * dv * .11); this.kick(q, -b * dv * .08, s * b * dv * .11); } this.hurt(p, dv * .8, -T.tx * s, -T.tz * s, q); this.hurt(q, dv * .8, T.tx * s, T.tz * s, p); } }
    if (this.clk) { if (this.bumps) this.friends(cs, sn, dt); if (!this.bumps || this.me.time != null || this.time < this.ghost) return; } if (this.time < this.ghost) return;
    for (const r of live) {
      let a = r.prog - this.me.prog; a -= this.t.L * Math.round(a / this.t.L); if (Math.abs(a) > 6) continue; const b = r.d - c.at.d, sw = Math.abs(Math.sin(r.yaw)) * 1.1, px = 4.55 - sw * .5 - Math.abs(a), pd = 1.98 + sw - Math.abs(b); if (px <= 0 || pd <= 0 || c.hold || (r.y != null && Math.abs(r.y - c.y) > 1.1)) continue; const cu = c.u, al = c.tx * cs - c.tz * sn, vx = c.u * cs - c.v * sn, vz = -c.u * sn - c.v * cs, vl = -vx * c.tz + vz * c.tx;
      const hitBy = (v, nx, nz) => { if (v > 2.5 && (!c.impact || v > c.impact.v)) c.impact = { v, nx, nz, sp: Math.hypot(c.u, c.v), car: r }; };
      if (pd < px * .55) { const s = Math.sign(b) || 1, push = pd * .5, dv = Math.max(0, (vl - r.vd) * s); if (dv > .8) { r.shove = this.time; r.by = null; } hitBy(dv * .85, -c.tz * s, c.tx * s); this.hurt(r, dv * 1.15, c.tz * s, -c.tx * s, this.me); r.d = cl(r.d + s * push, -RAIL + 1.05, RAIL - 1.05); this.kick(r, s * (dv * .62 + .8), s * cl(a / 2.2, -1, 1) * dv * .42); c.x += c.tz * s * push; c.z -= c.tx * s * push; c.v += s * (.4 + dv * .42) * Math.sign(al); c.u *= .998; c.hit = Math.max(c.hit, .2 + Math.min(.6, dv * .08)); }
      else { const front = a > 0, dv = front ? cu * al - r.v * Math.cos(r.yaw * .5) : r.v - cu * al; if (dv > 0) { const f = front ? 1 : -1; if (front && dv > 2) { r.shove = this.time; r.by = null; } hitBy(front ? dv : dv * .5, c.tx * f, c.tz * f); this.hurt(r, dv, -c.tx * f, -c.tz * f, this.me); const e = dv * .62; if (front) { c.u -= e * Math.sign(al); r.v += e * .8; } else { r.v = Math.max(0, r.v - e); c.u += e * .8 * Math.sign(al); } if (dv > 2) this.kick(r, b * dv * .14, -f * (b + (r.i % 2 ? .25 : -.25)) * dv * .19); c.hit = Math.max(c.hit, Math.min(1, dv / 9)); } const m = px * .5 * (front ? 1 : -1); r.prog += m; c.x -= c.tx * m; c.z -= c.tz * m; }
    }
  }
  // urti in rete: ognuno calcola il contatto della propria auto e manda all'altro la sua parte; chi l'ha già sentito da sé ignora il messaggio
  friends(cs, sn, dt) {
    const c = this.car, now = this.wall(); if (c.hold || this.me.dead || this.me.time != null || this.time < this.ghost) return;
    for (const r of this.cars) {
      if (!r.remote || r.dead || r.time != null || !r.net || r.net.ghost || now - r.net.t > 900) continue; let a = r.prog - this.me.prog; a -= this.t.L * Math.round(a / this.t.L); if (Math.abs(a) > 6) continue; const b = r.d - c.at.d, sw = Math.abs(Math.sin(r.yaw)) * 1.1, px = 4.55 - sw * .5 - Math.abs(a), pd = 1.98 + sw - Math.abs(b); if (px <= 0 || pd <= 0) continue;
      const vx = c.u * cs - c.v * sn, vz = -c.u * sn - c.v * cs, vt = vx * c.tx + vz * c.tz, vl = -vx * c.tz + vz * c.tx, fresh = this.time - r.touch > .4, bot = !r.human, h = { to: r.slot, from: this.slot };
      if (pd < px * .55) { const s = Math.sign(b) || (this.slot < r.slot ? 1 : -1), dv = Math.max(0, (vl - r.vd) * s), y = s * cl(a / 2.2, -1, 1) * dv; { const m = Math.min(pd * .5, dt * 5); c.x += c.tz * s * m; c.z -= c.tx * s * m; } if (!fresh || dv < .25) continue; const ag = vl * s >= -r.vd * s; this.feel({ v: dv * .85, nx: -c.tz * s, nz: c.tx * s, du: 0, dl: -s * (.4 + dv * .42), yr: cl(y * .16, -1.5, 1.5), ag: !ag }, r); Object.assign(h, { v: dv * (bot ? 1.15 : .85), nx: c.tz * s, nz: -c.tx * s, du: 0, dl: s * (bot ? dv * .62 + .8 : .4 + dv * .42), yr: bot ? y * .42 : cl(y * .16, -1.5, 1.5), ag }); }
      else { const f = a > 0 ? 1 : -1, dv = a > 0 ? vt - r.v : r.v - vt; { const m = Math.min(px * .5, dt * 7); c.x -= c.tx * f * m; c.z -= c.tz * f * m; } if (!fresh || dv < .25) continue; const hit = a > 0; this.feel({ v: hit ? dv : dv * .5, nx: c.tx * f, nz: c.tz * f, du: hit ? -dv * .62 : dv * .5, dl: 0, yr: 0, ag: !hit }, r); Object.assign(h, { v: bot || !hit ? dv : dv * .5, nx: -c.tx * f, nz: -c.tz * f, du: hit ? dv * .5 : -dv * .62, dl: bot && dv > 2 ? b * dv * .14 : 0, yr: dv > 2 ? cl(-f * b * dv * (bot ? .19 : .08), -4, 4) : 0, ag: hit }); }
      this.posts.push({ k: 'b', h });
    }
  }
  // la mia auto riceve la sua parte di un urto con r
  feel(h, r) {
    const c = this.car, cs = Math.cos(c.psi), sn = Math.sin(c.psi), x = c.tx * h.du - c.tz * h.dl, z = c.tz * h.du + c.tx * h.dl; r.touch = this.time; c.u += x * cs - z * sn; c.v += -x * sn - z * cs; c.r += h.yr; c.hit = Math.max(c.hit, .15 + Math.min(.85, h.v * .09)); if (h.ag && h.v > .7) this.pushed = { r, t: this.time }; if (h.v > 2.5 && (!c.impact || h.v > c.impact.v)) c.impact = { v: h.v, nx: h.nx, nz: h.nz, sp: Math.hypot(c.u, c.v), car: r, soft: !!r.net?.soft };
  }
  // urto arrivato dalla rete: per me oppure, se faccio da arbitro, per un bot
  take(h) {
    if (!this.bumps || !this.clk || this.state !== 'run') return; const f = this.cars.find(r => r.slot === h.from); if (!f) return; if (h.to === this.slot) { if (this.time - f.touch > .4 && !this.car.hold && !this.me.dead && this.me.time == null && this.time > this.ghost) this.feel(h, f); return; }
    const r = this.cars.find(q => q.slot === h.to); if (!r || r.remote || r.dead || (r.from?.[h.from] ?? -9) > this.time - .3) return; (r.from ||= {})[h.from] = this.time; r.v = Math.max(0, r.v + h.du); this.kick(r, h.dl, h.yr); if (h.v > .7) { r.shove = this.time; r.by = f; } this.hurt(r, h.v, h.nx, h.nz, f);
  }
  // ho preso il guardrail: se qualcuno mi ci ha appena spinto, la penalità è sua
  railed(v) { const p = this.pushed; if (!p?.r.human || v < 3 || this.time - p.t > 2 || this.time - (p.r.fined ?? -9) < 6) return; p.r.fined = this.time; this.posts.push({ k: 'f', to: p.r.slot, from: this.slot, sec: this.me.dead ? 10 : 5 }); }
  fine(f) { if (this.me.time != null || this.me.dead) return; const r = this.cars.find(q => q.slot === f.from); if (!r) return; this.me.pen += f.sec; this.fouls.push({ r, sec: f.sec }); }
  pose(dt, night) {
    if (this.state === 'off') return; for (const r of this.cars) {
      if (r.dead) { r.g.visible = false; continue; } const far = Math.abs(r.prog - this.me.prog), q = this.at(r.prog, r.d), h = Math.atan2(-q.tz, q.tx) - Math.atan2(r.vd, Math.max(6, r.v)); { const vg = q.gr * r.v; if (r.y === undefined || r.y === null || Math.abs(r.y - q.y) > 6) { r.y = q.y; r.vy = vg; } r.vy -= 9.81 * 1.12 * dt; let y = r.y + r.vy * dt; const fly = y > q.y + .03; if (!fly) { y = q.y; r.vy = vg; } r.y = y; r.pt = (r.pt ?? Math.atan(q.gr)); r.pt += ((fly ? Math.atan2(r.vy, Math.max(12, r.v)) : Math.atan(q.gr)) - r.pt) * Math.min(1, dt * (fly ? 3 : 14)); } r.g.position.set(q.x, r.y, q.z); r.g.rotation.set(0, h + r.yaw, r.pt * Math.cos(r.yaw), 'YZX'); const k = this.t.P[q.i].k; r.body.rotation.set(cl(-k * r.v * r.v * .0028, -.045, .045) + cl(Math.sin(r.yaw) * r.v * .004, -.09, .09), 0, cl((r.a || 0) * .0022, -.022, .018)); r.steer = (r.steer || 0) + (cl(-k * 3.2 - r.vd * .02, -.4, .4) - (r.steer || 0)) * Math.min(1, dt * 6);
      for (const w of r.wheels) { w.sp.rotation.z -= r.v / .36 * dt * w.s; if (w.f) w.h.rotation.y = (w.s < 0 ? Math.PI : 0) + r.steer; }
      r.tail.emissiveIntensity = .35 + (night ? 1.4 : 0) + 3 * r.brk; for (const f of r.fl) f.material.opacity = f.userData.front ? night * .9 : night * .35 + r.brk * .55; for (const f of r.fl) f.visible = f.material.opacity > .02; { const c = this.car, dx = q.x - c.x, dz = q.z - c.z, f = dx * Math.cos(c.psi) - dz * Math.sin(c.psi), D = Math.hypot(dx, dz), o = cl((f + 2.8) / 2, 0, 1) * cl((130 - D) / 40, 0, 1) * (.42 + .46 * cl((D - 5) / 14, 0, 1)), z = cl(Math.max(D / 19, .62 + .5 * cl((D - 5) / 9, 0, 1)), .62, 4); r.lab.visible = o > .02; r.lab.material.opacity = o; r.lab.scale.set(2.62 * z, .49 * z, 1); r.lab.position.y = 1.72 + .3 * z; }
    }
  }
  static rpm(v) { const g = [11.9, 8.9, 7.05, 5.75, 4.8, 4.08, 3.49]; for (const q of g) { const r = v / .368 * 9.549 * q; if (r < 8300) return Math.max(1100, r); } return 8500; }
}
