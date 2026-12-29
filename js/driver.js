// Pilota visto dai suoi occhi: guanti sul volante, braccia che seguono, gambe e piedi sui pedali
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { lathe, sweep } from './surface.js';
import { mesh as sdf, cone, smin, ell } from './sdf.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export function buildDriver(M, root, cabin) {
  const g = new THREE.Group(); root.add(g); const mk = (geo, mt, par) => { const o = new THREE.Mesh(geo, mt); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  // osso: tronco di cono lungo Y unitario, riscalato a ogni fotogramma fra due punti
  const bone = (prof, mt, par = g, fold = 1, side = 0) => { const cv = new THREE.CatmullRomCurve3(prof.map(p => V(p[1], p[0], 0))), q = new THREE.LatheGeometry(cv.getPoints(72).map(p => new THREE.Vector2(p.x, p.y)), 48), a = q.attributes.position, C = [], base = new THREE.Color('#1d2126'), band = new THREE.Color('#d6b06a'); for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), t = Math.atan2(z, x), e = Math.min(1, y * 7) * Math.min(1, (1 - y) * 7), en = .35 + .9 * Math.exp(-(((y - .06) / .16) ** 2)) + .9 * Math.exp(-(((y - .95) / .16) ** 2)), w = 1 + fold * e * en * (.034 * Math.sin(y * 44 + 2.2 * Math.sin(t + y * 5)) + .022 * Math.sin(y * 71 - 1.6 * Math.cos(2 * t))); a.setXYZ(i, x * w, y, z * w); let d = t - side; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); const c = d < .17 ? band : base; C.push(c.r, c.g, c.b); } q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.computeVertexNormals(); return mk(q, mt, par); };
  const put = (o, a, b) => { const d = b.clone().sub(a), l = d.length(); o.position.copy(a); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(UP, d.divideScalar(l)); };
  const ball = (r, mt, par = g) => { const q = new THREE.SphereGeometry(r, 28, 20), n = q.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color('#1d2126'); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return mk(q, mt, par); };

  // --- mani: un solo volume continuo per mano (falangi, metacarpi, eminenze fuse insieme). Asse del volante = Y, x = fuori, z = verso il pilota
  const R = .0168, pol = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r], W = [.061, -.002, .102];
  const FG = [[.0345, .0094, 1.02, .012], [.0118, .0099, 1.10, .004], [-.0105, .0094, 1.05, -.004], [-.0315, .0080, .90, -.012]].map(([y, r, k, wy]) => { const w = R + r; return { r, wy, p: [pol(.60, w + .0215, y * .96), pol(-.42 * k, w + .0065, y), pol(-1.48 * k, w + .0006, y - .0006), pol(-2.32 * k, w - .0002, y - .0016)] }; });
  const TH = [[.047, .017, .083], [.0268, .0325, .0545], [.0090, .0480, .0325], [-.0045, .0672, .0268]];
  const fing = FG.map(({ r, p }) => { const c = [cone(p[0], p[1], r * 1.20, r * 1.06), cone(p[1], p[2], r * 1.07, r * .97), cone(p[2], p[3], r * .97, r * .86)]; return (x, y, z) => { let d = smin(smin(c[0](x, y, z), c[1](x, y, z), .005), c[2](x, y, z), .004); for (const q of [p[1], p[2]]) { const e = Math.hypot(x - q[0], y - q[1], z - q[2]); if (e < .02) d += .00075 * Math.exp(-(((e - r * 1.02) / .0016) ** 2)) * (Math.hypot(x, z) < R + r ? 1 : -.35); } return d; }; });
  const meta = FG.map(({ r, p, wy }) => cone(p[0], [W[0] - .003, W[1] + wy, W[2] - .008], r * 1.13, .0128)), thumb = [cone(TH[0], TH[1], .0150, .0128), cone(TH[1], TH[2], .0128, .0114), cone(TH[2], TH[3], .0112, .0094)], flesh = [ell([.0375, -.004, .060], [.0145, .037, .036]), ell([.0345, .0175, .0665], [.0165, .0205, .027]), ell([.0395, -.027, .068], [.0145, .0150, .031])], wrist = cone([.058, -.001, .090], [.0675, -.001, .135], .0215, .0225);
  const hand = (x, y, z) => { let palm = meta[0](x, y, z); for (let i = 1; i < 4; i++) palm = smin(palm, meta[i](x, y, z), .008); for (const f of flesh) palm = smin(palm, f(x, y, z), .012); const zz = z, yw = y * .92; palm = smin(palm, wrist(x * 1.10 - .0062, yw, zz), .020);
    let th = smin(smin(thumb[0](x, y, z), thumb[1](x, y, z), .006), thumb[2](x, y, z), .004); palm = smin(palm, th, .010); let f = 1; for (const q of fing) f = Math.min(f, q(x, y, z)); return Math.min(smin(palm, f, .0055), 1); };
  // colori del guanto: cuoio, palmo scuro, tre cuciture sul dorso
  const cA = new THREE.Color('#9c6231'), cB = new THREE.Color('#3a2616'), cS = new THREE.Color('#e6c98f'), cc = new THREE.Color();
  const tint = ([x, y, z], n) => { cc.copy(cA); const inner = Math.max(0, -n[0] * .9 - n[2] * .1); cc.lerp(cB, Math.min(1, Math.max(0, inner * 1.6 - .25))); if (n[0] > .1 && z > .032 && z < .084) for (let i = 0; i < 3; i++) { const a = FG[i], b = FG[i + 1], t = (z - a.p[0][2]) / (W[2] - .008 - a.p[0][2]), ya = a.p[0][1] + (W[1] + a.wy - a.p[0][1]) * t, yb = b.p[0][1] + (W[1] + b.wy - b.p[0][1]) * t, e = Math.abs(y - (ya + yb) / 2); cc.lerp(cB, .62 * Math.exp(-((e / .0013) ** 2))); } const ao = 1 - .45 * Math.max(0, 1 - Math.min(...FG.slice(0, 3).map((f, i) => Math.abs(y - (f.p[1][1] + FG[i + 1].p[1][1]) / 2))) / .0024) * (z < .02 ? 1 : 0); return [cc.r * ao, cc.g * ao, cc.b * ao]; };
  const handG = sdf(hand, [-.036, -.050, -.044], [.098, .086, .134], .0016, tint), skin = q => { const m = q.attributes.position.count, a = new Float32Array(m * 3).fill(1); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
  const hands = [1, -1].map(s => {
    const h = new THREE.Group(); mk(handG, M.glove, h);
    // cinturino con fibbia e polsino elastico
    const cf = mk(skin(lathe([[-.016, .0262], [-.012, .0272], [.010, .0282], [.015, .0275], [.016, .0255]], 40)), M.shoe, h), st = mk(lathe([[-.0075, .0280], [-.0065, .0292], [.0065, .0296], [.0075, .0284]], 40), M.strap, h); cf.position.set(.0655, -.001, .1235); st.position.set(.0650, -.001, .1215); for (const o of [cf, st]) { o.rotation.y = .21; o.scale.set(.81, .95, 1); } const bk = mk(new RoundedBoxGeometry(.004, .012, .011, 2, .0012), M.goldDS, h); bk.position.set(.0888, .004, .1265); bk.rotation.y = .21;
    const wr = new THREE.Object3D(); wr.position.set(.0675, -.001, .134); h.add(wr);
    // si aggancia al volante alle nove e un quarto
    const grip = new THREE.Group(); grip.add(h); grip.position.set(.176 * s, .006, 0); grip.rotation.z = s * .035; if (s < 0) h.scale.x = -1; cabin.steer.add(grip); return { h, grip, wr, s };
  });
    // --- braccia
  const arms = hands.map(({ s }) => ({ s, sh: V(-.335, .815, -.385 + .215 * s), up: bone([[0, .056], [.12, .058], [.5, .050], [.9, .043], [1, .041]], M.suit), fo: bone([[0, .041], [.18, .044], [.55, .037], [.88, .0325], [1, .0345]], M.suit), el: ball(.0425, M.suit), ba: mk(lathe([[-.009, .0405], [-.007, .0415], [.007, .0412], [.009, .0400]], 36), M.shoe, g) }));
  const shB = arms.map(a => { const b = ball(.066, M.suit); b.position.copy(a.sh); return b; });
  // --- gambe: anca, ginocchio, caviglia, piede
  const leg = s => ({ s, hip: V(-.17, .455, -.385 + .095 * s), kn: V(.275, .505, -.385 + .125 * s), th: bone([[0, .088], [.25, .086], [.7, .070], [1, .062]], M.suit), shn: bone([[0, .060], [.22, .061], [.6, .048], [1, .037]], M.suit), k: ball(.0635, M.suit), foot: new THREE.Group(), x: 0 }), legs = [leg(1), leg(-1)];
  for (const l of legs) { put(l.th, l.hip, l.kn); l.k.position.copy(l.kn); g.add(l.foot); // scarpa da guida, suola lungo x
    mk(sweep([[-.045, .012, 0, .052, .060], [0, .016, 0, .066, .070], [.09, .006, 0, .076, .056], [.165, -.004, 0, .084, .042], [.215, -.008, 0, .066, .030]], 30, 22, 2.6), M.shoe, l.foot); mk(sweep([[-.05, -.022, 0, .054, .012], [.05, -.024, 0, .070, .012], [.16, -.024, 0, .088, .012], [.222, -.021, 0, .062, .010]], 24, 14, 4), M.strap, l.foot); const c = mk(lathe([[0, .044], [.05, .043], [.058, .040]], 24), M.shoe, l.foot); c.rotation.x = -Math.PI / 2; c.position.set(-.012, .03, 0); const t = mk(new RoundedBoxGeometry(.05, .008, .052, 2, .003), M.goldDS, l.foot); t.position.set(.07, .037, 0); t.rotation.z = -.18; }
  // --- busto e casco, per la visuale esterna
  const out = new THREE.Group(); g.add(out); const col = (q, hex) => { const c = new THREE.Color(hex), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
  const bust = mk(col(sweep([[-.215, .43, 0, .30, .20], [-.235, .55, 0, .33, .21], [-.275, .69, 0, .39, .22], [-.315, .80, 0, .37, .17], [-.325, .865, 0, .15, .13], [-.315, .91, 0, .125, .125]], 44, 36, 2.5), '#1d2126'), M.suit, out); bust.position.z = -.385;
  for (const s of [1, -1]) { const b = mk(col(sweep([[-.10, .46, .045 * s, .05, .008], [-.125, .58, .062 * s, .05, .008], [-.165, .70, .078 * s, .05, .008], [-.225, .80, .085 * s, .05, .008], [-.32, .862, .085 * s, .05, .008]], 30, 12, 4), '#a8823f'), M.suit, out); b.position.z = -.385; }
  const hel = new THREE.Group(); hel.position.set(-.265, 1.015, -.385); hel.scale.setScalar(.93); out.add(hel); const shell = new THREE.SphereGeometry(.142, 56, 40), sp = shell.attributes.position; for (let i = 0; i < sp.count; i++) { let x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i); z *= .90; x *= 1.06; if (y < 0) { x += -y * .22 * (x > 0 ? 1 : -.1); y *= .98; } if (y < -.112) y = -.112; sp.setXYZ(i, x, y, z); } shell.computeVertexNormals(); mk(shell, M.paint, hel);
  const visor = new THREE.SphereGeometry(.1445, 40, 16, Math.PI - .98, 1.96, 1.06, .72); visor.scale(1.07, 1, .915); mk(visor, M.gloss, hel); const st1 = new THREE.SphereGeometry(.1435, 8, 40, 0, .16, 0, Math.PI * .5); for (const [r, dz] of [[-.08, .016], [-.08, -.016]]) { const t = new THREE.TorusGeometry(.1425, .0045, 8, 60, Math.PI * .86); t.scale(1.06, 1, 1); const o = mk(t, M.goldDS, hel); o.position.z = dz; o.rotation.z = .35; }
  const all = []; g.traverse(o => o.isMesh && all.push(o)); hands.forEach(h => h.grip.traverse(o => o.isMesh && all.push(o)));
  const T1 = V(), T2 = V(), T3 = V(), pole = V(); let gas = 0, brk = 0, side = 0;
  const api = { group: g, hands, meshes: all, outside: out,
    // per il volo: articolazioni nello spazio dell'auto (stessa scala della scena), pezzi rigidi e ossa
    joints() { const w = p => root.localToWorld(p.clone()), wr = hands.map(h => h.wr.getWorldPosition(V())), z = -.385; return [w(V(-.215, .45, z + .10)), w(V(-.215, .45, z - .10)), w(arms[0].sh), w(arms[1].sh), hel.getWorldPosition(V()), w(arms[0].el.position), w(arms[1].el.position), wr[0], wr[1], w(legs[0].kn), w(legs[1].kn), legs[0].foot.getWorldPosition(V()), legs[1].foot.getWorldPosition(V())]; },
    rigid: () => [...out.children.filter(o => o !== hel).map(o => [o, 'busto']), [hel, 'testa'], [hands[0].h, 'manoR'], [hands[1].h, 'manoL'], [legs[0].foot, 'piedeR'], [legs[1].foot, 'piedeL']],
    bones: () => [0, 1].flatMap(i => [[arms[i].up, 2 + i, 5 + i], [arms[i].fo, 5 + i, 7 + i], [arms[i].el, 5 + i, 5 + i], [shB[i], 2 + i, 2 + i], [legs[i].th, i, 9 + i], [legs[i].shn, 9 + i, 11 + i], [legs[i].k, 9 + i, 9 + i]]), set visible(v) { g.visible = v; hands.forEach(h => h.grip.visible = v); },
    // t: gas e freno 0-1, dt
    update(tg, tb, dt) {
      const k = r => 1 - Math.exp(-dt * r); gas += (tg - gas) * k(16); brk += (tb - brk) * k(18); side += ((tb > .05 && tb >= tg ? 1 : 0) - side) * k(13);
      const [pg, pb] = cabin.pedals; pg.rotation.z = -.35 - gas * .20; pb.rotation.z = -.35 - brk * .17;
      hands.forEach((h, i) => { h.wr.getWorldPosition(T1); root.worldToLocal(T1); const a = arms[i], d = T2.copy(T1).sub(a.sh), L = Math.min(.608, d.length()), u = .312, f = .300, x = (u * u - f * f + L * L) / (2 * L), hgt = Math.sqrt(Math.max(1e-4, u * u - x * x)); d.normalize(); pole.set(-.15, -1, .62 * a.s); pole.addScaledVector(d, -pole.dot(d)).normalize(); T3.copy(a.sh).addScaledVector(d, x).addScaledVector(pole, hgt); a.el.position.copy(T3); put(a.up, a.sh, T3); put(a.fo, T3, T1); a.ba.position.copy(T3).lerp(T1, .82); a.ba.quaternion.setFromUnitVectors(V(0, 0, 1), T2.copy(T1).sub(T3).normalize()); a.ba.scale.setScalar(.72); });
      const [r, l] = legs, press = gas * (1 - side) + brk * side, z = -.300 + (-.400 + .300) * side, fx = .585 + press * .030 - Math.sin(side * Math.PI) * .03;
      for (const [q, x, y, zz, p] of [[r, fx, .222, z, press], [l, .56, .215, -.505, 0]]) { q.foot.position.set(x, y, zz); q.foot.rotation.set(0, 0, .62 - p * .16); T1.set(x - .02, y + .055, zz); q.kn.z = q === r ? -.262 - side * .035 : -.512; q.kn.y = .505 - p * .012; put(q.th, q.hip, q.kn); q.k.position.copy(q.kn); put(q.shn, q.kn, T1); }
    } };
  return api;
}
