// Lastre scolpite: una sagoma 2D (distanza negativa = dentro) diventa un pezzo con faccia curva, bordi raccordati e fianchi
import * as THREE from 'three';
import { clip, refine } from './surface.js';
// verts: griglia [x,y]; f(x,y) distanza; z(x,y,d) quota della faccia, d = profondità dal bordo
export function plate(pts, nu, nv, f, z, depth, flare = .0015, fine = 2) {
  const V = pts.map(p => ({ u: p[0], v: p[1], p: [p[0], p[1], 0], n: [0, 0, 1] })), T = [], id = (i, j) => V[i * (nv + 1) + j];
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) T.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]);
  const F = V.map(q => q.f = f(q.p[0], q.p[1])), hot = T.filter(t => Math.min(...t.map(q => Math.abs(q.f + .0035))) < .0062), cold = T.filter(t => !(Math.min(...t.map(q => Math.abs(q.f + .0035))) < .0062)); // più fitta solo vicino ai bordi
  const K = clip([...cold, ...refine(hot, fine)], q => f(q.p[0], q.p[1])), P = [], N = [], U = [], I = [], P2 = [], N2 = [], I2 = [], map = new Map(), Z = (x, y) => z(x, y, Math.max(0, -f(x, y))), e = .0004;
  const idx = q => { let k = map.get(q); if (k === undefined) { const [x, y] = q.p, a = Z(x, y); let gx = (Z(x + e, y) - Z(x - e, y)) / (2 * e), gy = (Z(x, y + e) - Z(x, y - e)) / (2 * e); const m = Math.hypot(gx, gy); if (m > 2.2) { gx *= 2.2 / m; gy *= 2.2 / m; } const l = Math.hypot(gx, gy, 1); map.set(q, k = P.length / 3); P.push(x, y, a); N.push(-gx / l, -gy / l, 1 / l); U.push(x, y); } return k; };
  const E = new Map(); for (const t of K) { const [a, b, c] = t.map(idx), o = (P[b * 3] - P[a * 3]) * (P[c * 3 + 1] - P[a * 3 + 1]) - (P[b * 3 + 1] - P[a * 3 + 1]) * (P[c * 3] - P[a * 3]); const w = o > 0 ? [a, b, c] : [a, c, b]; if (Math.abs(o) < 1e-14) continue; I.push(...w); for (let i = 0; i < 3; i++) { const A = w[i], B = w[(i + 1) % 3], k = A < B ? A * 1e6 + B : B * 1e6 + A; E.has(k) ? E.set(k, 0) : E.set(k, [A, B]); } }
  const S = new Map(), L = []; for (const q of E.values()) if (q) { const [A, B] = q, x = (P[A * 3] + P[B * 3]) / 2, y = (P[A * 3 + 1] + P[B * 3 + 1]) / 2; if (f(x, y) < -.0012) continue; const nx = P[B * 3 + 1] - P[A * 3 + 1], ny = P[A * 3] - P[B * 3]; L.push(q); for (const k of q) { const o = S.get(k) || [0, 0]; S.set(k, [o[0] + nx, o[1] + ny]); } }
  const m2 = new Map(), side = k => { let r = m2.get(k); if (r === undefined) { const [a, b] = S.get(k), l = Math.hypot(a, b) || 1; r = P2.length / 3; m2.set(k, r); P2.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], P[k * 3] + a / l * flare, P[k * 3 + 1] + b / l * flare, P[k * 3 + 2] - depth); N2.push(a / l, b / l, .05, a / l, b / l, .05); } return r; };
  for (const [A, B] of L) { const a = side(A), b = side(B); I2.push(a, a + 1, b, b, a + 1, b + 1); }
  const mk = (p, n, i, u) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u || new Array(p.length / 3 * 2).fill(0), 2)); g.setIndex(i); return g; };
  return { face: mk(P, N, I, U), side: mk(P2, N2, I2) };
}
export const box = (x0, x1, y0, y1, nu, nv) => { const o = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) o.push([x0 + (x1 - x0) * i / nu, y0 + (y1 - y0) * j / nv]); return o; };
export const round = (d, r, h) => d >= r ? 0 : -h * (1 - Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2)));
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
// segmento rastremato
export const bar = (ax, ay, bx, by, ra, rb) => { const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey; return (x, y) => { const t = Math.min(1, Math.max(0, ((x - ax) * ex + (y - ay) * ey) / l)); return Math.hypot(x - ax - ex * t, y - ay - ey * t) - (ra + (rb - ra) * t); }; };
// ripete un settore n volte attorno all'asse
export function around(g, n) { const p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv, i = g.index.array, P = [], N = [], U = [], I = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = P.length / 3; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), nx = q.getX(j), ny = q.getY(j); P.push(x * c - y * s, x * s + y * c, p.getZ(j)); N.push(nx * c - ny * s, nx * s + ny * c, q.getZ(j)); U.push(u.getX(j), u.getY(j)); } for (const v of i) I.push(v + o); } const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); r.setIndex(I); return r; }
