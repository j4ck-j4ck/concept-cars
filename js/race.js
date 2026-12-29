// Avversari e gara: corrono sulla stessa strada, con limiti fisici di aderenza, freni e potenza
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildBody, AX } from './body.js';
import { MODELS } from './models.js';
import { lathe } from './surface.js';
import { canvas, tex } from './materials.js';
import { drop, ramp, RAIL } from './track.js';

export const LAPS = 3, LINE = 12, G = 9.81;
export const LEVEL = { facile: .43, medio: .57, difficile: .70 };
const WHO = [{ n: 'Bianca', c: '#d8d4c8', st: 0, k: 1.0, m: 1 }, { n: 'Nico', c: '#b3131b', st: 1, k: .988, m: 0 }, { n: 'Greta', c: '#1746b8', st: 0, k: .975, m: 3 }, { n: 'Tito', c: '#e8a20c', st: 1, k: .962, m: 5 }, { n: 'Leo', c: '#5b2a86', st: 0, k: .95, m: 4 }];
const cl = (v, a, b) => Math.min(b, Math.max(a, v));

// linea ideale e velocità massima in ogni punto, con frenate e accelerazioni possibili
export function profile(T, mu) {
  const { P, N, ds } = T, line = new Float32Array(N), v = new Float32Array(N);
  for (let i = 0; i < N; i++) { let a = 0, w = 0; for (let m = -14; m <= 14; m++) { const g = Math.exp(-m * m / 70); a += P[(i + m + N) % N].k * g; w += g; } line[i] = 3.0 * Math.tanh(a / w * 170); }
  for (let i = 0; i < N; i++) v[i] = Math.min(93, Math.sqrt(mu * G * 1.25 / Math.max(Math.abs(P[i].k), 1e-4)));
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[(i + 1) % N] ** 2 + 2 * 8.6 * mu * ds));
  return { line, v };
}

export function rivalModel(M, Z, wing = Z.def.wing) {
  const L = {}; for (const k in M) L[k] = M[k]; const { root, wings, struts, livery, warp } = buildBody(L, true, Z); root.updateMatrixWorld(true); wings.forEach((g, i) => g.visible = i === wing || (i === 0 && wing === 1)); struts.forEach(o => o.visible = wing < 2);
  const name = new Map(Object.entries(M).map(([k, m]) => [m, k])), to = k => ({ paint: 'paint', stripe: 'stripe', carbon: 'dark', gloss: 'dark', mesh: 'dark', wall: 'dark', blackDS: 'dark', liner: 'dark', dark: 'dark', glass: 'glass', tail: 'tail', tailDim: 'tail', drl: 'drl', lens: 'drl', gold: 'gold', goldDS: 'gold', steel: 'gold', mirror: 'gold', rubber: 'dark', leather: 'dark', leatherDark: 'dark', carpet: 'dark' }[k]), out = {};
  const seen = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; }, liv = livery.map(a => new Set(a));
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !seen(o)) return; const k = name.get(o.material); let t = to(k); if (k === 'black' && (o.geometry.type === 'BoxGeometry' || o.geometry.type === 'ExtrudeGeometry')) t = 'dark'; if (!t) return; if (liv[0].has(o) || liv[1].has(o)) { if (k !== 'stripe') return; t = liv[0].has(o) ? 'st0' : 'st1'; } let q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); if (o.matrixWorld.determinant() < 0) return; for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n); (out[t] ||= []).push(q); });
  const geo = {}; for (const k in out) geo[k] = mergeGeometries(out[k]); root.traverse(o => o.geometry?.dispose());
  // ruota leggera
  const wheel = (R, W) => { const h = W / 2, r = R - .073, tyre = lathe([[-h, r], [-h, R - .02], [-h + .03, R], [h - .03, R], [h, R - .02], [h, r]], 40), rim = [lathe([[-h + .02, r], [-h + .04, r - .02], [h - .03, r - .02], [h, r + .002]], 40), lathe([[h - .10, .05], [h - .05, .045], [h - .045, 0]], 16)]; for (let k = 0; k < 10; k++) { const b = new THREE.BoxGeometry(r - .03, .024, .022).translate(r / 2 + .02, 0, h - .035).rotateZ(k * Math.PI / 5); rim.push(b); } const disc = lathe([[h - .14, .1], [h - .14, r - .055], [h - .11, r - .055], [h - .11, 0]], 32), cln = q => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); return q; }; return { tyre: cln(tyre), rim: mergeGeometries(rim.map(cln)), disc: cln(disc) }; };
  return { geo, wf: wheel(AX.rf, .255), wr: wheel(AX.rr, .325), warp, Z };
}

export function buildRivals(M, parent, flareT, shadeT, few) {
  const made = {}, modelOf = w => { const m = few && w.m > 1 ? w.m % 2 : w.m; return made[m] ||= rivalModel(M, MODELS[m]); }, shadow = new THREE.MeshBasicMaterial({ map: shadeT, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }), dark = M.gloss, glass = new THREE.MeshPhysicalMaterial({ color: '#06080a', roughness: .04, clearcoat: 1 }), mats = [glass];
  return { mats, cars: WHO.map((w, i) => {
    const g = new THREE.Group(), body = new THREE.Group(); parent.add(g); g.add(body); g.matrixAutoUpdate = true; const paint = M.paint.clone(); paint.color.set(w.c); paint.metalness = .45; paint.roughness = .32; paint.clearcoat = 1; paint.clearcoatRoughness = .02; const tail = M.tail.clone(), rim = M.rim.clone(); rim.color.set(['#c9ccd1', '#15161a', '#d0a866', '#2b2d31', '#c9ccd1'][i]); mats.push(paint, tail, rim);
    const model = modelOf(w), W3 = model.warp, lift = model.Z.lift || 0, wk = model.Z.wk || 1; body.position.y = lift; const add = (q, m, p = body) => { if (!q) return; const o = new THREE.Mesh(q, m); p.add(o); return o; }, B = model.geo; add(B.paint, paint); add(B.dark, dark); add(B.glass, glass); add(B.tail, tail); add(B.drl, M.drl); add(B.gold, rim); add(B['st' + w.st], M.stripe);
    const wheels = []; for (const [x, R, z, q, f] of [[AX.f, AX.rf, .835, model.wf, 1], [AX.r, AX.rr, .835, model.wr, 0]]) for (const s of [1, -1]) { const h = new THREE.Group(), sp = new THREE.Group(); { const q3 = W3(x, .4, z); h.position.set(q3[0], R * wk, q3[2] * s); h.scale.setScalar(wk); } if (s < 0) h.rotation.y = Math.PI; h.add(sp); g.add(h); add(q.tyre, M.rubber, sp); add(q.rim, rim, sp); add(q.disc, M.steel, h); wheels.push({ h, sp, s, f }); }
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.7), shadow); sh.rotation.x = -Math.PI / 2; sh.position.y = .04; g.add(sh);
    const fl = [[2.1, .56, .72, '#ffffff', 1.5], [-2.36, .715, .665, '#ff2a1a', .75]].flatMap(([x, y, z, c, k]) => [1, -1].map(s => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareT, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); { const q3 = W3(x, y, z); o.position.set(q3[0], q3[1] + lift, q3[2] * s); } o.scale.setScalar(k); o.userData.front = x > 0; g.add(o); return o; }));
    // cartello col nome sopra il tetto
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(canvas(256, 72, (c, W, H) => { c.fillStyle = '#0e1113d9'; c.beginPath(); c.roundRect(2, 2, W - 4, H - 4, 34); c.fill(); c.fillStyle = w.c; c.beginPath(); c.arc(38, H / 2, 13, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '800 38px "Red Hat Display",system-ui,sans-serif'; c.textBaseline = 'middle'; c.fillText(w.n, 64, H / 2 + 3); })), transparent: true, depthWrite: false, toneMapped: false })); lab.position.y = 1.95; lab.scale.set(1.75, .49, 1); g.add(lab); g.visible = false;
    return { ...w, g, body, wheels, tail, fl, lab, prog: 0, d: 0, v: 0, hd: 0, brk: 0, y: 0, vd: 0, time: null, i };
  }) };
}

export class Race {
  constructor(track, car, cars) { this.t = track; this.car = car; this.cars = cars; this.state = 'off'; this.me = { n: 'Tu', me: true, prog: 0, time: null }; this.prof = {}; }
  prep(level) {
    this.level = level; const mu = LEVEL[level] * this.t.map.grip * this.car.wx; this.p = this.prof[level + this.car.wx] ||= profile(this.t, mu); this.mu = mu; this.time = 0; this.count = 4.2; this.state = 'grid'; this.done = false;
    this.cars.forEach((r, i) => { const pr = -9 - i * 8.5; Object.assign(r, { prog: pr, d: i % 2 ? 2.3 : -2.3, v: 0, vd: 0, hd: 0, time: null, brk: 0, bump: 0, y: null, pt: null, react: .12 + ((i * 37) % 10) / 28, off: 0 }); r.g.visible = true; });
    const pm = -9 - this.cars.length * 8.5; this.me.time = null; this.car.reset(6); this.car.place(LINE + pm, this.cars.length % 2 ? 2.3 : -2.3); this.me.prog = pm; this.s0 = this.car.at.s; this.car.hold = true; this.car.trip = 0; this.laps = []; this.mark = 0;
  }
  off() { this.state = 'off'; this.car.hold = false; this.cars.forEach(r => r.g.visible = false); }
  get lap() { return cl(Math.floor(this.me.prog / this.t.L) + 1, 1, LAPS); }
  order() { return [this.me, ...this.cars].sort((a, b) => a.time != null || b.time != null ? (a.time ?? 1e9) - (b.time ?? 1e9) || b.prog - a.prog : b.prog - a.prog); }
  at(prog, d) { const T = this.t, s = ((prog + LINE) % T.L + T.L) % T.L, f = s / T.ds, i = Math.floor(f) % T.N, t = f - Math.floor(f), p = T.P[i], q = T.P[(i + 1) % T.N], m = (a, b) => a + (b - a) * t, tx = m(p.tx, q.tx), tz = m(p.tz, q.tz); return { i, x: m(p.x, q.x) - tz * d, z: m(p.z, q.z) + tx * d, ...(() => { const v = ramp(T, i, t); return { y: v.y + drop(d), gr: v.g }; })(), tx, tz }; }
  update(dt) {
    if (this.state === 'off') return; const T = this.t, N = T.N, c = this.car, L = T.L; this.ev = null;
    if (this.state === 'grid') { const o = Math.ceil(this.count); this.count -= dt; if (this.count <= 0) { this.state = 'run'; c.hold = false; this.ev = 'go'; } else if (Math.ceil(this.count) !== o && this.count < 3) this.ev = 'tick'; } else this.time += dt;
    let ds = c.at.s - this.s0; if (ds > L / 2) ds -= L; if (ds < -L / 2) ds += L; this.s0 = c.at.s; this.me.prog += ds; const lp = Math.floor(this.me.prog / L);
    if (this.state !== 'grid' && this.me.time == null && lp > this.laps.length) { this.laps.push(this.time - this.mark); this.mark = this.time; if (lp >= LAPS) { this.me.time = this.time; this.done = true; this.ev = 'finish'; } else this.ev = 'lap'; }
    const cu = c.u * (c.tx * Math.cos(c.psi) - c.tz * Math.sin(c.psi)), me = { prog: this.me.prog, d: c.at.d, v: cu }, all = [...this.cars, me];
    for (const r of this.cars) {
      const run = this.state !== 'grid' && this.time > r.react, i = Math.floor((((r.prog + LINE) % L + L) % L) / T.ds) % N, j = (i + Math.ceil(r.v * .10 / T.ds)) % N;
      // leggero elastico: chi è molto avanti rallenta un filo, chi è dietro spinge
      const gap = (this.me.prog - r.prog) / 100, el = cl(gap * .018, -.075, .04); let vt = this.p.v[j] * Math.sqrt(r.k) * (1 + el), want = this.p.line[(i + 6) % N] + r.off; if (r.time != null) vt = Math.min(vt, 42);
      // traffico: sceglie il lato libero, altrimenti si accoda
      let near = null; for (const o of all) if (o !== r) { const a = o.prog - r.prog; if (a > -1 && a < 11 + r.v * .42 && (!near || a < near.a)) near = { o, a }; }
      if (near && near.o.v < r.v + 3) { const o = near.o, side = Math.abs(o.d - r.d) > .6 ? Math.sign(r.d - o.d) : o.d > 0 ? -1 : 1; let p = o.d + side * 2.55; if (Math.abs(p) > 4.5) p = o.d - side * 2.55; want = cl(p, -4.5, 4.5); if (Math.abs(o.d - r.d) < 2.05 && near.a < 6.2 + r.v * .10) vt = Math.min(vt, Math.max(0, o.v - (near.a < 5.4 ? 2.5 : 0) + (near.a - 5.4) * .9)); }
      for (const o of all) if (o !== r && Math.abs(o.prog - r.prog) < 4.9 && Math.abs(o.d - r.d) < 2.25) want = r.d + (Math.sign(r.d - o.d) || (r.i % 2 ? 1 : -1)) * 1.6; want = cl(want, -5.1, 5.1);
      let a = 0; if (run) { const pw = Math.min(8.6 * this.mu ** .4 * this.t.map.grip ** .4, 330 * r.k / Math.max(r.v, 5)) * (r.v > 0 ? 1 : 1) - .00036 * r.v * r.v - .15; a = r.v < vt ? Math.min(pw, (vt - r.v) * 5) : Math.max(-10.5 * this.mu, (vt - r.v) * 5); } r.brk += ((a < -1.5 ? 1 : 0) - r.brk) * Math.min(1, dt * 12); r.a = a; r.v = Math.max(0, r.v + a * dt);
      const lat = cl((want - r.d) * 1.25, -1, 1) * Math.min(3.4, r.v * .16); r.vd += (lat - r.vd) * Math.min(1, dt * 4.5); r.d = cl(r.d + r.vd * dt, -RAIL + 1.05, RAIL - 1.05); r.prog += r.v * dt / (1 - r.d * T.P[i].k); if (r.time == null && r.prog >= LAPS * L) { r.time = this.time - (r.prog - LAPS * L) / Math.max(r.v, 1); if (!this.first && this.me.time == null) this.ev ||= 'won'; }
    }
    this.contact(dt);
  }
  // contatti fra il giocatore e gli altri: niente compenetrazioni, scambio di velocità
  contact() {
    const c = this.car; for (const r of this.cars) {
      let a = r.prog - this.me.prog; if (Math.abs(a) > 6) continue; const b = r.d - c.at.d, px = 4.55 - Math.abs(a), pd = 1.98 - Math.abs(b); if (px <= 0 || pd <= 0 || (r.y != null && Math.abs(r.y - c.y) > 1.1)) continue; const cu = c.u, al = c.tx * Math.cos(c.psi) - c.tz * Math.sin(c.psi);
      const hitBy = (v, nx, nz) => { if (v > 2.5 && (!c.impact || v > c.impact.v)) c.impact = { v, nx, nz, sp: Math.hypot(c.u, c.v), car: r }; };
      if (pd < px * .55) { const s = Math.sign(b) || 1, push = pd * .5; hitBy(Math.abs(c.v) * .8 + Math.abs(r.vd) * .4, -c.tz * s, c.tx * s); r.d = cl(r.d + s * push, -RAIL + 1, RAIL - 1); r.vd += s * 1.6; c.x += c.tz * s * push; c.z -= c.tx * s * push; c.v += s * .7 * Math.sign(al); c.u *= .998; c.hit = Math.max(c.hit, .25); }
      else { const front = a > 0, dv = front ? cu * al - r.v : r.v - cu * al; if (dv > 0) { hitBy(front ? dv : dv * .5, c.tx * (front ? 1 : -1), c.tz * (front ? 1 : -1)); const e = dv * .62; if (front) { c.u -= e * Math.sign(al); r.v += e * .8; } else { r.v = Math.max(0, r.v - e); c.u += e * .8 * Math.sign(al); } c.hit = Math.max(c.hit, Math.min(1, dv / 9)); } const m = px * .5 * (front ? 1 : -1); r.prog += m; c.x -= c.tx * m; c.z -= c.tz * m; }
    }
  }
  pose(dt, night) {
    if (this.state === 'off') return; for (const r of this.cars) {
      const far = Math.abs(r.prog - this.me.prog), q = this.at(r.prog, r.d), h = Math.atan2(-q.tz, q.tx) - Math.atan2(r.vd, Math.max(6, r.v)); { const vg = q.gr * r.v; if (r.y === undefined || r.y === null || Math.abs(r.y - q.y) > 6) { r.y = q.y; r.vy = vg; } r.vy -= 9.81 * 1.12 * dt; let y = r.y + r.vy * dt; const fly = y > q.y + .03; if (!fly) { y = q.y; r.vy = vg; } r.y = y; r.pt = (r.pt ?? Math.atan(q.gr)); r.pt += ((fly ? Math.atan2(r.vy, Math.max(12, r.v)) : Math.atan(q.gr)) - r.pt) * Math.min(1, dt * (fly ? 3 : 14)); } r.g.position.set(q.x, r.y, q.z); r.g.rotation.set(0, h, r.pt, 'YZX'); const k = this.t.P[q.i].k; r.body.rotation.set(cl(-k * r.v * r.v * .0028, -.045, .045), 0, cl((r.a || 0) * .0022, -.022, .018)); r.steer = (r.steer || 0) + (cl(-k * 3.2 - r.vd * .02, -.4, .4) - (r.steer || 0)) * Math.min(1, dt * 6);
      for (const w of r.wheels) { w.sp.rotation.z -= r.v / .36 * dt * w.s; if (w.f) w.h.rotation.y = (w.s < 0 ? Math.PI : 0) + r.steer; }
      r.tail.emissiveIntensity = .35 + (night ? 1.4 : 0) + 3 * r.brk; for (const f of r.fl) f.material.opacity = f.userData.front ? night * .9 : night * .35 + r.brk * .55; const D = far * 1; r.lab.visible = D < 130 && D > 3; const z = cl(D / 26, .75, 3.2); r.lab.scale.set(1.75 * z, .49 * z, 1); r.lab.position.y = 1.75 + .3 * z; r.lab.material.opacity = cl((130 - D) / 40, 0, 1);
    }
  }
  static rpm(v) { const g = [11.9, 8.9, 7.05, 5.75, 4.8, 4.08, 3.49]; for (const q of g) { const r = v / .368 * 9.549 * q; if (r < 8300) return Math.max(1100, r); } return 8500; }
}
