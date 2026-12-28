// Superfici B-spline + ritaglio dei pannelli tramite funzioni di distanza 2D
import * as THREE from 'three';

const b = t => { const s = 1 - t, t2 = t * t, t3 = t2 * t; return [s * s * s / 6, (3 * t3 - 6 * t2 + 4) / 6, (-3 * t3 + 3 * t2 + 3 * t + 1) / 6, t3 / 6]; };

// net[riga][colonna] = [x,y,z]; l'ultima colonna sta sulla mezzeria (z=0) e viene specchiata
export class Surface {
  constructor(net) {
    const ph = (a, c) => a.map((q, i) => 2 * q - c[i]);
    const rows = net.map(r => { const n = r.length, m = r[n - 2]; return [ph(r[0], r[1]), ...r, [m[0], m[1], -m[2]]]; });
    const mix = (a, c) => a.map((p, i) => ph(p, c[i]));
    this.P = [mix(rows[0], rows[1]), ...rows, mix(rows[rows.length - 1], rows[rows.length - 2])];
    this.nu = net.length - 1; this.nv = net[0].length - 1;
  }
  at(u, v) {
    const U = Math.min(Math.max(u, 0), 1) * this.nu, V = Math.min(Math.max(v, 0), 1) * this.nv;
    const i = Math.min(Math.floor(U), this.nu - 1), j = Math.min(Math.floor(V), this.nv - 1);
    const a = b(U - i), c = b(V - j), o = [0, 0, 0];
    for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) { const w = a[k] * c[l], p = this.P[i + k][j + l]; o[0] += w * p[0]; o[1] += w * p[1]; o[2] += w * p[2]; }
    return o;
  }
  normal(u, v) {
    const e = 2e-3, A = this.at(Math.min(u + e, 1), v), B = this.at(Math.max(u - e, 0), v), C = this.at(u, Math.min(v + e, 1)), D = this.at(u, Math.max(v - e, 0));
    const p = [A[0] - B[0], A[1] - B[1], A[2] - B[2]], q = [C[0] - D[0], C[1] - D[1], C[2] - D[2]];
    let n = [q[1] * p[2] - q[2] * p[1], q[2] * p[0] - q[0] * p[2], q[0] * p[1] - q[1] * p[0]];
    if (v > .9995) n[2] = 0;
    const l = Math.hypot(...n) || 1; return n.map(k => k / l);
  }
  grid(nu, nv) {
    const V = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; V.push({ u, v, p: this.at(u, v), n: this.normal(u, v) }); }
    const T = [], id = (i, j) => V[i * (nv + 1) + j];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { T.push([id(i, j), id(i + 1, j + 1), id(i + 1, j)], [id(i, j), id(i, j + 1), id(i + 1, j + 1)]); }
    return T;
  }
}

// --- distanze 2D (negative = dentro)
export const poly = (pts, r = 0) => (x, y) => {
  let d = Infinity, s = 1;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = x - pts[i][0], wy = y - pts[i][1];
    const t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
    const c1 = y >= pts[i][1], c2 = y < pts[j][1], c3 = ex * wy > ey * wx;
    if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
  }
  return s * Math.sqrt(d) - r;
};
export const circle = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
export const line = pts => (x, y) => { // distanza da una spezzata aperta
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], ex = c[0] - a[0], ey = c[1] - a[1], wx = x - a[0], wy = y - a[1], t = Math.min(1, Math.max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey))); d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t)); }
  return d;
};

// ritaglia i triangoli tenendo f<=0; i vertici sul taglio ricordano di esserlo (serve per i bordi)
export function clip(T, f, surf) {
  const out = [], cache = new Map(), cuts = new Map();
  const F = q => { let k = cache.get(q); if (k === undefined) cache.set(q, k = f(q)); return k; };
  let uid = 0; const ids = new Map(), id = q => { let k = ids.get(q); if (k === undefined) ids.set(q, k = uid++); return k; };
  const cut = (a, c) => {
    const ia = id(a), ic = id(c), key = ia < ic ? ia * 1e7 + ic : ic * 1e7 + ia; let m = cuts.get(key); if (m) return m;
    let A = a, C = c, fa = F(a), t = 0, u, v, pt;
    let lo = 0, hi = 1; t = fa / (fa - F(c));
    const mk = t => { u = a.u + (c.u - a.u) * t; v = a.v + (c.v - a.v) * t; pt = { u, v, p: a.p.map((k, i) => k + (c.p[i] - k) * t), n: a.n }; return pt; };
    for (let k = 0; k < 4; k++) { const ft = f(mk(t)); if ((ft <= 0) === (fa <= 0)) lo = t; else hi = t; t = (lo + hi) / 2; }
    m = mk(t); let n = a.n.map((k, i) => k + (c.n[i] - k) * t); const l = Math.hypot(...n) || 1; m.n = n.map(k => k / l); m.e = true;
    cuts.set(key, m); cache.set(m, 0); return m;
  };
  for (const t of T) {
    const s = t.map(q => F(q) <= 0), k = s[0] + s[1] + s[2];
    if (k === 3) { out.push(t); continue; } if (!k) continue;
    const pg = [];
    for (let i = 0; i < 3; i++) { const a = t[i], c = t[(i + 1) % 3]; if (s[i]) pg.push(a); if (s[i] !== s[(i + 1) % 3]) pg.push(cut(a, c)); }
    for (let i = 1; i < pg.length - 1; i++) out.push([pg[0], pg[i], pg[i + 1]]);
  }
  return out;
}

// suddivide i triangoli: serve prima di ritagliare strisce più sottili della griglia
export function refine(T, times = 1) {
  for (; times--;) {
    const M = new Map(), ids = new Map(), id = q => { let k = ids.get(q); if (k === undefined) ids.set(q, k = ids.size); return k; };
    const mid = (a, c) => { const x = id(a), y = id(c), k = x < y ? x * 1e7 + y : y * 1e7 + x; let m = M.get(k); if (!m) { const n = a.n.map((q, i) => q + c.n[i]), l = Math.hypot(...n) || 1; M.set(k, m = { u: (a.u + c.u) / 2, v: (a.v + c.v) / 2, p: a.p.map((q, i) => (q + c.p[i]) / 2), n: n.map(q => q / l) }); } return m; };
    T = T.flatMap(([a, c, d]) => { const x = mid(a, c), y = mid(c, d), z = mid(d, a); return [[a, x, z], [x, c, y], [z, y, d], [x, y, z]]; });
  }
  return T;
}
export const band = (T, f, w, n = 2) => clip(refine(clip(T, q => f(q) - w - .03), n), q => f(q) - w);

// triangoli -> geometria; off = scostamento lungo la normale, rim = profondità del risvolto sul bordo
export function toGeo(T, { mirror = true, off = 0, rim = 0, flip = false, side = 1 } = {}) {
  const P = [], N = [], UV = [], I = [], map = new Map();
  const add = (p, n, u, v) => { P.push(...p); N.push(...n); UV.push(u, v); return P.length / 3 - 1; };
  const idx = q => { let k = map.get(q); if (k === undefined) { const s = flip ? -1 : 1; map.set(q, k = add(q.p.map((c, i) => c + q.n[i] * off), q.n.map(c => c * s), q.p[0], q.p[1] + q.p[2])); } return k; };
  for (const t of T) { const [a, c, d] = t.map(idx); flip ? I.push(a, d, c) : I.push(a, c, d); }
  if (rim) {
    const E = new Map();
    for (const t of T) for (let i = 0; i < 3; i++) { const a = t[i], c = t[(i + 1) % 3], A = map.get(a), C = map.get(c); const k = A < C ? A + '_' + C : C + '_' + A; E.has(k) ? E.set(k, 0) : E.set(k, [a, c]); }
    // normali del risvolto: smussate lungo le curve, vive sugli spigoli
    const L = [], sum = new Map(), unit = m => { const l = Math.hypot(...m) || 1; return m.map(k => k / l); };
    for (const e of E.values()) {
      if (!e || (e[0].v > .9999 && e[1].v > .9999)) continue;
      const [a, c] = e, d = c.p.map((k, i) => k - a.p[i]), n = a.n, r = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]];
      if (Math.hypot(...r) < 1e-9) continue; L.push([a, c, unit(r)]); for (const q of e) { const o = sum.get(q) || [0, 0, 0]; sum.set(q, o.map((k, i) => k + r[i])); }
    }
    const w = q => q.p.map((k, i) => k + q.n[i] * off), z = q => q.p.map((k, i) => k + q.n[i] * (off - rim));
    for (const [a, c, m] of L) {
      const nn = q => { const o = unit(sum.get(q)); return o[0] * m[0] + o[1] * m[1] + o[2] * m[2] > .7 ? o : m; }, na = nn(a), nc = nn(c);
      const i0 = add(w(a), na, 0, 0), i1 = add(w(c), nc, 0, 0), i2 = add(z(c), nc, 0, 0), i3 = add(z(a), na, 0, 0); I.push(i0, i3, i2, i0, i2, i1);
    }
  }
  if (side < 0 || mirror) {
    const n = P.length / 3, m = I.length;
    if (side < 0) { for (let i = 2; i < P.length; i += 3) { P[i] *= -1; N[i] *= -1; } for (let i = 0; i < m; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; }
    else { for (let i = 0; i < n; i++) { P.push(P[i * 3], P[i * 3 + 1], -P[i * 3 + 2]); N.push(N[i * 3], N[i * 3 + 1], -N[i * 3 + 2]); UV.push(UV[i * 2], UV[i * 2 + 1]); } for (let i = 0; i < m; i += 3) I.push(I[i] + n, I[i + 2] + n, I[i + 1] + n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
  return g;
}

// profilo [asse, raggio] ruotato attorno all'asse z
export function lathe(pr, seg = 64) { const g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(p[1], p[0])), seg); g.rotateX(Math.PI / 2); return g; }

// sezione ovale che scorre lungo punti: pts=[x,y,z,larghezza,altezza,rotazione]
export function sweep(pts, seg = 40, ring = 20, pw = 2.6) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), P = [], I = [], UV = [], len = c.getLength();
  const L = (t, k) => { const f = t * (pts.length - 1), i = Math.min(Math.floor(f), pts.length - 2), s = f - i, h = s * s * (3 - 2 * s); return (pts[i][k] || 0) * (1 - h) + (pts[i + 1][k] || 0) * h; };
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, p = c.getPoint(t), d = c.getTangent(t), side = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side).normalize(), w = L(t, 3) / 2, h = L(t, 4) / 2, r = L(t, 5);
    side.applyAxisAngle(d, r); up.applyAxisAngle(d, r);
    for (let j = 0; j < ring; j++) { const a = j / ring * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), q = p.clone().addScaledVector(side, Math.sign(ca) * Math.abs(ca) ** (2 / pw) * w).addScaledVector(up, Math.sign(sa) * Math.abs(sa) ** (2 / pw) * h); P.push(q.x, q.y, q.z); UV.push(Math.sign(ca) * Math.abs(ca) ** (2 / pw) * w, t * len); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * ring + j, d = i * ring + (j + 1) % ring; I.push(a, d, a + ring, d, d + ring, a + ring); }
  for (const s of [0, seg]) { const o = P.length / 3, p = c.getPoint(s / seg); P.push(p.x, p.y, p.z); UV.push(0, 0); for (let j = 0; j < ring; j++) { const a = s * ring + j, d = s * ring + (j + 1) % ring; s ? I.push(o, a, d) : I.push(o, d, a); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
