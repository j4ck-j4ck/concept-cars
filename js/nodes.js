// Nodi procedurali, sul modello dei Geometry Nodes: si parte da punti, si filtrano, si perturbano, si istanzia una geometria
import * as THREE from 'three';
export class Nodes {
  constructor(pts, rnd) { this.p = pts; this.R = rnd; }
  // Distribute Points: lungo la strada, su un lato o entrambi
  static alongRoad(ctx, { step = 1, each = 1, from, to, power = 1, sides = [-1, 1], when = () => true }) { const o = []; for (let i = 0; i < ctx.N; i += step) for (const s of sides) { if (!when(i, s)) continue; for (let k = 0; k < each; k++) { const f = i + (each > 1 ? ctx.R() * step : 0), d = from + (to - from) * ctx.R() ** power; o.push({ i: Math.floor(f), t: f - Math.floor(f), s, d }); } } return new Nodes(o, ctx.R).set(e => { const a = ctx.at(e.i, e.s * e.d), b = ctx.at(e.i + 1, e.s * e.d); e.p = a.map((v, q) => v + (b[q] - v) * e.t); const P = ctx.P[e.i % ctx.N]; e.r = Math.atan2(-P.tz, P.tx); }); }
  set(f) { this.p.forEach(f); return this; }
  filter(f) { this.p = this.p.filter(f); return this; }
  snap(f) { return this.set(e => e.p[1] = f(e)); }
  randomRotate() { return this.set(e => e.r = this.R() * 6.283); }
  randomScale(a, b, pw = 1) { return this.set(e => e.s = a + (b - a) * this.R() ** pw); }
  color(f) { return this.set(e => e.c = f(e, this.R)); }
  // Instance on Points, diviso in celle: si disegnano solo quelle vicine
  instance(ctx, geo, mat, { cell = 60, near = 95, shadow = false } = {}) { const Z = new Map(); for (const e of this.p) { const k = Math.floor(e.p[0] / cell) + '_' + Math.floor(e.p[2] / cell); (Z.get(k) || Z.set(k, []).get(k)).push(e); } for (const l of Z.values()) { const o = ctx.inst(geo, l, mat); o.frustumCulled = true; o.computeBoundingSphere(); o.visible = false; if (shadow) o.layers.enable(3); const c = o.boundingSphere; ctx.cells.push({ o, x: c.center.x, z: c.center.z, r: c.radius, near }); } return this; }
}
