// Il pilota sbalzato fuori: un manichino di tredici punti legati fra loro, con peso, rimbalzi e attrito sull'asfalto
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), H = 1 / 120;
const HR = 0, HL = 1, SR = 2, SL = 3, HD = 4, ER = 5, EL = 6, WR = 7, WL = 8, KR = 9, KL = 10, FR = 11, FL = 12;
const RAD = [.12, .12, .10, .10, .15, .05, .05, .055, .055, .07, .07, .06, .06], a1 = V(), a2 = V(), a3 = V();
const frame = (m, o, up, right) => { a1.copy(up).normalize(); a2.copy(right).addScaledVector(a1, -right.dot(a1)).normalize(); a3.crossVectors(a1, a2); return m.makeBasis(a3, a1, a2).setPosition(o); };
export class Ragdoll {
  constructor(parent) { this.g = new THREE.Group(); parent.add(this.g); this.on = false; this.c = V(); this.v = V(); }
  // d: parti del pilota così come sono sedute in questo istante; W: auto → mondo; vel: velocità di lancio
  launch(d, W, vel, spin) {
    this.clear(); this.on = true; this.t = 0; this.acc = 0; this.still = 0; this.hi = undefined; const J = d.joints().map(p => p.applyMatrix4(W)); this.p = J; this.r = RAD.slice();
    const L = (i, j, k = 1) => ({ i, j, l: J[i].distanceTo(J[j]) * k }), lim = (i, j, l) => ({ i, j, l, min: true });
    this.links = [L(HR, HL), L(SR, SL), L(HR, SR), L(HL, SL), L(HR, SL), L(HL, SR), L(HD, SR), L(HD, SL), { i: ER, j: SR, l: .312 }, { i: EL, j: SL, l: .312 }, { i: WR, j: ER, l: .29 }, { i: WL, j: EL, l: .29 }, L(KR, HR), L(KL, HL), L(FR, KR), L(FL, KL), lim(HD, HR, .52), lim(HD, HL, .52), lim(FR, SR, .55), lim(FL, SL, .55), lim(FR, HR, .34), lim(FL, HL, .34), lim(KR, KL, .16), lim(FR, FL, .16), lim(KR, SL, .34), lim(KL, SR, .34), lim(WR, HD, .22), lim(WL, HD, .22)];
    const m = V(); J.forEach(p => m.addScaledVector(p, 1 / 13)); this.c.copy(m); this.q = J.map(p => p.clone().addScaledVector(vel, -H).addScaledVector(a1.crossVectors(spin, a2.copy(p).sub(m)), -H));
    // pezzi rigidi: ricordano la posa rispetto al proprio riferimento
    this.rig = d.rigid().map(([o, k]) => { const g = new THREE.Group(), c = o.clone(); c.traverse(q => { q.layers.set(0); q.visible = true; q.castShadow = true; }); c.matrixAutoUpdate = false; c.matrix.copy(this.base(k, new THREE.Matrix4()).invert().multiply(W).multiply(o.matrixWorld)); g.add(c); g.matrixAutoUpdate = false; this.g.add(g); return { g, k }; });
    this.bones = d.bones().map(([o, i, j]) => { const c = new THREE.Mesh(o.geometry, o.material); c.castShadow = true; this.g.add(c); return { c, i, j }; }); this.pose();
  }
  mid(i, j, o) { return o.copy(this.p[i]).add(this.p[j]).multiplyScalar(.5); }
  base(k, m) { // riferimenti: busto, testa, mani, piedi
    const p = this.p, h = this.mid(HR, HL, V()), s = this.mid(SR, SL, V()), up = s.clone().sub(h), rt = p[SR].clone().sub(p[SL]); if (k === 'busto') return frame(m, h, up, rt); if (k === 'testa') return frame(m, p[HD], p[HD].clone().sub(s), rt); const [a, b] = { manoR: [WR, ER], manoL: [WL, EL], piedeR: [FR, KR], piedeL: [FL, KL] }[k], u = p[b].clone().sub(p[a]); if (Math.abs(u.dot(rt)) > .95 * u.length() * rt.length()) rt.copy(up); return frame(m, p[a], u, rt);
  }
  pose() { for (const r of this.rig) this.base(r.k, r.g.matrix); for (const { c, i, j } of this.bones) { const a = this.p[i], b = this.p[j]; c.position.copy(a); if (i === j) continue; a1.copy(b).sub(a); const l = a1.length() || 1; c.scale.set(1, l, 1); c.quaternion.setFromUnitVectors(UP, a1.divideScalar(l)); } }
  // ground(x, z) → quota; wall(x, z) → null oppure { x, z, nx, nz } riportato dentro la strada
  update(dt, ground, wall) {
    if (!this.on || this.still > 1) return 0; this.t += dt; this.acc = Math.min(.1, this.acc + dt); let hit = 0; const old = a3.copy(this.c), ox = old.x, oy = old.y, oz = old.z;
    while (this.acc >= H) { this.acc -= H; const p = this.p, q = this.q; for (let i = 0; i < 13; i++) { const a = p[i], b = q[i], vx = (a.x - b.x) * .9994, vy = (a.y - b.y) * .9994 - 9.81 * H * H, vz = (a.z - b.z) * .9994; b.copy(a); a.x += vx; a.y += vy; a.z += vz; }
      for (let n = 0; n < 9; n++) for (const L of this.links) { const a = p[L.i], b = p[L.j]; let x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; const d = Math.hypot(x, y, z) || 1e-5; if (L.min && d >= L.l) continue; const k = (d - L.l) / d * .5; x *= k; y *= k; z *= k; a.x += x; a.y += y; a.z += z; b.x -= x; b.y -= y; b.z -= z; }
      for (let i = 0; i < 13; i++) { const a = p[i], b = q[i], g = ground(a.x, a.z) + this.r[i]; if (a.y < g) { const vy = a.y - b.y; if (vy < -.02) hit = Math.max(hit, -vy / H); const f = vy < -.02 ? .80 : .93; a.y = g; b.y = g + Math.max(-.05, vy * .34); b.x = a.x - (a.x - b.x) * f; b.z = a.z - (a.z - b.z) * f; }
        const w = wall(a.x, a.z); if (w) { const vn = (a.x - b.x) * w.nx + (a.z - b.z) * w.nz; a.x = w.x; a.z = w.z; if (vn > 0) { b.x = a.x - ((a.x - b.x) - w.nx * vn * 1.0); b.z = a.z - ((a.z - b.z) - w.nz * vn * 1.0); b.x += w.nx * vn * .35; b.z += w.nz * vn * .35; } } } }
    this.mid(SR, HL, this.c); this.v.set(this.c.x - ox, this.c.y - oy, this.c.z - oz).divideScalar(Math.max(dt, 1e-4)); let e = 0; for (let i = 0; i < 13; i++) e = Math.max(e, this.p[i].distanceTo(this.q[i]) / H); this.still = e < .35 && this.t > 2 ? this.still + dt : 0; this.pose(); return hit;
  }
  clear() { this.on = false; this.g.clear(); this.rig = []; this.bones = []; }
}
