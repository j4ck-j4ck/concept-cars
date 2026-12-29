// Ruote: tre disegni forgiati, disco, pinza
import * as THREE from 'three';
import { lathe } from './surface.js';
import { AX } from './body.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, tex } from './materials.js';
import { plate, around, bar, smin, round } from './sculpt.js';

export const DESIGNS = ['Dieci razze', 'Turbina', 'Intrecciato', 'Stella', 'Raggi fini', 'Petali', 'Aerodisco', 'Reticolo', 'Rally'];
const NS = [5, 9, 10, 5, 24, 8, 10, 18, 6], CONC = [.060, .050, .066, .052, .058, .040, .018, .050, .030], NV = [58, 42, 38, 62, 18, 46, 40, 26, 56];

// Faccia forgiata di un cerchio: razze, mozzo e bordo fusi in un'unica superficie concava con raccordi
function rimFace(kind, R, F) {
  const n = NS[kind], a0 = Math.PI * 2 / n, hub = .052, conc = CONC[kind]; let sp, z, win = false; const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  const face = r => F - conc * (1 - Math.min(1, r / (R - .010)) ** 1.9);
  if (kind === 0) { // cinque razze sdoppiate, con scarico centrale e spigolo tornito
    const b = bar(.040, .0135, R + .004, .0655, .0125, .0090), w = bar(.03, 0, .064, 0, .022, .019); sp = (x, y) => smin(b(x, Math.abs(y)), w(x, y), .012); z = (x, y, d) => { const r = Math.hypot(x, y), q = b(x, Math.abs(y)), rib = Math.max(0, Math.min(1, (r - .075) / .03)) * Math.max(0, Math.min(1, (R - .024 - r) / .02)), core = Math.min(1, Math.max(0, (-q - .0042) / .0022)); return face(r) + round(d, .0045, .0038) - .0042 * core * rib; };
  } else if (kind === 1) { // turbina: pale ritorte, un lato affonda
    const c = [], w = r => .108 * Math.max(0, (r - .045) / (R - .045)) ** 1.45; for (let k = 0; k < 9; k++) { const r = .045 + (R + .004 - .045) * k / 8, a = w(r) / Math.max(r, .06); c.push([r * Math.cos(a), r * Math.sin(a), .0118 + .0085 * (k / 8)]); } const segs = c.slice(1).map((p, k) => bar(c[k][0], c[k][1], p[0], p[1], c[k][2], p[2])); sp = (x, y) => Math.min(...segs.map(f => f(x, y))); z = (x, y, d) => { const r = Math.hypot(x, y), a = w(r) / Math.max(r, .06), th = Math.atan2(y, x); { let b = 9, bk = 0; for (const k of [-1, 0, 1]) { const m = sp(r * Math.cos(th + k * a0), r * Math.sin(th + k * a0)); if (m < b) { b = m; bk = k; } } x = r * Math.cos(th + bk * a0); y = r * Math.sin(th + bk * a0); } const side = (y * Math.cos(a) - x * Math.sin(a)) / .018, k = Math.max(0, Math.min(1, (r - .07) / .04)) * Math.max(0, Math.min(1, (R - .016 - r) / .03)); return face(r) + round(d, .0050, .0046) - .0085 * k * Math.max(-.4, Math.min(1, side)); };
  } else if (kind === 3) { // stella: cinque razze larghe, aperte al centro, con nervature ai lati
    const b = bar(.040, 0, R + .004, 0, .030, .047), o = bar(.128, 0, R - .034, 0, .0055, .0200); sp = (x, y) => Math.max(b(x, y), -o(x, y)); z = (x, y, d) => { const r = Math.hypot(x, y), k = cl((r - .06) / .03, 0, 1) * cl((R - .03 - r) / .02, 0, 1), e = Math.min(1, Math.max(0, (d - .0065) / .003)); return face(r) + round(d, .0060, .0055) - .0032 * e * k; };
  } else if (kind === 4) { // raggi fini, incrociati appena verso il bordo
    const b = bar(.044, 0, R + .004, 0, .0046, .0034); sp = b; z = (x, y, d) => face(Math.hypot(x, y)) + round(d, .0040, .0036);
  } else if (kind === 5) { // petali: disco pieno con finestre a goccia
    win = true; const b = bar(.108, 0, R - .062, 0, .0110, .0350); sp = b; z = (x, y, d) => { const r = Math.hypot(x, y), a = Math.atan2(y, x), t = Math.abs(((a / a0 + .5) % 1 + 1) % 1 - .0), q = Math.min(t, 1 - t) * a0 * r; return face(r) + round(d, .0085, .0080) + .0022 * Math.exp(-((q / .006) ** 2)) * cl((r - .07) / .03, 0, 1) * cl((R - .03 - r) / .02, 0, 1); };
  } else if (kind === 6) { // aerodisco: quasi chiuso, feritoie inclinate e scalini radiali
    win = true; sp = bar(.138, -.012, R - .034, .026, .0048, .0088); z = (x, y, d) => { const r = Math.hypot(x, y), a = Math.atan2(y, x) - (r - .1) * .7, t = ((a / a0 + .5) % 1 + 1) % 1, k = cl((r - .075) / .02, 0, 1) * cl((R - .024 - r) / .012, 0, 1); return face(r) + round(d, .0045, .0042) - .0070 * k * t ** 1.3 * cl((1 - t) / .07, 0, 1) - .0025 * cl(1 - Math.abs(r - .072) / .0025, 0, 1); };
  } else if (kind === 7) { // reticolo: raggi che si incrociano due volte
    const e = R + .004, u = bar(.040, 0, e * Math.cos(a0), e * Math.sin(a0), .0046, .0040); sp = (x, y) => smin(u(x, y), u(x, -y), .006); z = (x, y, d) => face(Math.hypot(x, y)) + round(d, .0042, .0038);
  } else if (kind === 8) { // rally: sei razze massicce con fori
    const b = bar(.040, 0, R + .004, 0, .036, .0235), h1 = bar(.108, 0, .116, 0, .0095, .0095), h2 = bar(.165, 0, .172, 0, .0072, .0072); sp = (x, y) => Math.max(b(x, y), -h1(x, y), -h2(x, y)); z = (x, y, d) => face(Math.hypot(x, y)) + round(d, .0100, .0090);
  } else { // intrecciato: gambo che si apre a Y e raggiunge le razze vicine
    const h = Math.tan(a0 / 2), m = .118, st = bar(.040, 0, m, 0, .0100, .0088), y1 = bar(m, 0, (R + .004) * Math.cos(a0 / 2), (R + .004) * Math.sin(a0 / 2), .0086, .0072); sp = (x, y) => smin(st(x, y), y1(x, Math.abs(y)), .010); z = (x, y, d) => face(Math.hypot(x, y)) + round(d, .0062, .0052);
  }
  const sector = (x, y) => { let a = Math.atan2(y, x), r = Math.hypot(x, y), m = 1; if (kind === 1) { for (const k of [-1, 0, 1]) m = Math.min(m, sp(r * Math.cos(a + k * a0), r * Math.sin(a + k * a0))); return m; } m = sp(x, y); for (const k of [-1, 1]) m = Math.min(m, sp(r * Math.cos(a + k * a0), r * Math.sin(a + k * a0))); return m; };
  const f = (x, y) => { const r = Math.hypot(x, y); if (win) return Math.min(-sector(x, y), R - .0125 - r, r - hub); return smin(smin(sector(x, y), R - .0125 - r, kind === 4 || kind === 7 ? .008 : .020), r - hub, .016); };
  const nu = 62, nv = NV[kind], pts = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const r = .017 + (R - .017) * i / nu, a = (j / nv - .5) * a0; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  const g = plate(pts, nu, nv, f, z, .030, -.0025, 1); return { face: around(g.face, n), side: around(g.side, n) };
}

const letters = canvas(1024, 1024, (c, W) => { c.clearRect(0, 0, W, W); c.fillStyle = '#b9b9b4'; c.textAlign = 'center'; c.textBaseline = 'middle'; const ring = (t, a0, px, r, sp) => { c.font = `900 ${px}px "Red Hat Display",system-ui,sans-serif`; [...t].forEach((q, i) => { c.save(); c.translate(W / 2, W / 2); c.rotate(a0 + (i - (t.length - 1) / 2) * sp); c.translate(0, -r); c.fillText(q, 0, 0); c.restore(); }); }; for (const a of [0, Math.PI]) ring('AUREA CORSA', a, 46, 452, .098); c.globalAlpha = .55; for (const a of [Math.PI / 2, -Math.PI / 2]) ring('325/30 ZR21', a, 25, 452, .052); c.lineWidth = 2.5; c.strokeStyle = '#8a8a86'; for (const r of [482, 421]) { c.beginPath(); c.arc(W / 2, W / 2, r, 0, 7); c.stroke(); } });
const treadC = canvas(256, 256, (c, W) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, W); c.strokeStyle = '#000'; c.lineWidth = 13; for (const s of [0, 1]) for (let k = -1; k < 3; k++) { c.beginPath(); c.moveTo(k * 128 + s * 64, s ? 256 : 0); c.quadraticCurveTo(k * 128 + s * 64 + 60, s ? 200 : 56, k * 128 + s * 64 + 84, s ? 150 : 106); c.stroke(); } });

export function buildWheels(M, root) {
  const wheels = [], letT = tex(letters), trT = tex(treadC, 34, 1, false), txt = new THREE.MeshStandardMaterial({ map: letT, transparent: true, roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), tread = M.rubber.clone(); tread.bumpMap = trT; tread.bumpScale = 6; M.tread = tread; M.letters = txt;
  for (const [x, R, W, z, front] of [[AX.f, AX.rf, .255, .835, 1], [AX.r, AX.rr, .325, .835, 0]]) {
    const h = W / 2, r = R - .073, faces = [], faceOf = k => faces[k] ||= rimFace(k, r - .004, h - .012); // ogni disegno si costruisce solo quando serve
    // spalla e battistrada separati, canale a gradino, disco autoventilato
    const G = {
      wall: lathe([[-h + .012, r - .004], [-h - .003, r + .016], [-h - .006, r + .040], [-h + .006, R - .020], [-h + .016, R - .0095], [-h + .024, R - .0045]], 110), wallO: lathe([[h - .024, R - .0045], [h - .016, R - .0095], [h - .006, R - .020], [h + .0055, r + .046], [h + .0065, r + .040], [h + .0045, r + .024], [h + .0050, r + .020], [h + .0015, r + .010], [h - .004, r + .003], [h - .012, r - .004]], 128),
      tread: lathe([[-h + .024, R - .0045], [-h * .62, R - .0004], [-h * .60, R - .007], [-h * .54, R - .007], [-h * .52, R], [-h * .10, R], [-h * .08, R - .007], [h * .02, R - .007], [h * .04, R], [h * .46, R], [h * .48, R - .007], [h * .54, R - .007], [h * .56, R - .0004], [h - .024, R - .0045]], 128),
      barrel: lathe([[-h + .006, r + .006], [-h + .003, r - .002], [-h + .012, r - .010], [-h + .040, r - .013], [-h + .060, r - .026], [h - .075, r - .030], [h - .045, r - .020], [h - .020, r - .0145]], 128), lip: lathe([[h - .024, r - .0175], [h - .012, r - .0150], [h - .0085, r - .0130], [h - .0075, r - .0085], [h - .0040, r - .0060], [h - .0002, r - .0050], [h + .0022, r - .0020], [h + .0024, r + .0020], [h + .0005, r + .0046], [h - .008, r + .0055]], 128),
      txt: lathe([[h - .0078, R - .0180], [h - .0012, R - .0245], [h + .0064, r + .0460], [h + .0074, r + .0400], [h + .0058, r + .0250]], 96), nut: lathe([[h - .092, .0330], [h - .060, .0325], [h - .0560, .0305], [h - .0560, .0245], [h - .0520, .0228], [h - .0445, .0222], [h - .0425, .0200], [h - .0425, .0145], [h - .0470, .0130], [h - .0475, 0]], 6), ringN: lathe([[h - .092, .0400], [h - .0635, .0395], [h - .0615, .0375], [h - .0625, .0335]], 48),
    };
    G.line = lathe([[h + .0050, r + .0445], [h + .0071, r + .0415], [h + .0076, r + .0380], [h + .0060, r + .0320], [h + .0048, r + .0290]], 128);
    { const u = G.txt.attributes.uv, p = G.txt.attributes.position, k = (R - .012); for (let i = 0; i < u.count; i++) { const q = Math.hypot(p.getX(i), p.getY(i)), m = .395 + (q - r - .025) / (R - .018 - r - .025) * .085; u.setXY(i, .5 + p.getX(i) / q * m, .5 + p.getY(i) / q * m); } }
    const dz = h - .128, dr = r - .052;
    G.disc = lathe([[dz + .0165, .098], [dz + .0165, dr - .003], [dz + .0140, dr], [dz + .0050, dr], [dz + .0045, .11], [dz - .0045, .11], [dz - .0050, dr], [dz - .0140, dr], [dz - .0165, dr - .003], [dz - .0165, .098]], 110); G.hat = lathe([[dz - .05, .098], [dz + .0170, .098], [dz + .0200, .094], [dz + .0330, .070], [dz + .0350, .064], [dz + .0350, 0]], 60);
    { const v = []; for (let k = 0; k < 48; k++) { const q = new THREE.BoxGeometry(dr - .118, .0035, .0092); q.translate((dr + .112) / 2 - .002, 0, dz); q.rotateZ(k * Math.PI / 24); v.push(q); } G.vanes = mergeGeometries(v); const s2 = []; for (let k = 0; k < 8; k++) { const q = new THREE.PlaneGeometry(dr - .135, .0028, 8, 1), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getX(i) / (dr - .135) + .5; p.setXYZ(i, .117 + t * (dr - .135), p.getY(i) + Math.sin(t * 2.1) * .030, dz + .0168); } q.rotateZ(k * Math.PI / 4); s2.push(q); } G.slots = mergeGeometries(s2); }
    const cs = new THREE.Shape(), a1 = .56, ro = dr + .018, ri = dr - .066; cs.absarc(0, 0, ro, -a1, a1, false); cs.lineTo(Math.cos(a1 - .10) * ri, Math.sin(a1 - .10) * ri); cs.absarc(0, 0, ri, a1 - .10, -a1 + .10, true); cs.closePath(); G.cal = new THREE.ExtrudeGeometry(cs, { depth: .070, bevelEnabled: true, bevelSize: .007, bevelThickness: .009, bevelSegments: 5, curveSegments: 26 });
    const calT = tex(canvas(512, 128, (c, w, q) => { c.clearRect(0, 0, w, q); c.fillStyle = '#f4efe4'; c.font = 'italic 900 84px "Red Hat Display",system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AUREA', w / 2, q / 2); })), calM = new THREE.MeshStandardMaterial({ map: calT, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }); M['calT' + front] = calM;
    G.calT = new THREE.PlaneGeometry(.12, .030, 24, 1); { const p = G.calT.attributes.position; for (let i = 0; i < p.count; i++) { const a = -p.getX(i) / (dr - .02), q = dr - .024 + p.getY(i); p.setXY(i, Math.cos(a) * q, Math.sin(a) * q); } G.calT.computeVertexNormals(); }
    for (const s of [1, -1]) {
      const hub = new THREE.Group(); hub.position.set(x, R, z * s); if (s < 0) hub.rotation.y = Math.PI; root.add(hub); const act = 'wheel' + (front ? 'F' : 'R') + (s > 0 ? 'R' : 'L');
      const slide = new THREE.Group(), spin = new THREE.Group(); hub.add(slide); slide.add(spin); const m = (g, mt, par, tag = act) => { const o = new THREE.Mesh(g, mt); o.castShadow = o.receiveShadow = true; o.userData.act = tag; par.add(o); return o; };
      m(G.wall, M.rubber, spin); m(G.wallO, M.rubber, spin); m(G.tread, tread, spin); m(G.txt, txt, spin).castShadow = false; m(G.barrel, M.rimIn, spin); m(G.lip, M.lip, spin); m(G.line, M.line, spin).castShadow = false;
      const sets = [], rim = k => { if (!sets[k]) { const q = faceOf(k), g = sets[k] = new THREE.Group(); spin.add(g); m(q.face, M.rim, g); m(q.side, M.rimIn, g); if (k === 2 || k === 6 || k === 8) { const N = k === 2 ? 30 : 24, bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0030, .0032, .005, 6).rotateX(Math.PI / 2), M.steel, N), mt = new THREE.Matrix4(); for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI * 2; mt.makeTranslation(Math.cos(a) * (r - .0195), Math.sin(a) * (r - .0195), h - .0135); bolts.setMatrixAt(i, mt); } g.add(bolts); } } sets.forEach((g, i) => g.visible = i === k); };
      m(G.ringN, M.rimIn, spin); m(G.nut, M.nut, spin); { const v = m(new THREE.CylinderGeometry(.0028, .0034, .026, 12), M.rubber, spin); v.position.set((r - .034), 0, h - .030); v.rotation.set(Math.PI / 2, 0, .0); v.rotation.z = -.35; const cp = m(new THREE.CylinderGeometry(.0034, .0034, .006, 12), M.steel, v); cp.position.y = .013; }
      const disc = new THREE.Group(); hub.add(disc); m(G.disc, M.disc, disc); m(G.vanes, M.dark, disc); m(G.slots, M.void, disc); m(G.hat, M.dark, disc);
      const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.0034, 10), M.void, 144), mt = new THREE.Matrix4(); for (let i = 0; i < 144; i++) { const a = Math.floor(i / 6) / 24 * Math.PI * 2 + (i % 6) * .085, q = .112 + (i % 6) * (dr - .126) / 5.2; mt.makeTranslation(Math.cos(a) * q, Math.sin(a) * q, dz + .0169); dots.setMatrixAt(i, mt); } disc.add(dots);
      const hb = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0042, .0042, .006, 6).rotateX(Math.PI / 2), M.steel, 10); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; mt.makeTranslation(Math.cos(a) * .086, Math.sin(a) * .086, dz + .0265); hb.setMatrixAt(i, mt); } disc.add(hb);
      const cal = new THREE.Group(); hub.add(cal); cal.rotation.z = front === (s > 0 ? 1 : 0) ? Math.PI - .25 : .25; m(G.cal, M.caliper, cal).position.z = dz - .030; const ct = m(G.calT, calM, cal); ct.position.z = dz + .0495;
      for (const a of [-.40, -.14, .14, .40]) { const b = m(new THREE.CylinderGeometry(.010, .011, .006, 20), M.caliper, cal); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * (dr - .052), Math.sin(a) * (dr - .052), dz + .050); const c = m(new THREE.CylinderGeometry(.0045, .0045, .004, 6), M.steel, cal); c.rotation.x = Math.PI / 2; c.position.set(Math.cos(a) * (dr + .008), Math.sin(a) * (dr + .008), dz + .050); }
      const ax = m(new THREE.CylinderGeometry(.03, .03, .25, 20), M.dark, hub); ax.rotation.x = Math.PI / 2; ax.position.z = -.05; wheels.push({ hub, slide, spin, disc, cal, rim, act, s, front });
    }
  }
  return wheels;
}

export function buildEngine(M, root) {
  const g = new THREE.Group(); root.add(g); const m = (geo, mt, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; o.userData.act = 'deck'; g.add(o); return o; };
  const box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (r, l, n = 20) => new THREE.CylinderGeometry(r, r, l, n);
  m(box(1.15, .02, 1.0), M.black, -1.36, .34, 0); m(box(.03, .75, 1.3), M.black, -.77, .55, 0);
  for (const s of [1, -1]) m(box(1.15, .42, .02), M.black, -1.36, .55, .53 * s);
  m(box(.62, .26, .34), M.dark, -1.28, .50, 0);
  for (const s of [1, -1]) {
    m(box(.60, .15, .17), M.dark, -1.28, .64, .19 * s, .62 * s); m(box(.56, .035, .13), M.gold, -1.28, .715, .245 * s, .62 * s);
    for (let i = 0; i < 4; i++) { const x = -1.07 - i * .14; const c = new THREE.CatmullRomCurve3([[x, .80, .05 * s], [x, .84, .13 * s], [x, .78, .19 * s], [x, .70, .17 * s]].map(p => new THREE.Vector3(...p))); m(new THREE.TubeGeometry(c, 16, .022, 12), M.steel, 0, 0, 0); for (let k = -2; k < 3; k++) m(box(.10, .006, .008), M.dark, x, .737, (.245 + k * .021) * s, .62 * s); }
    m(cyl(.085, .10), M.steel, -1.70, .58, .27 * s, 0, 0, Math.PI / 2); m(cyl(.05, .13), M.gold, -1.70, .58, .27 * s, 0, 0, Math.PI / 2);
    const t = new THREE.CatmullRomCurve3([[-1.66, .66, .27 * s], [-1.62, .76, .22 * s], [-1.60, .79, .10 * s]].map(p => new THREE.Vector3(...p))); m(new THREE.TubeGeometry(t, 16, .032, 14), M.carbon, 0, 0, 0);
    m(cyl(.014, .98, 10), M.gold, -1.34, .80, .27 * s, 0, .30 * s, Math.PI / 2);
  }
  m(new THREE.CapsuleGeometry(.075, .50, 8, 24), M.carbon, -1.30, .805, 0, 0, 0, Math.PI / 2); m(box(.40, .006, .045), M.gold, -1.28, .882, 0);
  return g;
}
