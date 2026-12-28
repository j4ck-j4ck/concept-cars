// Abitacolo: plancia, sedili, volante, cielo stellato
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { sweep, lathe } from './surface.js';
import { buildSteering } from './steering.js';
import { Screens } from './screens.js';

export function buildInterior(M, root, cab) {
  const g = new THREE.Group(), out = { group: g }; root.add(g);
  const m = (geo, mt, x = 0, y = 0, z = 0, par = g, act) => { const o = new THREE.Mesh(geo, mt); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; if (act) o.userData.act = act; par.add(o); return o; };
  const rb = (a, b, c, r = .012, n = 3) => new RoundedBoxGeometry(a, b, c, n, r);
  // pavimento e paratie
  out.rug = m(new THREE.BoxGeometry(1.62, .02, 1.52), M.rug, .10, .165, 0);
  for (const s of [1, -1]) { m(rb(1.12, .10, .10, .02), M.leatherDark, .13, .19, .80 * s); m(rb(1.10, .008, .05, .003), M.goldDS, .13, .243, .81 * s); }
  m(rb(.05, .62, 1.40, .02), M.leatherDark, -.69, .46, 0); m(rb(.22, .05, 1.30, .02), M.quilt, -.60, .80, 0);
  out.wall = m(new THREE.BoxGeometry(.03, .62, 1.6), M.black, .93, .45, 0);
  // plancia avvolgente
  const dash = (pts, mt, z = .765, n = 40) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p); const e = new THREE.ExtrudeGeometry(s, { depth: z * 2, steps: n, bevelEnabled: false, curveSegments: 10 }); e.translate(0, 0, -z); const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getZ(i)) / .765; p.setX(i, p.getX(i) - .13 * k ** 3); } return m(toCreasedNormals(e, .6), mt); };
  dash([[.99, .755], [.80, .80, .66, .79], [.55, .785, .545, .745], [.545, .715, .585, .705], [.62, .70], [.99, .70]], M.leatherDark);
  dash([[.99, .70], [.605, .70], [.585, .65], [.61, .60], [.99, .60]], M.wood);
  dash([[.60, .7035], [.578, .700], [.578, .696], [.60, .696]], M.goldDS);
  dash([[.61, .604], [.588, .601], [.588, .596], [.61, .596]], M.ambient);
  dash([[.99, .60], [.62, .60], [.555, .59, .56, .55], [.57, .48, .66, .42], [.99, .36]], M.leather);
  for (const z of [-.60, .60, -.075, .075]) { const o = m(lathe([[0, 0], [.008, .008], [.004, .030], [.014, .034], [.012, .039], [-.03, .039]], 36), M.goldDS, .572 - .13 * (Math.abs(z) / .765) ** 3, .652, z); o.rotation.y = -Math.PI / 2; for (let k = -2; k < 3; k++) { const b = m(new THREE.BoxGeometry(.003, .004, .056), M.gloss, 0, k * .0115, 0, o); b.rotation.y = Math.PI / 2; } }
  // tunnel centrale
  m(sweep([[.62, .53, 0, .24, .16], [.40, .47, 0, .25, .17], [.05, .40, 0, .25, .20], [-.40, .42, 0, .25, .24], [-.64, .44, 0, .25, .24]], 40, 28, 5), M.leather);
  m(sweep([[.50, .592, 0, .17, .012], [.38, .552, 0, .18, .012], [.05, .501, 0, .18, .012], [-.08, .513, 0, .17, .012]], 30, 20, 6), M.wood);
  for (const s of [1, -1]) m(sweep([[.52, .600, .092 * s, .005, .008], [.38, .557, .097 * s, .005, .008], [.05, .506, .097 * s, .005, .008], [-.10, .520, .092 * s, .005, .008]], 30, 8), M.goldDS);
  m(sweep([[-.10, .555, 0, .20, .05], [-.30, .57, 0, .21, .06], [-.52, .575, 0, .20, .05]], 20, 24, 4), M.quilt);
  const cry = m(new THREE.IcosahedronGeometry(.026, 0), new THREE.MeshPhysicalMaterial({ color: '#f1e3c4', roughness: .05, metalness: .2, clearcoat: 1, emissive: '#ffb35c', emissiveIntensity: .25, flatShading: true }), .16, .562, .035); m(new THREE.CylinderGeometry(.012, .018, .04, 24), M.gold, .16, .53, .035); out.crystal = cry;
  const st = m(lathe([[0, 0], [.004, .016], [0, .019], [.006, .021], [.004, .025], [-.02, .025]], 40), M.gold, .30, .548, -.035, g, 'start'); st.rotation.set(-Math.PI / 2, 0, 0); st.rotateX(.0); st.rotation.y = 0; const sl = m(new THREE.CircleGeometry(.0125, 32), new THREE.MeshBasicMaterial({ color: '#7a1510', toneMapped: false }), 0, 0, .0052, st, 'start'); out.startLamp = sl.material; out.startBtn = st;
  for (const s of [1, -1]) m(lathe([[-.05, 0], [-.05, .033], [.002, .036], [.004, .041], [-.004, .043]], 36), M.goldDS, .045, .512, .047 * s).rotation.x = -Math.PI / 2;
  // sedili
  for (const s of [1, -1]) {
    const S = new THREE.Group(); S.position.z = .385 * s; g.add(S); const q = (a, mt, n = 30, r = 28, p = 3) => m(sweep(a, n, r, p), mt, 0, 0, 0, S, 'seat');
    q([[.235, .305, 0, .42, .06], [.20, .335, 0, .46, .13], [0, .305, 0, .48, .15], [-.22, .275, 0, .46, .15], [-.30, .28, 0, .40, .08]], M.leather);
    q([[.225, .36, 0, .27, .05], [.18, .392, 0, .31, .06], [0, .372, 0, .32, .06], [-.21, .345, 0, .30, .05]], M.quilt, 30, 28, 4);
    for (const k of [1, -1]) { q([[.20, .345, .205 * k, .06, .06], [.10, .385, .215 * k, .085, .10], [-.10, .375, .22 * k, .085, .11], [-.26, .36, .205 * k, .06, .07]], M.leather, 24, 18, 2.4); q([[-.24, .40, .19 * k, .07, .07], [-.29, .52, .205 * k, .095, .13], [-.355, .70, .20 * k, .085, .12], [-.41, .84, .155 * k, .05, .06]], M.leather, 26, 18, 2.4); }
    q([[-.255, .29, 0, .36, .08], [-.30, .40, 0, .44, .12], [-.36, .62, 0, .46, .12], [-.42, .82, 0, .38, .10], [-.445, .895, 0, .26, .06]], M.leather);
    q([[-.215, .36, 0, .27, .04], [-.245, .46, 0, .30, .05], [-.302, .64, 0, .31, .05], [-.362, .80, 0, .26, .04], [-.385, .85, 0, .20, .02]], M.quilt, 30, 28, 4);
    q([[-.41, .885, 0, .17, .05], [-.42, .93, 0, .24, .085], [-.435, .99, 0, .245, .085], [-.445, 1.035, 0, .18, .04]], M.leather); q([[-.355, .895, 0, .17, .03], [-.36, .93, 0, .215, .065], [-.375, .975, 0, .20, .055], [-.385, 1.0, 0, .15, .02]], M.quilt, 20, 24, 3);
    q([[-.31, .26, 0, .38, .05], [-.375, .46, 0, .47, .06], [-.45, .75, 0, .42, .06], [-.485, .90, 0, .28, .03]], M.carbon);
    q([[-.366, .853, 0, .17, .006], [-.372, .858, 0, .17, .006], [-.378, .864, 0, .17, .006]], M.goldDS, 6, 12);
  }
  // volante a fondo piatto
  const sw = new THREE.Group(); sw.position.set(.285, .675, -.385); sw.rotation.set(0, -Math.PI / 2, 0); sw.rotateX(-.36); g.add(sw); const wh = new THREE.Group(); sw.add(wh); out.steer = wh;
  out.wheel = buildSteering(M, wh);
  const col = m(new THREE.CylinderGeometry(.028, .04, .28, 24), M.leatherDark, 0, -.01, -.15, sw); col.rotation.x = Math.PI / 2;
  // strumenti e tablet
  const scr = out.screens = new Screens();
  const panel = (W, H, t, x, y, z, ry, rx, act, bend) => { const P = new THREE.Group(); P.position.set(x, y, z); P.rotation.y = -Math.PI / 2 + ry; P.rotateX(rx); g.add(P); m(rb(W + .014, H + .014, .012, .0055, 3), M.gloss, 0, 0, -.0075, P, act); m(rb(W + .019, H + .019, .006, .003), M.goldDS, 0, 0, -.012, P, act); m(rb(W + .012, H + .012, .010, .004), M.gloss, 0, 0, -.018, P, act); const f = m(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0, 0, P, act); f.castShadow = f.receiveShadow = false; return f; };
  out.cluster = panel(.315, .118, scr.clusterTex, .505, .828, -.385, 0, -.16, 'cluster');
  out.tablet = panel(.336, .21, scr.tabletTex, .470, .775, -.005, -.12, -.20, 'tablet');
  m(rb(.05, .10, .10, .01), M.gloss, .535, .74, -.005); m(rb(.08, .05, .14, .01), M.leatherDark, .56, .785, -.385);
  // pedali incernierati in basso, forati
  out.pedals = [[-.30, .150, .060], [-.40, .095, .085], [-.505, .15, .07]].map(([z, h, w], i) => { const P = new THREE.Group(); P.position.set(.755, .195, z); P.rotation.z = -.35; g.add(P); const y = i === 1 ? .10 : h / 2 + .01; m(rb(.012, h, w, .005), M.steel, 0, y, 0, P); for (let a = -1; a <= 1; a++) for (let b = -1; b <= (h > .12 ? 2 : 1); b++) { const d = m(new THREE.CylinderGeometry(.0055, .0055, .004, 12), M.rubber, -.0068, y - (h > .12 ? .014 : 0) + b * .028, a * w * .27, P); d.rotation.z = Math.PI / 2; } if (i < 2) m(rb(.012, .12, .018, .004), M.dark, .012, .10, 0, P); return P; });
  // cielo stellato
  const P = [], C = []; let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 420; i++) { const u = .375 + R() * .185, v = .56 + R() * .44, p = cab.at(u, v), n = cab.normal(u, v), k = .35 + .65 * R() ** 2; P.push(p[0] - n[0] * .024, p[1] - n[1] * .024, (p[2] - n[2] * .024) * (R() < .5 ? -1 : 1)); C.push(k, k * .95, k * .85); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.add(out.stars = new THREE.Points(sg, new THREE.PointsMaterial({ size: .0042, vertexColors: true, toneMapped: false })));
  return out;
}
