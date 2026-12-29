// Carrozzeria: tutte le misure in metri, x = avanti, y = alto, z = destra
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MODELS, warpOf, warpTree, cabNet, cabHW } from './models.js';
import { Surface, poly, circle, line, clip, band, refine, toGeo, lathe, sweep } from './surface.js';

export const AX = { f: 1.36, r: -1.36, rf: .352, rr: .368 };

export const HULL = [
  // paraurti anteriore, dal bordo inferiore al cofano
  [[1.80, .13, .96], [1.90, .13, .95], [2.02, .13, .90], [2.12, .13, .82], [2.20, .13, .70], [2.26, .13, .55], [2.30, .13, .38], [2.33, .13, .19], [2.335, .13, 0]],
  [[1.77, .13, .97], [1.86, .20, .97], [1.98, .25, .93], [2.11, .27, .85], [2.21, .28, .72], [2.28, .28, .56], [2.33, .28, .38], [2.36, .28, .19], [2.365, .28, 0]],
  [[1.72, .13, .97], [1.80, .25, .985], [1.92, .37, .96], [2.05, .43, .88], [2.17, .455, .74], [2.25, .45, .57], [2.31, .435, .38], [2.345, .425, .19], [2.35, .425, 0]],
  [[1.66, .13, .97], [1.72, .28, .995], [1.80, .47, .985], [1.90, .59, .91], [2.00, .635, .77], [2.08, .605, .59], [2.14, .555, .39], [2.18, .53, .19], [2.185, .53, 0]],
  [[1.55, .13, .97], [1.57, .30, 1.0], [1.60, .52, 1.0], [1.66, .72, .94], [1.72, .795, .80], [1.77, .75, .62], [1.80, .655, .41], [1.82, .605, .20], [1.83, .605, 0]],
  [[1.36, .13, .97], [1.36, .32, 1.0], [1.36, .56, 1.01], [1.36, .81, .955], [1.36, .90, .815], [1.36, .855, .64], [1.36, .75, .43], [1.36, .695, .21], [1.36, .695, 0]],
  [[1.0, .13, .95], [1.0, .30, .965], [1.0, .53, .965], [1.0, .78, .935], [1.0, .885, .81], [1.0, .86, .65], [1.0, .795, .44], [1.0, .765, .22], [1.0, .765, 0]],
  [[.62, .13, .91], [.62, .27, .925], [.62, .47, .872], [.62, .72, .895], [.62, .845, .81], [.62, .865, .68], [.62, .85, .46], [.62, .84, .23], [.62, .84, 0]],
  [[.2, .13, .90], [.2, .27, .928], [.2, .46, .835], [.2, .69, .88], [.2, .83, .80], [.2, .87, .68], [.2, .87, .46], [.2, .86, .23], [.2, .86, 0]],
  [[-.25, .13, .91], [-.25, .28, .94], [-.25, .49, .835], [-.25, .71, .895], [-.25, .86, .81], [-.25, .895, .69], [-.25, .88, .46], [-.25, .87, .23], [-.25, .87, 0]],
  [[-.7, .13, .94], [-.7, .29, .975], [-.7, .51, .915], [-.7, .75, .955], [-.7, .905, .86], [-.7, .935, .71], [-.7, .89, .47], [-.7, .88, .23], [-.7, .88, 0]],
  [[-1.1, .13, .99], [-1.1, .30, 1.02], [-1.1, .54, 1.02], [-1.1, .82, .995], [-1.1, .975, .87], [-1.1, .98, .70], [-1.1, .91, .47], [-1.1, .885, .23], [-1.1, .885, 0]],
  [[-1.45, .14, 1.0], [-1.45, .31, 1.03], [-1.45, .56, 1.04], [-1.45, .85, 1.0], [-1.45, .995, .87], [-1.45, .99, .70], [-1.45, .92, .47], [-1.45, .89, .23], [-1.45, .89, 0]],
  [[-1.85, .17, .97], [-1.85, .33, 1.0], [-1.85, .57, 1.01], [-1.85, .83, .975], [-1.85, .955, .85], [-1.85, .955, .69], [-1.85, .91, .46], [-1.85, .885, .23], [-1.85, .885, 0]],
  [[-2.05, .20, .93], [-2.10, .36, .965], [-2.14, .58, .965], [-2.17, .80, .925], [-2.20, .925, .82], [-2.25, .94, .66], [-2.29, .92, .45], [-2.31, .91, .22], [-2.31, .91, 0]],
  [[-2.07, .20, .925], [-2.13, .36, .955], [-2.18, .575, .945], [-2.22, .775, .90], [-2.255, .885, .80], [-2.30, .90, .645], [-2.34, .885, .44], [-2.36, .875, .22], [-2.36, .875, 0]],
  [[-2.08, .20, .92], [-2.15, .36, .94], [-2.20, .55, .92], [-2.235, .71, .87], [-2.265, .80, .77], [-2.29, .815, .62], [-2.31, .81, .43], [-2.32, .805, .22], [-2.32, .805, 0]],
  [[-2.10, .20, .90], [-2.15, .33, .91], [-2.18, .46, .885], [-2.21, .56, .83], [-2.23, .60, .73], [-2.245, .61, .60], [-2.26, .61, .42], [-2.265, .61, .22], [-2.265, .61, 0]],
  [[-2.10, .20, .88], [-2.13, .26, .875], [-2.15, .31, .84], [-2.17, .33, .78], [-2.18, .34, .69], [-2.19, .34, .56], [-2.20, .34, .40], [-2.20, .34, .20], [-2.20, .34, 0]],
];
export const CAB = [
  [[.42, .76, .80], [.58, .76, .775], [.76, .75, .70], [.90, .74, .57], [1.00, .735, .40], [1.06, .73, .20], [1.07, .73, 0]],
  [[.34, .76, .80], [.46, .84, .765], [.61, .865, .685], [.735, .875, .56], [.82, .875, .39], [.87, .875, .20], [.875, .875, 0]],
  [[.20, .76, .80], [.28, .91, .75], [.39, 1.00, .665], [.49, 1.045, .54], [.565, 1.065, .38], [.60, 1.075, .19], [.605, 1.075, 0]],
  [[.02, .76, .80], [.06, .94, .745], [.12, 1.09, .65], [.19, 1.165, .53], [.235, 1.20, .37], [.26, 1.215, .18], [.262, 1.215, 0]],
  [[-.20, .77, .80], [-.20, .95, .74], [-.20, 1.12, .64], [-.20, 1.21, .52], [-.20, 1.245, .36], [-.20, 1.26, .18], [-.20, 1.26, 0]],
  [[-.55, .78, .765], [-.55, .95, .70], [-.55, 1.11, .60], [-.55, 1.195, .485], [-.55, 1.23, .34], [-.55, 1.245, .17], [-.55, 1.245, 0]],
  [[-.95, .80, .67], [-.95, .94, .60], [-.95, 1.06, .515], [-.95, 1.135, .41], [-.95, 1.165, .29], [-.95, 1.18, .145], [-.95, 1.18, 0]],
  [[-1.35, .82, .54], [-1.35, .91, .48], [-1.35, .99, .41], [-1.35, 1.04, .325], [-1.35, 1.06, .23], [-1.35, 1.07, .115], [-1.35, 1.07, 0]],
  [[-1.72, .83, .42], [-1.72, .875, .375], [-1.72, .92, .315], [-1.72, .945, .25], [-1.72, .96, .175], [-1.72, .965, .09], [-1.72, .965, 0]],
  [[-1.92, .83, .34], [-1.92, .85, .30], [-1.92, .87, .25], [-1.92, .885, .20], [-1.92, .89, .14], [-1.92, .895, .07], [-1.92, .895, 0]],
];
const hull = new Surface(HULL); export const cab0 = new Surface(CAB);
// mezza larghezza dell'abitacolo a filo cintura
const HW = [[1.02, .10], [.95, .36], [.82, .58], [.62, .71], [.35, .755], [-.2, .755], [-.55, .72], [-.95, .62], [-1.35, .49], [-1.72, .37], [-1.9, .29]];
const hwOf = HW => x => { if (x > HW[0][0]) return 0; for (let i = 1; i < HW.length; i++) if (x >= HW[i][0]) { const a = HW[i - 1], c = HW[i], t = (x - a[0]) / (c[0] - a[0]); return a[1] + (c[1] - a[1]) * t; } return 0; };

const S = f => q => f(q.p[0], q.p[1]), Tz = f => q => f(q.p[0], q.p[2]), Fz = f => q => f(q.p[2], q.p[1]), uvf = f => q => f(q.u, q.v);
const and = (...f) => q => Math.max(...f.map(k => k(q))), or = (...f) => q => Math.min(...f.map(k => k(q))), not = f => q => -f(q), grow = (f, d) => q => f(q) - d;

export function buildBody(M, lite = false, Z = MODELS[0], seg = 1) { // lite: stessa forma, meno triangoli, per gli avversari
  const root = new THREE.Group(), parts = { root, shell: root }, cab = new Surface(cabNet(CAB, Z.cab)), hw = hwOf(cabHW(HW, Z.cab)), open = Z.cab === 'open', brake = Z.cab === 'brake', LT = Z.light, none = () => 1;
  const G = .0042; // metà fuga tra i pannelli
  const mesh = (g, m, par = root, act) => { if (!g.attributes.position?.count) return new THREE.Mesh(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; if (act) o.userData.act = act; par.add(o); return o; };
  const pivot = (x, y, z, par = root) => { const a = new THREE.Group(); a.position.set(x, y, z); const c = new THREE.Group(); c.position.set(-x, -y, -z); a.add(c); par.add(a); a.inner = c; return a; };

  // ---- regioni
  const wheel = and(or(S(circle(AX.f, .37, .405)), S(circle(AX.r, .385, .43))), q => .5 - q.p[2]);
  const hole = and(Tz((x, z) => z - hw(x) + .03), q => q.p[0] - .93, q => -1.80 - q.p[0], q => .6 - q.p[1]);
  const doorLine = [[.70, .235], [-.30, .235], [-.43, .45], [-.50, .80], [-.47, 1.6], [.20, 1.6], [.60, .84], [.72, .70]];
  const door = S(poly(doorLine, .02));
  const intake = Z.side === 'nessuna' ? S(poly([[.765, .50], [.85, .50], [.895, .665], [.79, .665]], .01)) : Z.side === 'ovale' ? S(poly([[-.60, .60], [-.62, .69], [-.72, .735], [-.81, .71], [-.79, .62], [-.70, .575]], .02)) : Z.side === 'lunga' ? S(poly([[-.555, .33], [-.60, .75], [-.92, .845], [-.885, .70], [-.76, .56], [-.70, .33]], .012)) : Z.side === 'scatola' ? S(poly([[-.575, .56], [-.60, .80], [-.84, .80], [-.84, .60], [-.78, .56]], .008)) : S(poly([[-.565, .50], [-.61, .765], [-.80, .80], [-.845, .72], [-.72, .47]], .018));
  const hood = Tz(poly([[1.20, 0], [1.20, .47], [1.30, .52], [1.82, .44], [2.0, .33], [2.03, 0], [2.03, -.3], [1.2, -.3]], .012));
  const vent = Z.vent === 'doppie' ? Tz(poly([[1.30, .25], [1.30, .36], [1.66, .33], [1.66, .245]], .008)) : Z.vent === 'centrale' ? Tz(poly([[1.50, .13], [1.47, .33], [1.60, .37], [1.80, .30], [1.86, .12]], .012)) : none;
  const deck = and(Tz(poly([[-.88, -.3], [-.88, .72], [-1.15, .60], [-1.80, .52], [-1.93, .46], [-1.94, -.3]], .012)), q => .7 - q.p[1]);
  const front = q => 1.55 - q.p[0], rear = q => q.p[0] + 2.0;
  const rd = q => Math.min(...LT.c.map(c => Math.hypot(q.p[2] - c[0], q.p[1] - c[1]) - c[2])), light = and(LT.c ? rd : Fz(poly(LT.p, .006)), front);
  const grille = and(Fz(poly(Z.gr.g, .012)), front);
  const duct = and(Z.gr.fog ? Fz(circle(...Z.gr.fog)) : Z.gr.d ? Fz(poly(Z.gr.d, .012)) : none, front);
  const tl = Z.tail, ring = tl === 'gocce' ? and(Fz(poly([[.50, .735], [.58, .695], [.74, .690], [.855, .735], [.865, .790], [.78, .815], [.62, .800]], .03)), rear) : tl === 'tondi' ? and(or(Fz(circle(.585, .720, .058)), Fz(circle(.735, .725, .068))), rear) : tl === 'blocchi' ? and(or(...[0, 1, 2].map(k => Fz(poly([[.585, .575 + k * .078], [.80, .580 + k * .078], [.80, .640 + k * .078], [.585, .635 + k * .078]], .006)))), rear) : tl === 'anelli' ? and(Fz(circle(.665, .715, .083)), rear) : tl === 'barra' ? and(Fz(poly([[-.1, .792], [.78, .792], [.86, .770], [.885, .800], [.80, .838], [-.1, .838]], .005)), rear) : and(or(...[.60, .69, .78].map((z, k) => Fz(poly([[z - .024, .625 + k * .006], [z + .020, .630 + k * .006], [z + .034, .800 - k * .010], [z - .010, .800 - k * .010]], .006)))), rear);
  const gill = !Z.gill ? none : and(S(poly([[-1.875, .40], [-2.035, .44], [-2.065, .665], [-1.925, .62]], .012)), q => .5 - q.p[2]);
  const rgrille = !Z.rg ? none : and(Fz(poly([[-.1, .43], [.50, .43], [.545, .62], [.50, .775], [-.1, .775]], .01)), rear);

  // ---- scocca
  let T = lite ? hull.grid(150, 66) : hull.grid(Math.round(340 * seg), Math.round(150 * seg));
  T = clip(clip(T, not(wheel)), not(hole));
  const take = (f, g = G) => { const a = clip(T, grow(f, -g)); T = clip(T, not(grow(f, g))); return a; };
  const cutOut = f => { const a = clip(T, f); T = clip(T, not(f)); return a; };
  const tDoor = take(door), tIn = cutOut(intake), tHoodAll = take(hood), tDeck = take(deck), tL = take(light, .0015), tG = cutOut(grille), tD = cutOut(duct), tRing = take(ring, .002), tRG = cutOut(rgrille), tGill = cutOut(gill);
  for (const f of [door, hood, deck]) mesh(toGeo(band(clip(clip(hull.grid(lite ? 100 : 270, lite ? 44 : 120), not(wheel)), not(hole)), q => Math.abs(f(q) - .006), .013, 1), { off: -.0035 }), M.blackDS); // guarnizioni
  const tVent = clip(tHoodAll, vent), tHood = clip(tHoodAll, not(vent));
  mesh(toGeo(T, { rim: .022 }), M.paint, root, 'paint');
  mesh(toGeo(T, { off: -.024, flip: true }), M.black);

  // prese e griglie: stesso ritaglio, arretrato
  const inset = (t, d, m, par = root, act) => { mesh(toGeo(t, { off: -d }), m, par, act); };
  const wall = (t, d, m, par = root) => { const g = toGeo(t, { rim: d, off: 0 }); mesh(g, m, par); };
  const rimOnly = (t, d, m, par = root) => { // solo le pareti interne del foro
    const g = toGeo(t, { rim: d }), n = toGeo(t).index.count / 2, a = [...g.index.array], h = a.length / 2;
    g.setIndex([...a.slice(n, h), ...a.slice(h + n)]); const o = mesh(g, m, par); return o;
  };
  for (const [t, d] of [[tG, .07], [tD, .08], [tRG, .05]]) { inset(t, d, M.mesh); rimOnly(t, d, M.wall); }
  inset(tGill, .05, M.mesh); rimOnly(tGill, .05, M.wall); for (const y of [.49, .56]) mesh(toGeo(band(tGill, q => Math.abs(q.p[1] - y - (q.p[0] + 1.97) * -.25), .007), { off: -.010, rim: .03 }), M.gloss);
  { const k = Z.side === 'nessuna' ? .03 : .11; inset(tIn, k, M.mesh); rimOnly(tIn, k, M.wall); }
  if (Z.side === 'cuneo') for (const s of [1, -1]) mesh(sweep([[-.60, .54, .885 * s, .012, .03], [-.70, .64, .90 * s, .014, .07], [-.80, .775, .90 * s, .012, .03]], 16, 12), M.gold);
  if (Z.side === 'lunga') for (const y of [.46, .58, .70]) mesh(toGeo(band(tIn, q => Math.abs(q.p[1] - y - (q.p[0] + .7) * -.25), .008, 1), { off: -.012, rim: .06 }), M.carbon);
  if (Z.side === 'scatola') for (const y of [.62, .68, .74]) mesh(toGeo(band(tIn, q => Math.abs(q.p[1] - y), .009, 1), { off: .002, rim: .04 }), M.gloss);
  if (Z.side === 'ovale') mesh(toGeo(band(refine(tIn, 1), q => Math.abs(intake(q) + .010), .007, 1), { off: .004, rim: .02 }), M.steel);
  if (Z.side === 'nessuna') for (const x of [.80, .83, .86]) mesh(toGeo(band(tIn, q => Math.abs(q.p[0] - x - (q.p[1] - .58) * .18), .006, 1), { off: .003, rim: .02 }), M.steel);
  // trama della presa frontale
  const grid = (f, w, m, o) => mesh(toGeo(band(tG, f, w, 1), o), m);
  if (Z.gi === 'canne') for (let k = 0; k < 9; k++) grid(q => Math.abs(q.p[2] - .020 - k * .040), .0085, M.steel, { off: -.010, rim: .035 });
  if (Z.gi === 'barre') for (const y of Z.rally ? [.285, .335, .385, .430] : [.225]) grid(q => Math.abs(q.p[1] - y), Z.rally ? .012 : .008, Z.rally ? M.gloss : M.steel, { off: -.008, rim: .03 });
  if (Z.gi === 'baffo') grid(q => Math.abs(q.p[1] - .314), .011, M.steel, { off: .004, rim: .03 });
  if (Z.gi === 'pinne') for (const z of [.18, .36, .54]) grid(q => Math.abs(q.p[2] - z - (q.p[1] - .2) * .4), .007, M.carbon, { off: .002, rim: .06 });
  if (Z.gi === 'canne' || Z.gi === 'baffo') mesh(toGeo(band(clip(T, and(front, q => grille(q) - .03)), q => Math.abs(grille(q) - .010), .0085, 1), { off: .006, rim: .012 }), M.steel);
  if (Z.gr.fog) { const [z, y, r] = Z.gr.fog; mesh(toGeo(clip(tD, q => Math.hypot(q.p[2] - z, q.p[1] - y) - r + .012), { off: -.012, rim: .02 }), M.lens, root, 'lights'); mesh(toGeo(band(clip(T, front), q => Math.abs(Math.hypot(q.p[2] - z, q.p[1] - y) - r - .006), .006, 1), { off: .006, rim: .012 }), M.steel); }

  // ---- cofano anteriore
  parts.hood = pivot(1.19, .77, 0); const ho = parts.hood.inner;
  mesh(toGeo(tHood, { rim: .02 }), M.paint, ho, 'hood'); mesh(toGeo(tHoodAll, { off: -.03, flip: true }), M.carbon, ho, 'hood');
  if (tVent.length) { inset(tVent, .026, M.mesh, ho, 'hood'); rimOnly(tVent, .026, M.wall, ho); }
  if (Z.vent === 'presa') { const g = new RoundedBoxGeometry(.42, .10, .40, 4, .035); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getX(i) + .21) / .42; if (p.getY(i) > 0) p.setY(i, p.getY(i) * (.35 + .9 * t)); } g.computeVertexNormals(); } mesh(g, M.paint, ho, 'hood').position.set(1.50, .755, 0); mesh(new RoundedBoxGeometry(.02, .055, .32, 2, .01), M.mesh, ho, 'hood').position.set(1.708, .775, 0); }

  // ---- fari sottili
  parts.lamps = [];
  inset(tL, .045, M.black); rimOnly(tL, .045, M.wall);
  // firma diurna: due ganci sottili, un filo interno oro, tre moduli a matrice con lente sfaccettata
  const hooks = LT.l.map(p => Fz(line(p))), glowF = LT.ring ? q => Math.abs(rd(q) + .014) : q => Math.min(...hooks.map(h => h(q)));
  mesh(toGeo(band(tL, glowF, LT.w), { off: -.016, rim: .014 }), M.drl);
  if (LT.b) mesh(toGeo(band(tL, Fz(line(LT.b)), .0028), { off: -.012, rim: .008 }), M.goldDS); if (LT.ring) mesh(toGeo(band(tL, q => Math.abs(rd(q) + .030), .003), { off: -.010, rim: .010 }), M.goldDS);
  if (LT.bezel) mesh(toGeo(band(clip(T, and(front, q => rd(q) - .03)), q => Math.abs(rd(q) - .008), .008, 1), { off: .010, rim: .02 }), M.steel);
  if (LT.fins) for (let k = 0; k < 9; k++) { const z = .52 + k * .037; mesh(toGeo(band(tL, q => Math.abs(q.p[2] - z - (q.p[1] - .55) * .35), .0016), { off: -.034, rim: .008 }), M.dark); }
  const vL = [...new Set(tL.flat())];
  for (const [z, y, k] of LT.m) { const n = vL.reduce((a, q) => { const d = Math.hypot(q.p[2] - z, q.p[1] - y); return d < a.d ? { d, q } : a; }, { d: 9 }).q, x = n.p[0] - n.n[0] * .016; for (const s of [1, -1]) {
    const g = new THREE.Group(); g.position.set(x, y - .004, z * s); g.rotation.y = -.28 * s; g.scale.setScalar(k); root.add(g);
    const a = mesh(lathe([[-.05, .0225], [.002, .0235], [.005, .0215], [.002, .0195], [-.05, .018]], 6), M.gloss, g); a.rotation.y = Math.PI / 2;
    const b = mesh(lathe([[.001, 0], [-.001, .009], [-.006, .0155], [-.010, .0182]], 24), M.lens, g); b.rotation.y = Math.PI / 2; const c = mesh(lathe([[-.004, .0182], [.0015, .0188], [-.004, .0196]], 28), M.goldDS, g); c.rotation.y = Math.PI / 2; parts.lamps.push(g);
  } }
  mesh(toGeo(tL, { off: 0 }), M.clear, root, 'lights');

  // ---- coda
  if (tl === 'anelli') {
  const rr = q => Math.hypot(q.p[2] - .665, q.p[1] - .715), an = q => Math.atan2(q.p[1] - .715, q.p[2] - .665);
  rimOnly(tRing, .05, M.wall); inset(tRing, .05, M.blackDS);
  mesh(toGeo(clip(tRing, q => .066 - rr(q)), { off: .003, rim: .022 }), M.tail, root, 'lights'); // anello esterno pieno
  mesh(toGeo(clip(clip(tRing, q => rr(q) - .056), q => .040 - rr(q)), { off: -.012, rim: .008 }), M.dark);
  for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * Math.PI * 2 - Math.PI, c = Math.cos(a), d = Math.sin(a); mesh(toGeo(clip(refine(clip(tRing, q => Math.hypot(q.p[2] - .665 - c * .048, q.p[1] - .715 - d * .048) - .03), 2), q => Math.max(rr(q) - .0535, .0425 - rr(q), Math.abs(Math.atan2(Math.sin(an(q) - a), Math.cos(an(q) - a))) - .16)), { off: -.006, rim: .008 }), M.tail, root, 'lights'); }
  mesh(toGeo(clip(tRing, q => rr(q) - .036), { off: -.026 }), M.tailDim, root, 'lights'); mesh(toGeo(band(tRing, q => Math.abs(rr(q) - .037), .0028, 1), { off: -.004, rim: .012 }), M.goldDS);
  mesh(toGeo(tRing, { off: .006 }), M.clear, root, 'lights');
  } else { // barra continua o lame verticali: guida di luce, fondo scuro a listelli, vetro
    rimOnly(tRing, .045, M.wall); inset(tRing, .045, M.blackDS); mesh(toGeo(clip(tRing, q => ring(q) + .009), { off: -.004, rim: .012 }), M.tail, root, 'lights'); mesh(toGeo(clip(tRing, q => -ring(q) - .005), { off: -.020 }), M.tailDim, root, 'lights');
    if (tl === 'barra') for (let k = 0; k < 22; k++) mesh(toGeo(band(tRing, q => Math.abs(q.p[2] - .02 - k * .039), .0016, 1), { off: .000, rim: .008 }), M.dark);
    if (tl === 'gocce' || tl === 'tondi') mesh(toGeo(band(clip(T, and(rear, q => ring(q) - .03)), q => Math.abs(ring(q) - .009), .007, 1), { off: .006, rim: .012 }), M.steel);
    mesh(toGeo(tRing, { off: .004 }), M.clear, root, 'lights'); }
  if (tl === 'anelli') {
  mesh(toGeo(band(clip(T, and(rear, q => q.p[2] - .588)), q => Math.abs(q.p[1] - .838), .0105), { off: .0015, rim: .006 }), M.gloss, root);
  mesh(toGeo(band(clip(T, and(rear, q => q.p[2] - .580)), q => Math.abs(q.p[1] - .838), .0055), { off: .005, rim: .006 }), M.tail, root, 'lights');
  }
  // scarichi: sei disposizioni diverse
  parts.ex = [];
  const tip = (z, y, k, kx = k, x = -2.245) => { parts.ex.push([x - .17, y, z]); const e = new THREE.Group(); e.position.set(x, y, z); e.rotation.y = -Math.PI / 2; e.scale.set(kx, k, 1); root.add(e);
    mesh(lathe([[-.14, .050], [.070, .052], [.086, .0555], [.092, .053], [.088, .0485], [.060, .0465], [-.02, .045], [-.14, .045]], 56), M.goldDS, e);
    mesh(lathe([[-.10, .0452], [.045, .0452], [.050, .043], [.045, .0405], [-.10, .0395]], 48), M.dark, e); mesh(lathe([[-.10, .027], [.022, .027], [.026, .025], [.022, .023], [-.10, .023]], 36), M.steel, e);
    for (let q = 0; q < 6; q++) { const f = mesh(new THREE.BoxGeometry(.0025, .014, .10), M.steel, e), a = q * Math.PI / 3; f.position.set(Math.sin(a) * .0335, Math.cos(a) * .0335, -.035); f.rotation.z = -a; }
    const v = mesh(new THREE.CircleGeometry(.046, 32), M.void, e); v.position.z = -.085; };
  // cornice in carbonio con i fori per i terminali: [z, scala z, scala y]
  const frame2 = (zc, w, h, c, tips, x = -2.205) => { const sp = new THREE.Shape(); sp.moveTo(-w + c, -h); sp.lineTo(w - c, -h); sp.quadraticCurveTo(w, -h, w, -h + c); sp.quadraticCurveTo(w, h, w - c, h); sp.lineTo(-w + c, h); sp.quadraticCurveTo(-w, h, -w, h - c); sp.quadraticCurveTo(-w, -h, -w + c, -h); for (const [z, a, b] of tips) { const p = new THREE.Path(); p.absellipse(z, 0, .0575 * a, .0575 * b, 0, Math.PI * 2, true); sp.holes.push(p); }
    const g = new THREE.ExtrudeGeometry(sp, { depth: .075, bevelEnabled: true, bevelSize: .006, bevelThickness: .008, bevelSegments: 3, curveSegments: 28 }), o = mesh(g, M.carbon); o.rotation.y = -Math.PI / 2; o.position.set(x, .535, zc); };
  if (Z.ex === 'quattro') for (const s of [1, -1]) { frame2(.315 * s, .137, .072, .06, [[-.0625, 1, 1], [.0625, 1, 1]]); tip((.315 + .0625) * s, .535, 1); tip((.315 - .0625) * s, .535, 1); }
  if (Z.ex === 'centro') { frame2(0, .235, .086, .05, [[-.145, 1.1, 1.1], [0, 1.3, 1.3], [.145, 1.1, 1.1]], -2.225); tip(0, .535, 1.3, 1.3, -2.27); for (const s of [1, -1]) tip(.145 * s, .535, 1.1, 1.1, -2.265); }
  if (Z.ex === 'ovali') for (const s of [1, -1]) tip(.44 * s, .415, .80, 1.55, -2.215);
  if (Z.ex === 'coppia') for (const s of [1, -1]) tip(.066 * s, .385, .92, .92, -2.255);
  if (Z.ex === 'rett') for (const s of [1, -1]) for (const z of [.43, .60]) { parts.ex.push([-2.40, .405, z * s]); const o = mesh(new RoundedBoxGeometry(.20, .072, .145, 4, .018), M.steel); o.position.set(-2.15 - (.62 - z) * .15, .405, z * s); const v = mesh(new RoundedBoxGeometry(.02, .052, .125, 3, .012), M.void); v.position.set(-2.244 - (.62 - z) * .15, .405, z * s); }
  if (Z.ex === 'alti') for (const s of [1, -1]) { parts.ex.push([-2.42, .60, .20 * s]); mesh(sweep([[-2.02, .40, .20 * s, .10, .10], [-2.22, .43, .20 * s, .10, .10], [-2.31, .50, .20 * s, .10, .10], [-2.36, .60, .20 * s, .10, .10]], 30, 24, 2), M.steel); const v = mesh(new THREE.CircleGeometry(.040, 24), M.void); v.position.set(-2.366, .612, .20 * s); v.rotation.set(-Math.PI / 2 + .35, -.35, 0); mesh(new THREE.TorusGeometry(.049, .006, 8, 28), M.goldDS).position.set(-2.30, .485, .20 * s); }
  // luce centrale antinebbia, a listelli
  if (Z.ex === 'quattro') { const o = mesh(new RoundedBoxGeometry(.05, .15, .062, 3, .012), M.gloss); o.position.set(-2.235, .535, 0); for (let k = 0; k < 5; k++) { const l = mesh(new RoundedBoxGeometry(.012, .017, .042, 2, .004), M.tail, root, 'lights'); l.position.set(-2.262, .483 + k * .026, 0); } }
  // estrattore scolpito: labbro che segue la coda, canali e sette derive
  const xo = z => .10 * Math.pow(Math.abs(z) / .86, 2.6), prof = [[-2.165, .372], [-2.215, .352], [-2.262, .322], [-2.318, .300], [-2.336, .290], [-2.330, .280], [-2.26, .262], [-2.10, .205], [-1.92, .140], [-1.72, .105]];
  { const c = new THREE.CatmullRomCurve3(prof.map(p => new THREE.Vector3(p[0], p[1], 0))), nu = lite ? 16 : 44, nz = lite ? 28 : 120, P = [], U = [], I = []; for (let j = 0; j <= nz; j++) { const z = -.86 + 1.72 * j / nz; for (let i = 0; i <= nu; i++) { const t = i / nu, p = c.getPoint(t), tun = Math.max(0, t - .52) * 2 * .055 * Math.pow(Math.abs(Math.sin(z * Math.PI / .286)), .7), k = Math.min(1, (.86 - Math.abs(z)) / .10); P.push(p.x + xo(z), p.y + tun - (1 - k) * (1 - k) * .03 * Math.min(1, t * 3), z); U.push(z, t * .8); if (i < nu && j < nz) { const a = j * (nu + 1) + i; I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); mesh(g, M.carbon); }
  for (const z of Z.dif) { const out = Math.abs(z) > .6, f = new THREE.Shape(); f.moveTo(-1.70, .085); f.bezierCurveTo(-1.95, .085, -2.12, out ? .085 : .115, -2.30, out ? .105 : .150); f.quadraticCurveTo(-2.385, out ? .125 : .17, -2.375, .215); f.quadraticCurveTo(-2.36, .285, -2.315, .295); f.lineTo(-2.10, .23); f.lineTo(-1.70, .12); const g = new THREE.ExtrudeGeometry(f, { depth: .007, bevelEnabled: true, bevelSize: .0025, bevelThickness: .002, bevelSegments: 1, curveSegments: 12 }); g.translate(xo(z), 0, z - .0035); mesh(g, M.gloss); }
  mesh(sweep([[-2.232, .298, -.80, .006, .008], [-2.315, .304, -.55, .006, .008], [-2.334, .305, 0, .006, .008], [-2.315, .304, .55, .006, .008], [-2.232, .298, .80, .006, .008]], 60, 8), M.goldDS);

  // ---- cofano motore
  parts.deck = pivot(-1.93, .90, 0); const de = parts.deck.inner;
  mesh(toGeo(clip(tDeck, Tz((x, z) => hw(x) - z - .012)), { rim: .02 }), M.paint, de, 'deck');

  // ---- cupola
  const C0 = lite ? cab.grid(84, 40) : cab.grid(230, 100);
  const V1 = .455; // fascia montante
  const belt = q => .79 - q.p[1];
  const deckX = q => q.p[0] + .88, notDeck = q => -.871 - q.p[0];
  let K = clip(C0, belt);
  const kDeck = clip(K, deckX); K = clip(K, notDeck);
  const dCab = and(q => q.v - V1, q => q.p[0] - .64, q => -.465 - q.p[0]); if (open) K = clip(K, or(q => q.u - .312, q => q.p[0] + .60));
  const kDoor = clip(K, grow(dCab, -.004)); K = clip(K, not(grow(dCab, .004)));
  if (!open) mesh(toGeo(band(clip(C0, and(belt, notDeck)), q => Math.abs(dCab(q)), .028, 1), { off: -.026 }), M.blackDS); // guarnizione
  const ws = and(q => .055 - q.u, q => q.u - .315 - .03 * (1 - q.v), q => V1 + .055 - q.v);
  mesh(toGeo(clip(K, ws)), M.glass, root, 'glass'); mesh(toGeo(clip(K, ws), { off: -.004, flip: true }), M.glassIn);
  const frame = clip(K, not(ws));
  const roofF = open ? q => q.p[0] + .58 : and(q => .355 - q.u, q => V1 + .02 - q.v); // tetto in tinta
  const tRoof = clip(frame, roofF); parts.roof = mesh(toGeo(tRoof, { rim: .012 }), M.paint, root, 'paint');
  mesh(toGeo(clip(frame, not(roofF)), { rim: .012 }), M.gloss, root, 'paint');
  const inner = clip(frame, q => q.p[1] < .8 ? 1 : -1); if (!open) mesh(toGeo(inner, { off: -.02, flip: true }), M.headliner);
  // coda della cupola, vetrata sul motore
  const rg = open ? () => 1 : brake ? or(and(q => q.p[0] + .95, q => -1.60 - q.p[0] - (q.v - .1) * .3, q => .13 - q.v, q => q.v - .40), and(q => q.p[0] + 1.76, q => -2.13 - q.p[0], q => .47 - q.v)) : and(q => q.p[0] + .93, q => -1.66 - q.p[0], q => .30 - q.v);
  const bars = !Z.bars2 ? () => 9 : q => Math.min(...[-1.10, -1.27, -1.44, -1.60].map(x => Math.abs(q.p[0] - x)));
  const kg = clip(kDeck, rg); if (kg.length) mesh(toGeo(kg), M.glass, de, 'deck');
  if (kg.length && Z.bars2) mesh(toGeo(band(kg, bars, .012, 1), { off: .006, rim: .012 }), M.gloss, de, 'deck');
  mesh(toGeo(clip(kDeck, not(rg)), { rim: .015 }), M.paint, de, 'deck'); mesh(toGeo(clip(kDeck, not(rg)), { off: -.018, flip: true }), M.black, de, 'deck');

  // ---- portiere (cerniera a farfalla)
  parts.doors = {}; parts.caps = [];
  for (const s of [1, -1]) {
    const pv = pivot(.66, .74, .80 * s), D = pv.inner, o = { side: s, mirror: false }, act = s > 0 ? 'doorR' : 'doorL';
    mesh(toGeo(tDoor, { ...o, rim: .05 }), M.paint, D, act);
    const card = clip(tDoor, q => q.p[1] - .86);
    mesh(toGeo(card, { ...o, off: -.052, flip: true }), M.leather, D, act);
    mesh(toGeo(clip(card, S(poly([[.52, .56], [-.36, .60], [-.38, .72], [.52, .70]], .01))), { ...o, off: -.06, flip: true, rim: -.008 }), M.quilt, D, act);
    mesh(toGeo(band(card, q => Math.abs(q.p[1] - .765 + .02 * q.p[0]), .004), { ...o, off: -.060, flip: true }), M.ambient, D, act);
    mesh(toGeo(band(card, q => Math.abs(q.p[1] - .50 + .03 * q.p[0]), .005), { ...o, off: -.060, flip: true }), M.goldDS, D, act);
    mesh(sweep([[.40, .545, .80 * s, .05, .03], [.1, .56, .775 * s, .085, .04], [-.28, .575, .79 * s, .06, .035]], 24, 16), M.leatherDark, D, act);
    mesh(lathe([[0, 0], [.004, .055], [0, .062], [-.01, .064]], 36), M.goldDS, D, act).position.set(.42, .40, .815 * s);
    // vetro e cornice
    if (!open) { const win = and(q => .115 - q.v, q => q.v - V1 + .045, q => -.40 - q.p[0], q => q.p[0] - .50);
    const wT = clip(kDoor, win);
    mesh(toGeo(wT, o), M.glass, D, act);
    mesh(toGeo(clip(kDoor, not(win)), { ...o, rim: .02 }), M.gloss, D, act); mesh(toGeo(clip(kDoor, not(win)), { ...o, off: -.02, flip: true }), M.leatherDark, D, act); }
    mesh(toGeo(clip(tDoor, S(poly([[-.17, .745], [-.36, .757], [-.36, .770], [-.17, .758]], .004))), { ...o, off: .004, rim: .006 }), M.gold, D, act);
    // specchietto: gruppo a parte, si piega all'indietro e si stacca con gli urti
    const mp = pivot(.49, .87, .80 * s, D), mi = mp.inner, mt = Z.mir, rn = mt === 'tondi'; (parts.mirrors ||= []).push(mp);
    mesh(sweep(mt === 'lama' ? [[.50, .85, .77 * s, .03, .010], [.50, .885, .89 * s, .035, .009], [.48, .905, .98 * s, .04, .009]] : mt === 'scatola' ? [[.50, .86, .77 * s, .04, .035], [.49, .92, .86 * s, .035, .035], [.47, .93, .93 * s, .035, .035]] : rn ? [[.50, .85, .77 * s, .018, .014], [.49, .90, .86 * s, .016, .012], [.47, .925, .92 * s, .016, .012]] : [[.50, .85, .77 * s, .05, .016], [.49, .90, .87 * s, .05, .014], [.47, .925, .93 * s, .05, .014]], 14, 12), rn ? M.steel : M.gloss, mi, act);
    const K2 = { goccia: [.062, .052, .098], lama: [.085, .024, .070], tondi: [.050, .058, .060], trapezio: [.058, .060, .088] }[mt]; let mg; if (K2) { mg = new THREE.SphereGeometry(1, 32, 20); mg.scale(...K2); const p = mg.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getX(i) < -.022) p.setX(i, -.022); if (mt === 'trapezio' && p.getY(i) < -.034) p.setY(i, -.034); } mg.computeVertexNormals(); } else mg = new RoundedBoxGeometry(.085, .150, .175, 4, .022).translate(.02, .02, 0);
    const cy = mt === 'lama' ? .915 : .945, cap = mesh(mg, rn ? M.steel : M.paint, mi, act); if (rn) cap.userData.fix = 1; cap.position.set(.455, cy, .985 * s); parts.caps.push(cap);
    const mr = mesh(mt === 'scatola' ? new THREE.PlaneGeometry(1.75, 1.85) : new THREE.CircleGeometry(1, 32), M.mirror, mi, act); mr.scale.set(...({ goccia: [.085, .043, 1], lama: [.060, .020, 1], tondi: [.050, .049, 1], trapezio: [.076, .048, 1] }[mt] || [.085, .068, 1])); mr.rotation.y = -Math.PI / 2; mr.position.set(mt === 'scatola' ? .430 : .4325, cy + (mt === 'scatola' ? .02 : 0), .985 * s);
    pv.home = null; parts.doors[s > 0 ? 'R' : 'L'] = pv;
  }

  // ---- livree: strisce ricavate dagli stessi pannelli, così seguono cofano e baule quando si aprono
  const top = clip(T, q => Math.max(q.p[2] - .6, .37 - q.p[1], .12 - q.n[1] - Math.max(0, q.p[0] - 1.9) * 4)), srcs = [[top, root], [tHood, ho], [tRoof, root], [clip(kDeck, not(rg)), de], [tDeck, de]];
  parts.livery = [[], []];
  for (const [t, par] of srcs) {
    const S0 = refine(clip(t, q => q.p[2] - .56)), L = (k, a, m, o) => { if (a.length) parts.livery[k].push(mesh(toGeo(a, { off: .0012, ...o }), m, par)); };
    L(0, clip(S0, q => q.p[2] - .17), M.stripe); L(0, band(S0, q => Math.abs(q.p[2] - .20), .006, 1), M.gold);
    L(1, clip(S0, q => Math.abs(q.p[2] - .30) - .115), M.stripe, { mirror: false }); L(1, band(S0, q => Math.abs(q.p[2] - .45), .009, 1), M.stripe, { mirror: false });
  }

  // ---- archi rampanti tetto-parafango
  if (Z.arch) for (const s of [1, -1]) mesh(sweep([[-.38, 1.085, .625 * s, .03, .03, .5 * s], [-.62, 1.085, .665 * s, .10, .032, .45 * s], [-.95, 1.045, .715 * s, .13, .034, .32 * s], [-1.30, .995, .76 * s, .15, .036, .15 * s], [-1.62, .945, .79 * s, .17, .03, 0], [-1.85, .895, .80 * s, .15, .02, 0]], 60, 24, 2.4), M.paint, root, 'paint');

  // ---- carbonio: lama, minigonne, fondo
  if (Z.split) { const plan = new THREE.Shape(); plan.moveTo(1.77, -.978); plan.lineTo(1.86, -.985); plan.bezierCurveTo(2.16, -.90, 2.39, -.56, 2.41, 0); plan.bezierCurveTo(2.39, .56, 2.16, .90, 1.86, .985); plan.lineTo(1.77, .978); plan.lineTo(1.77, .60); plan.lineTo(1.4, .5); plan.lineTo(1.4, -.5); plan.lineTo(1.77, -.60);
  const sg = new THREE.ExtrudeGeometry(plan, { depth: .012, bevelEnabled: true, bevelSize: .006, bevelThickness: .005, bevelSegments: 2, curveSegments: 40 }); sg.rotateX(Math.PI / 2); sg.translate(0, .125, 0); mesh(sg, M.carbon); }
  // paraurti cromati a tubo
  if (Z.bump) { const y1 = Z.gr.fog ? .305 : .215; for (const [a, X0] of [[1, hull], [-1, hull]]) { const pt = []; for (let k = 0; k <= 16; k++) { const z = -.80 + 1.6 * k / 16, t = Math.abs(z) / .97, x = a > 0 ? 2.368 - .30 * t ** 2.6 - .10 * t ** 6 : -2.345 + .13 * t ** 2.6 + .06 * t ** 6; pt.push([x + a * .018, a > 0 ? y1 : .50, z, .034, .030]); } mesh(sweep(pt, 70, 14, 2.4), M.steel); } }
  for (const s of [1, -1]) {
    mesh(sweep([[.93, .125, .91 * s, .10, .022], [.4, .118, .925 * s, .13, .02], [-.4, .118, .935 * s, .14, .02], [-.90, .15, .985 * s, .10, .05]], 40, 14, 4), M.carbon);
    if (Z.can) mesh(sweep([[2.17, .16, .80 * s, .10, .01], [2.05, .24, .92 * s, .09, .01], [1.94, .29, .985 * s, .05, .008]], 16, 10), M.carbon);
  }
  const fl = mesh(new THREE.BoxGeometry(3.6, .03, 1.2), M.black); fl.position.set(0, .125, 0); const fl2 = mesh(new THREE.BoxGeometry(1.75, .03, 1.76), M.black); fl2.position.set(0, .13, 0);
  for (const [x, w, h, y] of [[1.80, .75, .13, .19], [-1.80, .75, .24, .25]]) mesh(new THREE.BoxGeometry(w, h, 1.1), M.black).position.set(x, y, 0);
  parts.cab = cab;
  for (const s of [1, -1]) mesh(new THREE.BoxGeometry(.38, .62, .03), M.black).position.set(.84, .46, .78 * s);
  // borsa da viaggio
  const bag = new THREE.Group(); bag.position.set(Z.fe ? -1.40 : 1.57, Z.fe ? .655 : .37, 0); root.add(bag); const bg = (g, m, x, y, z) => { const o = mesh(g, m, bag, 'hood'); o.position.set(x, y, z); return o; };
  bg(new RoundedBoxGeometry(.34, .20, .56, 4, .05), M.leather, 0, 0, 0); for (const z of [-.15, .15]) { bg(new RoundedBoxGeometry(.35, .206, .035, 2, .01), M.leatherDark, 0, .001, z); bg(new THREE.BoxGeometry(.03, .006, .045), M.gold, .09, .106, z); }
  const hd = bg(new THREE.TorusGeometry(.075, .010, 10, 30, Math.PI), M.leatherDark, 0, .09, 0); hd.rotation.y = Math.PI / 2;
  // passaruota
  for (const [x, y, r, z0] of [[AX.f, .37, .408, .60], [AX.r, .385, .433, .56]]) for (const s of [1, -1]) {
    const g = new THREE.CylinderGeometry(r, r, .94 - z0, 48, 1, true, -Math.PI * .60, Math.PI * 1.2); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); const o = mesh(g, M.liner); o.position.set(x, y, (z0 + .94) / 2 * s); o.castShadow = false;
    const d = mesh(new THREE.CircleGeometry(r, 48), M.liner); d.position.set(x, y, z0 * s); d.castShadow = false;
  }

  // ---- alettone
  parts.wing = new THREE.Group(); parts.wing.position.set(-2.13, 1.17, 0); root.add(parts.wing);
  const foil = new THREE.Shape(); foil.moveTo(.155, .0); foil.bezierCurveTo(.16, .022, .10, .022, .02, .012); foil.bezierCurveTo(-.06, .002, -.12, .02, -.165, .058); foil.lineTo(-.165, .050); foil.bezierCurveTo(-.11, -.004, -.05, -.026, .03, -.022); foil.bezierCurveTo(.10, -.02, .15, -.015, .155, 0);
  const wg = new THREE.ExtrudeGeometry(foil, { depth: 1.78, bevelEnabled: false, curveSegments: 14, steps: 40 }); wg.translate(0, 0, -.89);
  { const p = wg.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getZ(i)) / .89; p.setY(i, p.getY(i) - .035 * k ** 3); p.setX(i, p.getX(i) - .05 * k * k); } }
  const fg = toCreasedNormals(wg, .7), high = new THREE.Group(), twin = new THREE.Group(), low = new THREE.Group(); parts.wing.add(high, twin, low); parts.wings = [high, twin, low]; mesh(fg, M.carbon, high, 'wing');
  const gur = mesh(new THREE.BoxGeometry(.006, .014, 1.50), M.gold, high, 'wing'); gur.position.set(-.185, .054, 0);
  for (const s of [1, -1]) { const e = new THREE.Shape(); e.moveTo(.13, .03); e.lineTo(-.22, .07); e.quadraticCurveTo(-.245, .0, -.215, -.10); e.lineTo(-.02, -.10); e.quadraticCurveTo(.10, -.07, .13, .03); const g = new THREE.ExtrudeGeometry(e, { depth: .008, bevelEnabled: true, bevelSize: .003, bevelThickness: .002, bevelSegments: 1 }); g.translate(-.02, -.01, .89 * s - .004); mesh(g, M.paint, high, 'wing'); }
  // secondo profilo e versione bassa
  const f2 = mesh(fg, M.carbon, twin, 'wing'); f2.scale.set(.52, .8, .985); f2.position.set(-.135, .125, 0); f2.rotation.z = -.22;
  for (const s of [1, -1]) { const e = new THREE.Shape(); e.moveTo(.04, .03); e.lineTo(-.03, .175); e.lineTo(-.29, .205); e.lineTo(-.245, .04); const g = new THREE.ExtrudeGeometry(e, { depth: .008, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 1 }); g.translate(0, 0, .885 * s - .004); mesh(g, M.paint, twin, 'wing'); }
  const f3 = mesh(fg, M.carbon, low, 'wing'); f3.scale.set(1.05, 1, .84); f3.position.set(-.02, -.165, 0); f3.rotation.z = -.05; const g3 = mesh(new THREE.BoxGeometry(.006, .012, 1.3), M.gold, low, 'wing'); g3.position.set(-.21, -.10, 0);
  for (const z of [-.42, 0, .42]) mesh(new RoundedBoxGeometry(.14, .13, .016, 2, .006), M.gloss, low, 'wing').position.set(.02, -.235, z);
  // collo di cigno: base sulla coda, punta sull'ala
  parts.struts = [1, -1].map(s => { const f = new THREE.Shape(); f.moveTo(.13, -.30); f.bezierCurveTo(.12, -.12, .20, .06, .10, .075); f.bezierCurveTo(.05, .08, .03, .05, .04, .012); f.lineTo(.075, .012); f.bezierCurveTo(.10, .02, .02, -.14, -.05, -.30); const g = new THREE.ExtrudeGeometry(f, { depth: .012, bevelEnabled: true, bevelSize: .002, bevelThickness: .002, bevelSegments: 1, curveSegments: 16 }); g.translate(0, 0, .43 * s - .006); const o = mesh(g, M.gloss, root, 'wing'); o.position.set(-2.13, 1.17, 0); return o; });

  // ---- vano bagagli anteriore
  const tub = (x0, x1, y0, y1, z, m) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z * 2); const o = mesh(g, m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); return o; };
  if (Z.fe) { tub(-1.93, -.80, .50, .54, .50, M.carpet).castShadow = false; tub(-.84, -.80, .50, .86, .56, M.black); for (const s of [1, -1]) mesh(new THREE.BoxGeometry(1.12, .32, .02), M.carpet).position.set(-1.37, .68, .50 * s); tub(1.19, 1.24, .30, .70, .44, M.black); }
  else { const ft = tub(1.24, 1.93, .24, .56, .40, M.carpet); ft.castShadow = false; tub(1.19, 1.24, .5, .70, .44, M.black); }
  const shelf = new THREE.Shape(); shelf.moveTo(1.18, -.50); shelf.lineTo(2.02, -.40); shelf.lineTo(2.02, .40); shelf.lineTo(1.18, .50); const hl = new THREE.Path(); hl.moveTo(1.25, -.39); hl.lineTo(1.92, -.33); hl.lineTo(1.92, .33); hl.lineTo(1.25, .39); shelf.holes.push(hl);
  const sh = new THREE.ExtrudeGeometry(shelf, { depth: .02, bevelEnabled: false }); sh.rotateX(Math.PI / 2); { const p = sh.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + .635 - (p.getX(i) - 1.18) * .19); sh.computeVertexNormals(); } mesh(sh, M.black);

  // ---- accessori del modello
  if (Z.fin) { const f = new THREE.Shape(); f.moveTo(-.62, 1.215); f.quadraticCurveTo(-.95, 1.29, -1.45, 1.33); f.lineTo(-2.13, 1.36); f.lineTo(-2.10, .93); f.lineTo(-1.60, .96); f.lineTo(-1.0, 1.12); const g = new THREE.ExtrudeGeometry(f, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, -.006); mesh(g, M.carbon, de, 'deck'); mesh(new THREE.BoxGeometry(.5, .012, .022), M.gold, de, 'deck').position.set(-1.86, 1.348, 0); }
  if (open) { for (const s of [1, -1]) { mesh(sweep([[-.60, .90, .20 * s, .035, .035], [-.60, 1.045, .24 * s, .035, .035], [-.60, 1.085, .385 * s, .038, .038], [-.60, 1.045, .53 * s, .035, .035], [-.60, .90, .57 * s, .035, .035]], 40, 14, 2), M.goldDS); mesh(new RoundedBoxGeometry(.02, .10, .22, 2, .008), M.mesh).position.set(-.605, 1.0, .385 * s); } const top = []; for (const v of [.02, .16, .30, .42, .50, .62, .80, 1, .80, .62, .50, .42, .30, .16, .02]) { const q = cab.at(v < .38 ? .13 + v * .5 : .318, v < .38 ? .44 : v); top.push([q[0], q[1], (top.length > 7 ? -1 : 1) * q[2], .032, .026]); } mesh(sweep(top.slice(3, 12), 70, 10), M.gloss); }
  if (Z.rally) {
    const T2 = clip(hull.grid(lite ? 100 : 260, lite ? 44 : 110), q => q.p[1] < .17 ? 1 : -1), arch = and(or(S(circle(AX.f, .37, .475)), S(circle(AX.r, .385, .50))), q => .72 - q.p[2]); mesh(toGeo(clip(clip(T2, arch), not(wheel)), { off: .016, rim: .024 }), M.blackDS);
    const lamp = (x, y, z, k) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); root.add(g); const a = mesh(lathe([[-.07, .02], [-.05, .062], [.0, .078], [.012, .078], [.012, .070], [.002, .068]], 32), M.gloss, g); a.rotation.y = Math.PI / 2; const b = mesh(lathe([[.012, 0], [.010, .03], [.004, .055], [.0, .068]], 32), M.lens, g); b.rotation.y = Math.PI / 2; const c = mesh(lathe([[.012, .068], [.018, .072], [.012, .077]], 32), M.goldDS, g); c.rotation.y = Math.PI / 2; };
    for (const z of [-.33, -.11, .11, .33]) lamp(.17, 1.325 - Math.abs(z) * .05, z, .95); mesh(sweep([[.10, 1.20, -.47, .025, .025], [.13, 1.268, -.44, .025, .025], [.13, 1.275, 0, .025, .025], [.13, 1.268, .44, .025, .025], [.10, 1.20, .47, .025, .025]], 30, 10, 2), M.gloss);
    for (const s of [1, -1]) mesh(sweep([[-.02, 1.20, .44 * s, .025, .025], [-.06, 1.30, .43 * s, .025, .025], [-.50, 1.305, .42 * s, .025, .025], [-.90, 1.29, .39 * s, .025, .025], [-.94, 1.15, .38 * s, .025, .025]], 40, 10, 2), M.gloss); for (const x of [-.12, -.34, -.56, -.78]) { const b = mesh(new THREE.CylinderGeometry(.011, .011, .84, 10), M.gloss); b.rotation.x = Math.PI / 2; b.position.set(x, 1.30, 0); }
    { const t = mesh(lathe([[-.11, .20], [-.12, .25], [-.10, .335], [-.06, .352], [.06, .352], [.10, .335], [.12, .25], [.11, .20], [.04, .19], [-.04, .19], [-.11, .20]], lite ? 24 : 48), M.rubber); t.rotation.x = Math.PI / 2; t.scale.setScalar(.88); t.position.set(-.45, 1.405, 0); const r2 = mesh(lathe([[.05, 0], [.05, .06], [.03, .16], [.07, .195], [-.07, .195]], 32), M.goldDS); r2.rotation.x = -Math.PI / 2; r2.scale.setScalar(.88); r2.position.set(-.45, 1.405, 0); mesh(new THREE.BoxGeometry(.72, .010, .05), M.leatherDark).position.set(-.45, 1.515, 0); }
    const sk = new THREE.Shape(); sk.moveTo(2.33, .30); sk.lineTo(2.10, .10); sk.lineTo(1.75, .07); sk.lineTo(1.75, .10); sk.lineTo(2.08, .13); sk.lineTo(2.30, .33); const g = new THREE.ExtrudeGeometry(sk, { depth: .84, bevelEnabled: false }); g.translate(0, 0, -.42); mesh(g, M.steel);
    for (const s of [1, -1]) { mesh(new RoundedBoxGeometry(.012, .26, .30, 2, .004), M.blackDS).position.set(-1.845, .21, .87 * s); const h = mesh(new THREE.TorusGeometry(.034, .010, 10, 24), M.tail); h.position.set(2.325, .30, .30 * s); h.rotation.y = Math.PI / 2; }
  }
  if (brake) mesh(sweep([[-1.90, 1.075, -.36, .10, .016], [-1.97, 1.088, 0, .13, .018], [-1.90, 1.075, .36, .10, .016]], 30, 12, 3), M.carbon, de, 'deck');
  const Wf = warpOf(Z.w); parts.warp = Wf; parts.lampPos = parts.lamps.map(l => new THREE.Vector3(...Wf(l.position.x, l.position.y, l.position.z))); parts.wingP = Wf(-2.13, 1.17, 0); parts.exP = parts.ex.map(p => Wf(...p));
  if (Object.keys(Z.w).length) warpTree(root, Wf, [parts.hood, parts.deck, parts.wing, parts.doors.R, parts.doors.L, ...parts.struts, ...parts.mirrors]);
  return parts;
}
