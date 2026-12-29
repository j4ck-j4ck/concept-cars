// Dinamica del veicolo: modello a bicicletta con gomme che saturano, motore, cambio, aerodinamica
import { locate, drop, RAIL, HALF } from './track.js';

const M = 1450, IZ = 2150, A = 1.55, B = 1.17, G = 9.81, R = .368, CDA = .5, HCG = .46;
const GEAR = [11.9, 8.9, 7.05, 5.75, 4.8, 4.08, 3.49], REV = 10.5, IDLE = 950, RED = 8700;
const torque = r => r < 1000 ? 300 : r < 3000 ? 300 + (r - 1000) * .175 : r < 7000 ? 650 : 650 - (r - 7000) * .062;
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), sg = Math.sign;

export class Car {
  constructor(track) { this.t = track; this.ph = { pw: 1, grip: 1, drift: 1 }; this.dm = 0; this.pull = 0; this.impact = null; this.wx = 1; this.trip = 0; this.best = null; this.last = null; this.top = 0; this.reset(6); }
  reset(i) {
    const p = this.t.P[i ?? this.at.i]; Object.assign(this, { x: p.x - p.tz * 2.2, z: p.z + p.tx * 2.2, psi: Math.atan2(-p.tz, p.tx), u: 0, v: 0, r: 0, steer: 0, thr: 0, brk: 0, gear: 1, rpm: IDLE, cut: 0, slip: 0, hit: 0, ax: 0, ay: 0, rev: false, grass: false, vy: 0, air: false, airT: 0, load: 1, land: 0, drift: 0, beta: 0, impact: null, y: undefined });
    this.at = locate(this.t, this.x, this.z, i ?? this.at.i); this.tx = this.at.tx; this.tz = this.at.tz; if (i !== undefined) { this.lap = 0; this.half = false; this.timing = false; } this.pose(1);
  }
  // mette l'auto a una distanza data lungo il giro, spostata di d metri dal centro
  place(s, d) { const T = this.t; s = (s % T.L + T.L) % T.L; const i = Math.floor(s / T.ds) % T.N, p = T.P[i], t = s - p.s; this.x = p.x + p.tx * t - p.tz * d; this.z = p.z + p.tz * t + p.tx * d; this.psi = Math.atan2(-p.tz, p.tx); this.at = locate(T, this.x, this.z, i); this.tx = this.at.tx; this.tz = this.at.tz; this.u = this.v = this.r = this.vy = this.drift = this.beta = 0; this.impact = null; this.air = false; this.load = 1; this.y = undefined; this.pose(1); }
  get kmh() { return Math.hypot(this.u, this.v) * 3.6; }
  // in: { gas, brake, left, right, hand } fra 0 e 1
  update(dt, c) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; this.hit *= Math.exp(-dt * 6); this.land *= Math.exp(-dt * 5); this.shift = 0; for (let i = 0; i < n; i++) this.sub(h, c); this.pose(1 - Math.exp(-dt * 14)); }
  sub(h, c) {
    if (this.hold) { this.thr += (c.gas - this.thr) * h * 9; this.rpm += (IDLE + this.thr * 5200 - this.rpm) * h * 7; this.u = this.v = this.r = 0; this.slip = 0; return; }
    const V = Math.abs(this.u), inp = (c.left || 0) - (c.right || 0), sp3 = Math.hypot(this.u, this.v), beta = sp3 > 2 && this.u > 0 ? Math.atan2(this.v, this.u) : 0; this.beta = beta;
    // derapata: il freno a mano la innesca, gas e sterzo la tengono; raddrizzando, il retro riprende aderenza
    const start = c.hand && sp3 > 6 && this.u > 3 && !this.rev && (inp || Math.abs(beta) > .12), keep = this.drift > .3 && sp3 > 5 && this.u > 1.5 && (Math.abs(beta) > .10 || c.hand) && (inp || Math.abs(beta) > .13); const dt1 = !this.air && (start || keep) ? 1 : 0; this.drift += (dt1 - this.drift) * (1 - Math.exp(-h * (dt1 ? 9 : 5))); if (this.drift < .004) this.drift = 0; const D = this.drift;
    // S frena; da fermi, tenuta premuta, innesta la retromarcia. W fa il contrario
    if (this.u < .6 && this.u > -.3 && c.brake && !c.gas) this.rev = true; if (this.rev && c.gas && this.u > -.6) this.rev = false;
    const go = this.rev ? (c.brake && !c.gas ? 1 : 0) : +c.gas || 0, stop = +(this.rev ? c.gas : c.brake) || 0;
    this.thr += (go - this.thr) * (1 - Math.exp(-h * (go ? 9 : 16))); this.brk += (stop - this.brk) * (1 - Math.exp(-h * 12));
    // volante: più veloce vai, meno angolo serve
    const lim = Math.min(.58, (A + B) * 17 / Math.max(V * V, 1) + .078), want = inp * lim * (1 - D) + D * cl(beta * .95 + inp * .10, -.6, .6) + this.pull * this.dm * Math.min(1, V / 12) * .018, sp = want === 0 || sg(want) !== sg(this.steer) ? 11 : 6.2; this.steer += (want - this.steer) * (1 - Math.exp(-h * (sp + D * 5)));
    // cambio automatico
    const ratio = this.rev ? REV : GEAR[this.gear - 1] * (this.ph.fd || 1), wr = (V + (this.air ? this.thr * 14 : D * this.thr * 6)) / R * 9.549 * ratio; this.cut = Math.max(0, this.cut - h);
    if (!this.rev && !this.cut && !this.air) { const up = this.thr > .5 ? 8450 : 5200, dn = this.thr > .5 ? 5300 : 2500; if (wr > up && this.gear < 7) { this.gear++; this.cut = .11; this.shift = 1; } else if (this.gear > 1 && V / R * 9.549 * GEAR[this.gear - 2] * (this.ph.fd || 1) < (this.brk > .3 ? 6600 : dn + 1400) && wr < dn) { this.gear--; this.cut = .09; this.shift = -1; } }
    if (this.rev) this.gear = 1; const launch = V < 9 ? this.thr * 3600 * (1 - V / 9) : 0, tr = Math.max(IDLE + (V < .3 ? this.thr * 2600 : 0), wr, IDLE + launch); this.rpm += (Math.min(tr, RED + 120) - this.rpm) * (1 - Math.exp(-h * (this.cut ? 26 : 34)));
    // aderenza
    const off = Math.abs(this.at.d) > HALF + .3; this.grass = off; const mg = this.t.map.grip * this.wx * this.ph.grip * (1 - .14 * this.dm), mu = (off ? .72 * (this.ph.off || 1) : 1.36) * (off ? Math.min(1, mg * 1.15) : mg), aero = .62 * V * V, ld = this.air ? 0 : cl(this.load, .12, 2.1), W = M * G * ld, tl = M * this.ax * HCG / (A + B), Nf = cl(W * B / (A + B) - tl + aero * .42, 900, 1e5), Nr = cl(W * A / (A + B) + tl + aero * .58, 900, 1e5);
    let drive = this.cut || this.rpm > RED ? 0 : this.thr * torque(this.rpm) * this.ph.pw * (1 - .4 * this.dm) * ratio * .91 / R; if (V > 11 && this.rev) drive = 0; const tcs = mu * Nr * .93; this.spin = Math.max(0, drive / tcs - 1); drive = Math.min(drive, tcs); // controllo di stabilità: se il posteriore scivola, toglie coppia
    const sr = Math.abs(Math.atan2(this.v - B * this.r, Math.max(V, 3))); drive *= cl(1 - (sr - .095) * 9, .15, 1); drive *= 1 - .5 * Math.min(1, Math.abs(this.steer) / lim) * cl((V - 9) / 14, 0, 1); if (this.rev) drive = -drive;
    const eb = (1 - this.thr) * V > .5 && !this.cut ? (1 - this.thr) * ratio * (45 + this.rpm * .012) / R * cl(V / 6, 0, 1) : 0;
    const bf = this.brk * Math.min(mu * Nf * .9, 14800), br = this.brk * Math.min(mu * Nr * .62, 8200) + (c.hand ? mu * Nr * (V < 5 && !go ? .9 : .32 * (1 - D)) : 0), dir = V < .25 ? this.u / .25 : sg(this.u);
    const res = (CDA * (this.ph.cda || 1) * this.u * Math.abs(this.u)) + (off ? 1500 / (this.ph.off || 1) ** 2 : 210) * cl(this.u, -1, 1) + M * G * this.at.grade * (this.tx * Math.cos(this.psi) - this.tz * Math.sin(this.psi)), Fr = drive - (br + eb) * dir, Ff = -bf * dir;
    // forze laterali (asse y = sinistra)
    const u1 = Math.max(V, 3), af = Math.atan2(this.v + A * this.r, u1) - this.steer * sg(this.u || 1), ar = Math.atan2(this.v - B * this.r, u1);
    const mh = c.hand ? .42 : 1; const cap = (N, F) => mu * N * Math.sqrt(Math.max(.16, 1 - Math.min(1, (F / (mu * N)) ** 2) * .84)), mf = cap(Nf, Ff), mr = cap(Nr, Fr * .72) * 1.07 * mh, Yf = -mf * Math.tanh(17.5 * af), Yr = -mr * Math.tanh(20.5 * ar);
    this.slip = Math.max(Math.abs(af) * (V > 4 ? 1 : 0) - .075, Math.abs(ar) * (V > 4 ? 1 : 0) - .06, 0) * 9 + (V > 5 ? this.brk * (off ? 0 : .12) : 0) + (off ? 0 : Math.min(.5, this.spin * .35) * (V < 25 ? 1 : 0));
    let ax, ay; if (this.air) { ax = -CDA * (this.ph.cda || 1) * this.u * V / M; ay = 0; } else { ax = (Fr + Ff * Math.cos(this.steer) - Yf * Math.sin(this.steer) - res) / M; ay = (Yf * Math.cos(this.steer) + Yr) / M; }
    // in derapata ragiono sulla traiettoria: curva verso dove sterzi, perde poca velocità, il gas la sostiene
    let rd2 = this.r; if (D > 0) { const sv = Math.max(sp3, 4), g1 = mu * G * cl(this.load, .2, 1.6), aLat = inp * g1 * (.76 + .36 * Math.min(1, Math.abs(beta) / .55)) * cl(sv / 9, .3, 1), push = this.cut ? 0 : this.thr * Math.min(g1 * .46 * this.ph.drift, 300000 * this.ph.pw / M / sv), slope = G * this.at.grade * (this.tx * Math.cos(this.psi + beta) - this.tz * Math.sin(this.psi + beta)), aLon = push - g1 * (.06 + (.34 + .022 * sv) * Math.abs(Math.sin(beta))) - (c.hand ? .20 * g1 : 0) - this.brk * g1 * .8 - CDA * (this.ph.cda || 1) * sv * sv / M - slope, cb = Math.cos(beta), sb = Math.sin(beta), dx = aLon * cb - aLat * sb, dy = aLon * sb + aLat * cb; ax += (dx - ax) * D; ay += (dy - ay) * D;
      const bT = -inp * (c.hand ? .74 : .40 + .24 * this.thr) * cl(sv / 14, .45, 1); rd2 = aLat / sv + cl((beta - bT) * 4.2, -2.4, 2.4); }
    this.ax += (ax - this.ax) * (1 - Math.exp(-h * 14)); this.ay += (ay - this.ay) * (1 - Math.exp(-h * 14));
    const k = cl((V - 2) / 4, 0, 1); // a passo d'uomo: cinematica pura
    this.u += (ax + this.r * this.v * k) * h; const rmax = mu * G * 1.16 / Math.max(V, 4), esc = c.hand || D > .05 || this.air || V < 6 ? 0 : (Math.abs(this.r) > rmax ? (this.r - sg(this.r) * rmax) * 9 : 0) - (sr > .11 ? cl((this.v - B * this.r) / Math.max(V, 3), -.4, .4) * 17 : 0);
    const vd = this.v + (ay - this.u * this.r) * h, rd = this.r + ((A * Yf * Math.cos(this.steer) - B * Yr) / IZ - this.r * 1.15 - esc) * h, rk = this.u * Math.tan(this.steer) / (A + B); this.v = vd * k + rk * B * (1 - k); if (this.air) this.r *= 1 - h * .5; else { this.r = rd * k + rk * (1 - k); this.r += (rd2 - this.r) * D * (1 - Math.exp(-h * 13)); }
    if (D > .5) this.slip = Math.max(this.slip * (1 - D), Math.min(1, Math.abs(beta) * 2.1 + (c.hand ? .25 : 0)) * D); if (this.air) this.slip = 0;
    if (V < .35 && !go && (this.brk > .05 || c.hand || Math.abs(this.at.grade) < .013)) { this.u *= Math.exp(-h * 18); this.v *= .8; this.r *= .8; }
    const cs = Math.cos(this.psi), sn = Math.sin(this.psi), vx = this.u * cs - this.v * sn, vz = -this.u * sn - this.v * cs; this.x += vx * h; this.z += vz * h; this.psi += this.r * h; const V2 = Math.hypot(vx, vz); this.trip += V2 * h; this.top = Math.max(this.top, V2 * 3.6);
    const s0 = this.at.s; this.at = locate(this.t, this.x, this.z, this.at.i); this.tx = this.at.tx; this.tz = this.at.tz;
    // gravità: l'auto cade sempre; se il terreno sale incontro la sostiene, se scappa via è in volo
    { const g = this.at.y + drop(this.at.d), ga = this.at.grade * (vx * this.at.tx + vz * this.at.tz); if (this.y === undefined) { this.y = g; this.vy = ga; } this.vy -= (G + (this.air ? .25 : 1) * 1.05 * V * V / M) * h; let y = this.y + this.vy * h; if (y <= g + 1e-4) { const imp = ga - this.vy; if (this.air && this.airT > .12 && imp > 1.2) { this.land = Math.min(1, imp / 7); this.hit = Math.max(this.hit, this.land * .7); this.load = 1 + this.land; } this.load += (cl(imp / h / G - 1.05 * V * V / M / G, 0, 3) - this.load) * (1 - Math.exp(-h * 26)); y = g; this.vy = ga; this.air = false; this.airT = 0; } else { this.airT += h; if (y > g + .035) this.air = true; this.load *= Math.exp(-h * 26); } this.y = y; }
    // guardrail: toglie la velocità che va contro la barriera
    const m = RAIL - 1.0; if (Math.abs(this.at.d) > m) { const s = sg(this.at.d), nx = -this.at.tz * s, nz = this.at.tx * s, over = Math.abs(this.at.d) - m; this.x -= nx * over; this.z -= nz * over; const vn = vx * nx + vz * nz; if (vn > 0) { if (vn > 2.5 && (!this.impact || vn > this.impact.v)) this.impact = { v: vn, nx, nz, sp: V2 }; let wx = vx - nx * vn * 1.25, wz = vz - nz * vn * 1.25; const f = Math.max(.35, 1 - vn * .042); wx *= f; wz *= f; this.u = wx * cs - wz * sn; this.v = -wx * sn - wz * cs; const al = Math.atan2(-this.at.tz * sg(this.u || 1) * sg(this.at.tx * cs - this.at.tz * sn) * sg(this.u || 1), this.at.tx * sg(this.at.tx * cs - this.at.tz * sn)); let e = al - this.psi; e = Math.atan2(Math.sin(e), Math.cos(e)); this.r = cl(e * 3, -1.2, 1.2); this.hit = Math.max(this.hit, Math.min(1, vn / 9)); } }
    // giri
    if (this.timing) this.lap += h; else if (this.at.s > 40 || V2 > .5) this.timing = this.timing || (s0 < 60 && V2 > .5); if (Math.abs(this.at.s - this.t.L / 2) < 60) this.half = true;
    if (this.half && s0 > this.t.L - 50 && this.at.s < 50) { this.last = this.lap; if (!this.best || this.lap < this.best) this.best = this.lap; this.lap = 0; this.half = false; }
  }
  height(x, z) { const p = locate(this.t, x, z, this.at.i); return p.y + drop(p.d); }
  pose(k) { // appoggia l'auto sulla strada
    const c = Math.cos(this.psi), s = Math.sin(this.psi), f = this.height(this.x + c * 1.36, this.z - s * 1.36), b = this.height(this.x - c * 1.36, this.z + s * 1.36), l = this.height(this.x - s * .85, this.z - c * .85), r = this.height(this.x + s * .85, this.z + c * .85);
    let p = Math.atan2(f - b, 2.72), q = -Math.atan2(r - l, 1.7); if (this.y === undefined) this.y = (f + b) / 2;
    if (this.air) { p = Math.atan2(this.vy, Math.max(12, Math.abs(this.u))) - .03; q = this.roll * .9; k *= .22; } if (k >= 1 || this.pitch === undefined) { this.pitch = p; this.roll = q; } else { this.pitch += (p - this.pitch) * k; this.roll += (q - this.roll) * k; }
  }
}
