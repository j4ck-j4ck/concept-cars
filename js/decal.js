// Nome e numero di gara: adesivi che seguono la curvatura della carrozzeria (porte, più tetto o cofano)
import * as THREE from 'three';
import { canvas, tex } from './materials.js';
const BX = { x: -.50, w: 1.14, y: .385, h: .345 };
// parts: [{ geo, m: pezzo → auto }]; restituisce per ogni pezzo la geometria adesiva dei fianchi e quella superiore
export function cut(geo, m, open) {
  const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index, n = I ? I.count : P.count, nm = new THREE.Matrix3().getNormalMatrix(m), v = [0, 1, 2].map(() => new THREE.Vector3()), w = [0, 1, 2].map(() => new THREE.Vector3()), out = { side: [[], [], []], top: [[], [], []] }, tc = open ? 1.33 : -.27, H = .25;
  for (let i = 0; i < n; i += 3) { const id = [0, 1, 2].map(j => I ? I.getX(i + j) : i + j); id.forEach((q, j) => { v[j].fromBufferAttribute(P, q).applyMatrix4(m); w[j].fromBufferAttribute(N, q).applyMatrix3(nm).normalize(); }); const mx = f => Math.max(f(v[0]), f(v[1]), f(v[2])), mn = f => Math.min(f(v[0]), f(v[1]), f(v[2])), nz = (w[0].z + w[1].z + w[2].z) / 3, ny = (w[0].y + w[1].y + w[2].y) / 3; let o = null, uv;
    if (Math.abs(nz) > .5 && Math.abs(v[0].z) > .55 && nz * v[0].z > 0 && mx(q => q.x) > BX.x && mn(q => q.x) < BX.x + BX.w && mx(q => q.y) > BX.y && mn(q => q.y) < BX.y + BX.h) { o = out.side; uv = q => { const u = (q.x - BX.x) / BX.w; return [nz > 0 ? u : 1 - u, (q.y - BX.y) / BX.h]; }; }
    else if (ny > .6 && mn(q => q.y) > (open ? .55 : .98) && mx(q => q.x) > tc - H && mn(q => q.x) < tc + H && mx(q => q.z) > -H && mn(q => q.z) < H) { o = out.top; uv = q => [(q.z + H) / (2 * H), (q.x - tc + H) / (2 * H)]; }
    if (o) id.forEach((q, j) => { const nx = N.getX(q), nyy = N.getY(q), nzz = N.getZ(q); o[0].push(P.getX(q) + nx * .0025, P.getY(q) + nyy * .0025, P.getZ(q) + nzz * .0025); o[1].push(nx, nyy, nzz); o[2].push(...uv(v[j])); }); }
  const g = q => { if (!q[0].length) return null; const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(q[0], 3)); e.setAttribute('normal', new THREE.Float32BufferAttribute(q[1], 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(q[2], 2)); return e; }; return { side: g(out.side), top: g(out.top) };
}
export const decalMat = () => new THREE.MeshStandardMaterial({ transparent: true, roughness: .38, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
// disegna i due adesivi; num < 0 = senza numero; k = scala dell'immagine
export function paintDecal(ms, mt, tag, num, col, k = 1) {
  const c0 = new THREE.Color(col), dark = c0.r * .3 + c0.g * .59 + c0.b * .11 > .32, ink = dark ? '#0b0c0d' : '#ffffff', F = '"Red Hat Display",system-ui,sans-serif', W = 1024 * k, H = 310 * k;
  const disc = (c, x, y, r) => { c.fillStyle = '#0b0c0d'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .93, 0, 7); c.fill(); c.fillStyle = '#0b0c0d'; c.font = `900 ${r * (num > 9 ? 1.12 : 1.36)}px ${F}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(num), x, y + r * .08); };
  for (const m of [ms, mt]) m.map?.dispose(); ms.map = tex(canvas(W, H, c => { const n = num >= 0, r = H * .43; if (n) disc(c, W - r - 14 * k, H / 2, r); if (tag) { const w = W - 40 * k - (n ? r * 2 + 24 * k : 0); let s = 150 * k; c.font = `italic 900 ${s}px ${F}`; s *= Math.min(1, w / c.measureText(tag).width); c.font = `italic 900 ${s}px ${F}`; c.fillStyle = ink; c.textAlign = n ? 'right' : 'center'; c.textBaseline = 'middle'; c.fillText(tag, n ? W - r * 2 - 40 * k : W / 2, H / 2 + s * .05); } }));
  mt.map = tex(canvas(256, 256, c => { if (num >= 0) disc(c, 128, 128, 112); })); for (const m of [ms, mt]) { m.map.wrapS = m.map.wrapT = THREE.ClampToEdgeWrapping; m.map.anisotropy = 8; m.needsUpdate = true; }
}
