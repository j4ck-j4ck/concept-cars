// Superficie organica da distanze con segno: "surface nets", poi vertici e normali rifiniti sul gradiente
import * as THREE from 'three';
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// capsula conica fra a (raggio ra) e b (raggio rb)
export const cone = (a, b, ra, rb) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz; return (x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / l2)); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t); }; };
export const ell = (c, r) => (x, y, z) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k = Math.sqrt(a * a + b * b + d * d); return (k - 1) * Math.min(r[0], r[1], r[2]); };
export function mesh(f, lo, hi, h, color) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), [X, Y, Z] = n, F = new Float32Array(X * Y * Z), id = (i, j, k) => i + X * (j + Y * k); for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) F[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const V = new Int32Array(X * Y * Z).fill(-1), P = [], N = [], C = [], I = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const grad = (x, y, z) => { const e = .0006, g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map(q => q / l); };
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map(c => F[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]); let m = 0; for (let c = 0; c < 8; c++) if (v[c] < 0) m |= 1 << c; if (!m || m === 255) continue; let s = [0, 0, 0], q = 0;
    for (const [a, b] of E) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); for (let d = 0; d < 3; d++) { const A = a >> d & 1, B = b >> d & 1; s[d] += A + (B - A) * t; } q++; }
    let p = [lo[0] + (i + s[0] / q) * h, lo[1] + (j + s[1] / q) * h, lo[2] + (k + s[2] / q) * h], g = grad(...p); const d = f(...p); p = p.map((c, u) => c - g[u] * d * .9); g = grad(...p); V[id(i, j, k)] = P.length / 3; P.push(...p); N.push(...g); if (color) C.push(...color(p, g)); }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const o = F[id(i, j, k)] < 0; if (o !== F[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], o); if (o !== F[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], o); if (o !== F[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const uv = []; for (let i = 0; i < P.length; i += 3) uv.push(P[i] + P[i + 2], P[i + 1]); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); return g;
}
