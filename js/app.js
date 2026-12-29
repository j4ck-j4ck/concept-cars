// Scena, comandi, configuratore
import * as THREE from 'three';
import { materials, studio, canvas, tex } from './materials.js';
import { buildBody, cab0, AX, HULL, CAB } from './body.js';
import { MODELS, profile } from './models.js';
import { Weather } from './weather.js';
import { buildWheels, buildEngine } from './wheels.js';
import { buildInterior } from './interior.js';
import { AMBIENT } from './screens.js';
import { buildWorld, skyEnv, THEME, U as WU } from './world.js';
import { Car } from './physics.js';
import { MAPS, makeTrack, locate, drop, RAIL } from './track.js';
import { Fx } from './fx.js';
import { buildDriver } from './driver.js';
import { Ragdoll } from './ragdoll.js';
import { Room, nick, pack, MAX } from './net.js';
import { Race, buildRivals, rivalModel, LAPS, CONTACT, WHO } from './race.js';
import { EngineSound, MIX } from './sound.js';
import { Damage, FATAL, split } from './damage.js';
import { Post } from './post.js';
import { Refiner, glossyFloor, jitter } from './render.js';

const $ = s => document.querySelector(s), root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const D = { on: 0, cam: 0, key: {}, tap: {}, snd: new EngineSound(), pose: new THREE.Object3D(), inv: new THREE.Matrix4(), sway: new THREE.Vector3(), yawS: 9, lag: 0, tick: 0 };
const inside = () => st.view === 'int' || (st.view === 'drive' && !D.cam);
const wait = () => new Promise(r => setTimeout(r, 20)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const eur = n => n.toLocaleString('it-IT') + ' €';

// ---- opzioni (prezzi dimostrativi)
const PAINT = [
  { n: 'Verde foresta', c: '#0f3a2e', m: .5, r: .36, bg: '#c3d1c8', p: 0 }, { n: 'Argento ghiaccio', c: '#a9bccb', m: .8, r: .34, bg: '#d3dbe5', p: 4200 }, { n: 'Blu notte', c: '#0f2250', m: .55, r: .34, bg: '#c4cde2', p: 4200 },
  { n: 'Rosso granato', c: '#7d0b14', m: .45, r: .34, bg: '#e6cfcb', p: 5600 }, { n: 'Nero onice', c: '#0a0b0d', m: .3, r: .3, bg: '#cdcbc7', p: 3800 }, { n: 'Bianco perla', c: '#e6e2d8', m: .15, r: .38, bg: '#d6c9ae', p: 6900 }, { n: 'Verde acido', c: '#35ad0c', m: .32, r: .32, bg: '#cdd0c9', p: 5600 }, { n: 'Sabbia', c: '#b08d58', m: .3, r: .4, bg: '#ddd3c2', p: 4200 }, { n: 'Azzurro lago', c: '#5fa3ad', m: .25, r: .34, bg: '#cfdcdd', p: 4200 }, { n: 'Arancio', c: '#d2510a', m: .3, r: .32, bg: '#e4d2c4', p: 5600 }];
const COAT = [{ n: 'Lucida', p: 0 }, { n: 'Satinata', p: 3200 }, { n: 'Opaca', p: 3900 }], WING = [{ n: 'Alto', p: 0 }, { n: 'Doppio', p: 4800 }, { n: 'Basso', p: 0 }, { n: 'Senza', p: 0 }], STRIPE = [{ n: 'Nessuna', p: 0 }, { n: 'Centrale', p: 2400 }, { n: 'Asimmetrica', p: 2400 }], TRIM = [{ n: 'In tinta', p: 0 }, { n: 'Carbonio', p: 5400 }, { n: 'Nero', p: 1500 }];
const HIDE = [{ n: 'Cuoio', c: '#7a4526', p: 0 }, { n: 'Avorio', c: '#cfc2ab', p: 2900 }, { n: 'Bordeaux', c: '#4c1219', p: 2900 }, { n: 'Ebano', c: '#211d1b', p: 1800 }];
const RIMS = [{ n: 'Dieci razze', p: 0 }, { n: 'Turbina', p: 3400 }, { n: 'Intrecciato', p: 5200 }, { n: 'Stella', p: 2800 }, { n: 'Raggi fini', p: 4600 }, { n: 'Petali', p: 2200 }, { n: 'Aerodisco', p: 6400 }, { n: 'Reticolo', p: 5800 }, { n: 'Rally', p: 1900 }];
const TYRE = [{ n: 'Nera', c: '#17181a', p: 0 }, { n: 'Riga bianca', c: '#e9e6dc', p: 380 }, { n: 'Riga rossa', c: '#c2181c', p: 380 }, { n: 'Riga oro', c: '#d0a24a', p: 460 }, { n: 'Riga azzurra', c: '#2f8fd0', p: 380 }];
const FINISH = [{ n: 'Oro lucido', c: '#d0a866', r: .2, p: 0 }, { n: 'Oro satinato', c: '#c49a56', r: .46, p: 900 }, { n: 'Oro rosa', c: '#cf8d6c', r: .24, p: 1200 }, { n: 'Antracite', c: '#34363a', r: .34, p: 600 }, { n: 'Argento', c: '#b4b9bf', r: .26, p: 600 }, { n: 'Nero, bordo oro', c: '#2b2d32', r: .32, l: '#d0a866', p: 1500 }, { n: 'Bronzo', c: '#7a5230', r: .38, p: 900 }, { n: 'Bianco, bordo lucido', c: '#dcdbd5', r: .4, l: '#c9ccd1', p: 1300 }, { n: 'Rosso', c: '#8a0f14', r: .3, l: '#c9ccd1', p: 1500 }];
const CAL = [{ n: 'Rosso', c: '#a81616', p: 0 }, { n: 'Nero', c: '#101113', p: 0 }, { n: 'Oro', c: '#b98a3a', p: 700 }, { n: 'Verde', c: '#12503d', p: 700 }];
const SEATS = [{ n: 'Guidatore' }, { n: 'Passeggero' }, { n: 'Sedili' }];
const OPT = { paint: PAINT, hide: HIDE, rim: RIMS, finish: FINISH, cal: CAL, ambient: AMBIENT, coat: COAT, wing: WING, stripe: STRIPE, trim: TRIM, tyre: TYRE }, base0 = { tyre: 0, hide: 0, finish: 0, cal: 0, ambient: 0, coat: 0 };
// ogni modello ricorda la propria configurazione e il proprio nome
const cfg = { model: 0, cars: {}, seat: 0, map: 5, bg: 1, wx: 0, fx: null, steer: 0, auto: 0, crash: 1, mix: { ...MIX }, v: 3 };
const fresh = i => ({ ...base0, ...MODELS[i].def });
const adopt = i => { const m = MODELS[i], c = cfg.cars[m.id] || {}, f = fresh(i); for (const k in OPT) cfg[k] = Number.isInteger(c[k]) && OPT[k][c[k]] ? c[k] : f[k]; cfg.model = i; cfg.name = typeof c.name === 'string' && c.name.trim() ? c.name.slice(0, 18) : m.n; $('#name').textContent = cfg.name; $('.sub').textContent = m.t + ', ' + m.eng; };
try { const s = JSON.parse(localStorage.getItem('concept-gt') || '{}'); if (s.v === 3) { if (s.cars && typeof s.cars === 'object') cfg.cars = s.cars; for (const [k, n] of [['model', MODELS.length], ['map', MAPS.length], ['bg', 2], ['wx', 2], ['steer', 2], ['auto', 2], ['crash', 2]]) if (Number.isInteger(s[k]) && s[k] >= 0 && s[k] < n) cfg[k] = s[k]; } else if (s.v === 2) { const o = {}; for (const k in OPT) if (Number.isInteger(s[k])) o[k] = s[k]; if (s.name) o.name = s.name; cfg.cars.aurea = o; } if (s.fx === 0 || s.fx === 1) cfg.fx = s.fx; if (s.mix) for (const k in MIX) if (s.mix[k] >= 0 && s.mix[k] <= 100) cfg.mix[k] = +s.mix[k]; } catch { }
D.snd.mix = cfg.mix;
adopt(cfg.model);
const save = () => { const o = {}; for (const k in OPT) o[k] = cfg[k]; if (cfg.name !== MODELS[cfg.model].n) o.name = cfg.name; cfg.cars[MODELS[cfg.model].id] = o; try { localStorage.setItem('concept-gt', JSON.stringify(cfg)); } catch { } };

const st = { view: 'home', doorL: 0, doorR: 0, hood: 0, deck: 0, wing: 0, wheel: 0, lights: 0, night: 0, rot: 0, ex: 0, gas: 0, on: 0 };
const cur = { doorL: 0, doorR: 0, hood: 0, deck: 0, wing: 0, wFR: 0, wFL: 0, wRR: 0, wRL: 0, lights: 0, ex: 0 };
let wheelId = 'FR', land = false, dirty = 40; const poke = (n = 8) => dirty = Math.max(dirty, n);

// ---- scena
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { $('#load').textContent = 'Questo browser non riesce ad avviare la grafica 3D (WebGL).'; throw new Error('WebGL'); }
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .03, 60), M = materials();
await wait(); const env = [studio(renderer, false), studio(renderer, true)];
const coarse = matchMedia('(pointer: coarse)').matches;
// una sola auto in scena: la carrozzeria si smonta e si rimonta, meccanica e abitacolo restano
const body = { root: new THREE.Group() }, shells = new Map(); scene.add(body.root);
function mount(i) {
  const Z = MODELS[i]; let b = shells.get(i); if (!b) { b = buildBody(M, false, Z, coarse ? .8 : 1.12); for (const k in b.doors) b.doors[k].home = b.doors[k].inner.position.clone(); for (const k of ['hood', 'deck']) b[k].home = b[k].inner.position.clone(); shells.set(i, b); if (shells.size > 3) for (const [k, o] of shells) if (k !== i && o.shell !== body.shell) { o.shell.traverse(q => q.geometry?.dispose()); shells.delete(k); break; } }
  if (body.shell) body.root.remove(body.shell); const { root, ...rest } = b; Object.assign(body, rest); body.len = body.warp(2.41, .13, 0)[0] - body.warp(-2.36, .9, 0)[0]; body.Z = Z; body.lift = Z.lift || 0; body.root.add(b.shell);
}
await wait(); mount(cfg.model);
await wait(); const wheels = buildWheels(M, body.root); const engine = buildEngine(M, body.root); const cabin = buildInterior(M, body.root, cab0), scr = cabin.screens;
await wait(); const driver = buildDriver(M, body.root, cabin); driver.visible = false;
// targa posteriore col nome dell'auto
const plate = new THREE.Mesh(new THREE.PlaneGeometry(.66, .129), new THREE.MeshStandardMaterial({ transparent: true, metalness: 1, roughness: .28, emissive: '#6b4a16', side: THREE.DoubleSide })); plate.rotation.y = -Math.PI / 2; body.root.add(plate);
function badge() {
  const F = body.Z.font, n = $('#name').textContent.trim(), word = F.up ? [...n.toUpperCase()].join(F.sp || '') : n; cabin.wheel.badge(n, F); $('#name').style.fontFamily = F.f + ',"Red Hat Display",sans-serif'; $('#name').style.fontWeight = F.w; plate.material.map?.dispose();
  plate.material.map = tex(canvas(1024, 200, (c, w, h) => { c.fillStyle = F.c; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${F.w} ${Math.round(100 * (F.k || 1))}px ${F.f},"Red Hat Display",system-ui,sans-serif`; const k = Math.min(1, 980 / c.measureText(word).width); c.translate(w / 2, h / 2 + 4); c.scale(k, k); c.fillText(word, 0, 0); })); plate.scale.setScalar(F.h || 1); plate.material.emissive.set(F.c).multiplyScalar(.16); plate.material.needsUpdate = true;
}
badge();
const dotsRef = [];
// dopo un cambio di carrozzeria: ruote, motore, targa e fari vanno al loro posto
function seat() {
  const W = body.warp, k = body.Z.wk || 1; body.root.position.y = body.lift; wheels.forEach(w => { const p = W(w.front ? AX.f : AX.r, .4, .835); w.hub.position.set(p[0], (w.front ? AX.rf : AX.rr) * k - body.lift, p[2] * w.s); w.hub.scale.setScalar(k); }); if (body.Z.fe) { const x = W(1.56, .5, 0)[0]; engine.scale.setScalar(.60); engine.position.set(x + 1.30 * .60, .06, 0); } else { engine.scale.setScalar(1); engine.position.set(W(-1.3, .5, 0)[0] + 1.3, 0, 0); } plate.position.set(...W(body.Z.rg ? -2.278 : -2.302, body.Z.rg ? .695 : .700, 0)); dotsRef.forEach((b, i) => { if (i === 1 || i === 2) b.querySelector('span').textContent = (i === 1) !== !!body.Z.fe ? 'Baule' : 'Motore'; }); cabin.stars.visible = body.Z.cab !== 'open';
  flares.forEach((f, i) => { const l = body.lampPos[i]; f.userData.on = !!l; f.visible = !!l; if (l) { f.position.copy(l); f.position.x += .05; f.position.y += body.lift; } }); flames.forEach((f, i) => f.position.set(...(body.exP[i % body.exP.length]))); sideM.length = 0; body.shell.traverse(o => { if (o.material === M.mirror || o.material === mirror.m) { o.material = M.mirror; sideM.push(o); } }); wx.fit(cab0of(), W); badge(); if (D.car) D.car.ph = { pw: 1, grip: 1, drift: 1, ...body.Z.ph };
}
const cab0of = () => body.cab;

const sun = new THREE.DirectionalLight('#fff', 1.5); const SUN = new THREE.Vector3(2.5, 7, 3.5); sun.position.copy(SUN); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 14 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 5; scene.add(sun);
const glow = new THREE.PointLight('#ffb35c', 0, 1.6, 1.5); glow.position.set(.30, .66, 0); scene.add(glow);
const floor = (g, m, y) => { const o = new THREE.Mesh(g, m); o.rotation.x = -Math.PI / 2; o.position.y = y; scene.add(o); return o; };
// ombra di contatto
const shade = canvas(1024, 512, c => { for (const [b, a, x, y, w, h] of [[90, .55, 180, 130, 664, 252], [34, .75, 205, 158, 614, 196]]) { c.shadowColor = `rgba(0,0,0,${a})`; c.shadowBlur = b; c.shadowOffsetX = 3000; c.beginPath(); c.roundRect(x - 3000, y, w, h, 70); c.fill(); } });
const contact = floor(new THREE.PlaneGeometry(7.4, 3.7), new THREE.MeshBasicMaterial({ map: tex(shade), transparent: true, depthWrite: false, toneMapped: false }), .001);
const sm = floor(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: .16 }), .002); sm.receiveShadow = true;
const gloss = glossyFloor(coarse ? 512 : 1024), fine = new Refiner(renderer), FRAMES = coarse ? 40 : 96; scene.add(gloss);
const studioO = [];
const ringMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .22, depthWrite: false }); studioO.push(floor(new THREE.RingGeometry(3.05, 3.062, 160), ringMat, .003));
const tick = floor(new THREE.RingGeometry(3.0, 3.11, 24, 1, -.05, .1), new THREE.MeshBasicMaterial({ color: '#b98a3a', depthWrite: false }), .004);
// fasci dei fari
const beamT = tex(canvas(256, 512, (c, w, h) => { const d = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const t = 1 - y / h, s = (x / w - .5) / (.10 + t * .36), v = Math.exp(-s * s * 3.2) * Math.pow(1 - t, 1.6) * Math.min(1, t * 9); d.data.set([255, 246, 228, v * 255], (y * w + x) * 4); } c.putImageData(d, 0, 0); }));
const beams = [1, -1].map(s => { const o = floor(new THREE.PlaneGeometry(4.4, 6), new THREE.MeshBasicMaterial({ map: beamT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), .006); o.rotation.z = -Math.PI / 2 + .04 * s; o.position.set(5.1, .006, .74 * s); return o; });
studioO.push(tick, ...beams);
const flareT = tex(canvas(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.12, 'rgba(240,247,255,.55)'); g.addColorStop(.45, 'rgba(210,228,255,.12)'); g.addColorStop(1, 'rgba(200,220,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));
const flares = Array.from({ length: 10 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(.42); scene.add(s); return s; });

const IN = ['leather', 'leatherDark', 'quilt', 'wood', 'headliner', 'rug', 'goldDS', 'glove', 'suit', 'strap', 'steel', 'rubber', 'shoe', 'satin', 'key', 'thread'];
const outside = () => !!D.on || land;
function setEnv() { const dr = outside(), e = dr ? env[2 + st.night] ||= skyEnv(renderer, st.night) : env[st.night]; for (const k in M) if ('envMapIntensity' in M[k]) { M[k].envMap = dr && (IN.includes(k) || k === 'black' || k === 'carbon') ? env[st.night] : dr && land && !D.on && st.night ? env[1] : e; M[k].envMapIntensity = k === 'liner' ? .15 : ['black', 'blackDS', 'wall'].includes(k) ? .35 : IN.includes(k) ? (st.night ? 1.5 : .72) : st.night && !D.on ? (land ? 1.9 : 1.5) : st.night ? 1.6 : 1; } fill.intensity = land && !D.on && st.night ? 1.5 : 0; cabin.crystal.material.envMap = e; plate.material.envMap = e; for (const m of [cabin.wheel.perf, cabin.wheel.smooth]) { m.envMap = e === env[2 + st.night] ? env[st.night] : e; m.envMapIntensity = st.night ? 1.5 : .72; } D.rv?.mats.forEach(m => m.envMap = e); scene.environment = e; sun.intensity = dr ? (st.night ? land ? 2.6 : .06 : 2.6 * (1 - .93 * (D.storm || 0))) : st.night ? .8 : 1.5; sun.color.set(dr && !st.night ? '#ffe9c8' : land ? '#ffd2a0' : '#ffffff'); sm.material.opacity = st.night ? .3 : .2; gloss.material.uniforms.power.value = st.night ? .36 : .18; }

// ---- configurazione
const goal = { paint: new THREE.Color(), hide: new THREE.Color(), rim: new THREE.Color(), lip: new THREE.Color(), cal: new THREE.Color(), amb: new THREE.Color() };
function apply(first) {
  const p = PAINT[cfg.paint], f = FINISH[cfg.finish]; goal.paint.set(p.c); goal.hide.set(HIDE[cfg.hide].c); goal.rim.set(f.c); goal.lip.set(f.l || f.c); M.line.visible = cfg.tyre > 0; M.line.color.set(TYRE[cfg.tyre].c); goal.cal.set(CAL[cfg.cal].c); goal.amb.set(AMBIENT[cfg.ambient][1]);
  M.paint.metalness = p.m; M.paint.roughness = [p.r, .42, .56][cfg.coat]; M.paint.clearcoat = [1, .8, .12][cfg.coat]; M.paint.clearcoatRoughness = [.02, .34, .6][cfg.coat];
  body.wings.forEach((g, i) => g.visible = i === cfg.wing || (i === 0 && cfg.wing === 1)); body.struts.forEach(o => o.visible = cfg.wing < 2); body.livery.forEach((a, i) => a.forEach(o => o.visible = i === cfg.stripe - 1)); M.stripe.color.set(cfg.paint === 4 ? '#a8823f' : '#0c0d0e');
  for (const o of [body.roof, ...body.caps]) if (!o.userData.fix) o.material = [M.paint, M.carbon, M.gloss][cfg.trim]; M.rim.roughness = f.r; M.lip.roughness = f.l ? .16 : f.r; scr.s.ambient = cfg.ambient; for (const w of wheels) w.rim(cfg.rim);
  root.style.setProperty('--paint', p.bg); const dp = new THREE.Color(p.c).lerp(new THREE.Color('#0a0b0d'), .72); dp.multiplyScalar(Math.min(1, .016 / Math.max(dp.r, dp.g, dp.b))); root.style.setProperty('--deep', '#' + dp.getHexString());
  if (first) { M.paint.color.copy(goal.paint); M.leather.color.copy(goal.hide); M.quilt.color.copy(goal.hide); M.rim.color.copy(goal.rim); M.lip.color.copy(goal.lip); M.caliper.color.copy(goal.cal); M.ambient.color.copy(goal.amb); }
  const rows = [['Vettura', body.Z.n + ', ' + body.Z.t.toLowerCase(), body.Z.p], ['Vernice', p.n + ', ' + COAT[cfg.coat].n.toLowerCase(), p.p + COAT[cfg.coat].p], ['Livrea', STRIPE[cfg.stripe].n, STRIPE[cfg.stripe].p], ['Alettone', WING[cfg.wing].n, WING[cfg.wing].p], ['Tetto e specchi', TRIM[cfg.trim].n, TRIM[cfg.trim].p], ['Cerchi', RIMS[cfg.rim].n + ', ' + f.n.toLowerCase(), RIMS[cfg.rim].p + f.p], ['Gomme', TYRE[cfg.tyre].n, TYRE[cfg.tyre].p], ['Pinze', CAL[cfg.cal].n, CAL[cfg.cal].p], ['Interni', 'Pelle ' + HIDE[cfg.hide].n.toLowerCase(), HIDE[cfg.hide].p]];
  const tot = rows.reduce((a, r) => a + r[2], 0); $('#price').textContent = eur(tot); $('#rows').innerHTML = rows.map(r => `<li><span>${r[0]}<b>${r[1]}</b></span><i>${r[2] ? eur(r[2]) : 'Incluso'}</i></li>`).join('');
  { const W = body.warp, mt = v => v.toFixed(2).replace('.', ',') + ' m'; $('#dims').innerHTML = [['Lunghezza', mt(W(2.41, .13, 0)[0] - W(-2.36, .9, 0)[0])], ['Passo', mt(W(1.36, .4, .8)[0] - W(-1.36, .4, .8)[0])], ['Altezza', mt((body.Z.cab === 'open' ? 1.16 : W(-.2, 1.25, 0)[1]) + body.lift)], ['Posti', '2']].map(d => `<div><dt>${d[0]}</dt><dd>${d[1]}</dd></div>`).join(''); }
  scr.drawTablet(); renderer.shadowMap.needsUpdate = true; save(); poke(8);
}
scr.onAmbient = i => { cfg.ambient = i; apply(); cards(); };

// ---- schede in basso
const rimSvg = k => {
  const L = [], pt = (r, a) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`, rep = (n, d, x = '') => { for (let i = 0; i < n; i++) L.push(`<path d="${d}" transform="rotate(${360 / n * i})" ${x}/>`); }; let bg = '#2b2c2f', hub = '#e6c27c';
  if (k === 0) { rep(5, 'M4 2L31 12'); rep(5, 'M4 -2L31 -12'); } if (k === 1) rep(11, 'M4 0Q18 2 31 13'); if (k === 2) { rep(10, 'M4 0L31 12'); rep(10, 'M4 0L31 -12'); } if (k === 3) { rep(5, 'M4 0L30 -8M4 0L30 8M30 -8V8'); } if (k === 4) rep(20, 'M5 0H31', 'stroke-width="1.8"'); if (k === 5) { bg = '#d9ad5d'; rep(8, 'M13 0Q20 -9 27 -6Q29 0 27 6Q20 9 13 0Z', 'fill="#202124" stroke="none"'); } if (k === 6) { bg = '#d9ad5d'; rep(10, 'M19 -2L28 4', 'stroke="#202124" stroke-width="3"'); rep(10, 'M8 0L28 12', 'stroke="#a87f38" stroke-width="1"'); } if (k === 7) { rep(16, `M6 0L${pt(31, .36)}`, 'stroke-width="2"'); rep(16, `M6 0L${pt(31, -.36)}`, 'stroke-width="2"'); } if (k === 8) { rep(6, 'M4 0H31', 'stroke-width="9"'); rep(6, 'M16.500 0H17', 'stroke="#202124" stroke-width="4"'); }
  return `<svg viewBox="-40 -40 80 80" aria-hidden="true"><circle r="39" fill="#17181a"/><circle r="32" fill="${bg}" stroke="#cf9f4c" stroke-width="3"/><g stroke="#d9ad5d" stroke-width="3.4" fill="none" stroke-linecap="round">${L.join('')}</g><circle r="6" fill="${hub}" stroke="#17181a" stroke-width="1"/></svg>`;
};
const sw = c => `<span style="background:${c}"></span>`;
const GROUPS = { paint: ['Vernice', PAINT, o => sw(o.c)], hide: ['Pelle', HIDE, o => sw(o.c)], rim: ['Cerchi', RIMS, (o, i) => rimSvg(i)], finish: ['Finitura', FINISH, o => sw(o.l ? `linear-gradient(135deg,${o.c} 58%,${o.l} 60%)` : o.c)], cal: ['Pinze freno', CAL, o => sw(o.c)], ambient: ['Luce d’ambiente', AMBIENT.map(a => ({ n: a[0], c: a[1] })), o => sw(o.c)], seat: ['Punto di vista', SEATS, null], coat: ['Finitura vernice', COAT, null], wing: ['Alettone', WING, null], stripe: ['Livrea', STRIPE, null], trim: ['Tetto e specchi', TRIM, null], tyre: ['Gomme', TYRE, o => sw(o.c)] };
const SETS = { ext: ['paint', 'coat', 'rim'], kit: ['wing', 'stripe', 'trim'], bag: ['paint', 'hide', 'rim'], eng: ['paint', 'rim', 'hide'], home: [], int: ['hide', 'ambient', 'seat'], wheel: ['rim', 'finish', 'tyre', 'cal'], drive: [] };
$('#cards').addEventListener('wheel', e => { const o = e.target.closest('.opt'); if (o && o.scrollWidth > o.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { o.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
function cards() {
  if (st.view === 'home') { $('#cards').innerHTML = ''; garage(); return; }
  $('#cards').innerHTML = SETS[st.view].map(k => { const [t, list, draw] = GROUPS[k]; return `<section role="group" aria-label="${t}"><h2>${t}<em>${list[cfg[k]].n}</em></h2><div class="${draw ? k === 'rim' ? 'opt rims' : 'opt' : 'opt words'}">${list.map((o, i) => `<button id="${k}-${i}" data-k="${k}" data-i="${i}" aria-pressed="${cfg[k] === i}" ${draw ? `aria-label="${o.n}" title="${o.n}"` : ''}>${draw ? draw(o, i) : o.n}</button>`).join('')}</div></section>`; }).join('');
  $('#cards').querySelectorAll('.opt:not(.words)').forEach(o => { const b = o.querySelector('[aria-pressed=true]'); if (b && o.scrollWidth > o.clientWidth) o.scrollLeft = b.offsetLeft - o.offsetLeft - o.clientWidth / 2 + b.offsetWidth / 2; });
}
$('#cards').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { k, i } = b.dataset; cfg[k] = +i; if (k === 'seat') look(); cards(); $(`#${k}-${i}`)?.focus({ preventScroll: true }); apply(); });

// ---- inquadrature
const V = {
  home: { t: [-.05, .56, 0], az: innerWidth < innerHeight ? .52 : .80, el: .045, d: 7.8, w: 5.4 },  ext: { t: [0, .52, 0], az: .86, el: .17, d: 7.4, w: 5.5 }, kit: { t: [0, .58, 0], az: 2.3, el: .24, d: 7.4, w: 5.5 }, bag: { t: [1.30, .62, 0], az: .62, el: .52, d: 5.4, w: 3.4 }, eng: { t: [-1.20, .85, 0], az: 1.12, el: .80, d: 5.4, w: 3.2 }, wheel: { t: [1.36, .38, .95], az: 1.15, el: .16, d: 4.0, w: 2.2 },
};
const EYE = [[[-.12, 1.0, -.385], [.6, .755, -.20]], [[-.12, 1.0, .385], [.6, .76, .10]], [[.36, 1.0, .02], [-.5, .60, -.02]]];
const orb = { az: V.home.az, el: .045, z: 1, yaw: 0, pit: 0 }, pos = new THREE.Vector3(9, 2.4, 9), aim = new THREE.Vector3(0, .52, 0), P1 = new THREE.Vector3(), A1 = new THREE.Vector3(); let fov = 28, W = 1, H = 1, shift = 0;
function look() { orb.yaw = orb.pit = 0; orb.z = 1; poke(8); }
function want() {
  if (st.view === 'drive') return driveCam();
  if (st.view === 'int') { const [e, a] = EYE[cfg.seat]; P1.set(...e); A1.set(...a).sub(P1); P1.y += body.lift; const l = A1.length(), y = Math.atan2(A1.z, A1.x) + orb.yaw, p = clamp(Math.asin(A1.y / l) + orb.pit, -1.2, 1.2); A1.set(Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)).multiplyScalar(l).add(P1); return W / H < 1 ? 84 : 66; }
  const v = V[vv(st.view)], a = W / H, d = Math.max(v.d, (st.view === 'home' && a < 1 ? 4.5 : v.w) / (.4987 * a)) * orb.z * (st.ex ? 1.38 : 1) * (['home', 'ext', 'kit'].includes(st.view) ? body.len / 4.77 * (land ? 1 + .16 * Math.max(0, -Math.cos(orb.az)) : 1) : 1); A1.set(...v.t); if (st.view === 'wheel') { const w = wheels.find(w => w.act === 'wheel' + wheelId); A1.set(w.hub.position.x, .38, w.s * 1.0); }
  A1.y += body.lift; const dir = tv.set(Math.cos(orb.el) * Math.cos(orb.az), Math.sin(orb.el), Math.cos(orb.el) * Math.sin(orb.az)); let D1 = d, F = 28;
  // all'aperto la telecamera sta più vicina con un obiettivo più largo: stessa auto, più paesaggio, e non finisce nei muri
  if (land) { const c = D.car, q = c.psi, side = Math.abs((dir.x * Math.cos(q) + dir.z * Math.sin(q)) * -c.tz + (-dir.x * Math.sin(q) + dir.z * Math.cos(q)) * c.tx); D1 = Math.min(d * .76, (D.world.map.id === 'citta' ? 8.6 : 11.5) / Math.max(side, .3)); F = Math.min(74, 2 * Math.atan(Math.tan(14 * Math.PI / 180) * d / D1) * 180 / Math.PI); }
  P1.copy(dir).multiplyScalar(D1).add(A1); if (land) { tv.copy(P1).applyMatrix4(D.pose.matrix); const g = D.car.height(tv.x, tv.z) + .34; if (tv.y < g) P1.y += g - tv.y; } return F;
}
const vv = v => body.Z.fe ? v === 'bag' ? 'eng' : v === 'eng' ? 'bag' : v : v; // con il motore davanti il cofano è il motore e la coda è il baule
function go(v, id) {
  const back = D.on && v !== 'drive'; if (back) leave();
  const old = st.view; if (old === v && !id) { if (v === 'ext' || v === 'home') { orb.az = V[v].az; orb.el = V[v].el; look(); } return; }
  st.view = v; if (v !== 'kit') st.ex = 0; st.hood = +(vv(v) === 'bag'); st.deck = +(vv(v) === 'eng'); st.wheel = +(v === 'wheel'); if (v === 'int') { st.doorL = st.doorR = 0; }
  if (v === 'wheel') wheelId = id || 'FR'; if (V[v]) { const f = V[vv(v)]; let az = f.az; if (v === 'wheel') { az = wheelId[0] === 'F' ? 1.15 : Math.PI - 1.15; if (wheelId[1] === 'L') az = -az; } orb.az = az + Math.round((orb.az - az) / (2 * Math.PI)) * 2 * Math.PI; orb.el = f.el; }
  if (v !== 'int') { st.gas = 0; } root.dataset.view = v; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', b.id === 'n-edit' ? v !== 'home' && v !== 'drive' : b.dataset.v === v)); root.classList.toggle('driving', v === 'drive'); $('#tabs [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); look(); cards(); measure(); sync(); poke(8); if (back) home();
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => b.dataset.v === 'drive' ? enter() : go(b.dataset.v));

// ---- azioni
const ACT = {
  ex() { const n = +!st.ex; if (st.view !== 'kit') go('kit'); st.ex = n; if (n) st.doorL = st.doorR = 0; }, doors() { const o = +!(st.doorL || st.doorR); st.doorL = st.doorR = o; if (!['ext', 'int', 'kit', 'home'].includes(st.view)) go('ext'); st.ex = 0; }, lights() { st.lights = +!st.lights; }, wing() { st.wing = +!st.wing; if (!['ext', 'kit', 'home'].includes(st.view)) go('ext'); }, night() { st.night = +!st.night; st.lights = st.night; root.classList.toggle('night', !!st.night); setEnv(); }, rot() { st.rot = +!st.rot; },
};
const sound = () => D.snd.start().catch(() => toast('Il suono del motore non si è caricato: la guida funziona lo stesso.'));
function start() { st.on = +!st.on; if (st.on) sound(); scr.s.on = !!st.on; if (st.on && !still) scr.s.sweep = 1; if (!st.on) st.gas = 0; cabin.startLamp.color.set(st.on ? '#ff4a30' : '#7a1510'); sync(); poke(8); }
function sync() { const m = { doors: st.doorL || st.doorR, lights: st.lights, wing: st.wing, rot: st.rot, ex: st.ex }; for (const k in m) $('#b-' + k).setAttribute('aria-pressed', !!m[k]); document.querySelectorAll('[data-night]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.night === +!!st.night)); $('#start').textContent = st.on ? 'Spegni' : 'Avvia motore'; $('#start').setAttribute('aria-pressed', !!st.on); $('#gas').disabled = !st.on; renderer.shadowMap.needsUpdate = true; poke(8); }
for (const k in ACT) if (k !== 'night') $('#b-' + k).onclick = () => { ACT[k](); sync(); };
// luce: giorno o notte, scelta a mano; se il gioco è in pausa ridisegna subito
const light = n => { if (+!!st.night !== n) { D.autoN = false; ACT.night(); } sync(); labels(); if (D.pause) { step(.001); rideFrame(.016); } }; document.querySelectorAll('[data-night]').forEach(b => b.onclick = () => light(+b.dataset.night));
$('#start').onclick = start; const gas = $('#gas'), G = v => e => { if (v && e.pointerId !== undefined) try { gas.setPointerCapture(e.pointerId); } catch { } st.gas = v; poke(); }; gas.addEventListener('pointerdown', G(1)); for (const e of ['pointerup', 'pointercancel', 'blur', 'lostpointercapture']) gas.addEventListener(e, G(0)); gas.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); st.gas = 1; poke(); } }); gas.addEventListener('keyup', () => st.gas = 0); gas.addEventListener('contextmenu', e => e.preventDefault());
const turn = d => { st.rot = 0; orb.az += d; if (st.view === 'int') orb.yaw -= d; sync(); }; $('#left').onclick = () => turn(Math.PI / 4); $('#right').onclick = () => turn(-Math.PI / 4); $('#g-prev').onclick = () => pick(cfg.model - 1); $('#g-next').onclick = () => pick(cfg.model + 1);
const det = $('#detail'); $('#more').onclick = () => { const o = det.hidden; det.hidden = !o; $('#more').setAttribute('aria-expanded', o); }; $('#close').onclick = () => { det.hidden = true; $('#more').setAttribute('aria-expanded', false); $('#more').focus(); };
const nm = $('#name'); nm.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nm.blur(); } e.stopPropagation(); }); nm.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData.getData('text') || '').replace(/\s+/g, ' ').slice(0, 18)); }); nm.addEventListener('blur', () => { cfg.name = nm.textContent.trim().slice(0, 18) || MODELS[cfg.model].n; nm.textContent = cfg.name; badge(); save(); poke(); });
addEventListener('keydown', e => { if (D.on) return; if (e.key === 'Escape') { if (!det.hidden) $('#close').click(); else if (st.view !== 'home') go('home'); } if (e.target === document.body || e.target.id === 'scene') { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) st.view === 'home' ? pick(cfg.model + d) : turn(-.2 * d); } });

// ---- punti attivi sull'auto
const SPOTS = [['Portiera', [.05, .70, 1], q => { const k = q > 0 ? 'doorR' : 'doorL'; st[k] = +!st[k]; }, 1], ['Baule', [1.62, .70, 0], () => go(vv('bag')), 0, [.6, .8]], ['Motore', [-1.25, 1.12, 0], () => go(vv('eng')), 0, [-.5, .8]], ['Ruota', [1.36, .36, 1], q => go('wheel', q > 0 ? 'FR' : 'FL'), 1], ['Alettone', [-2.22, 1.27, 0], () => ACT.wing(), 0, [-.6, .75]], ['Faro', [2.02, .58, .72], () => ACT.lights(), 1, [1, 0]], ['Interni', [.55, 1.05, 0], () => go('int'), 0, [.9, .45]]];
const hs = $('#spots'), dots = SPOTS.map((s, i) => { const b = document.createElement('button'); b.innerHTML = `<i></i><span>${s[0]}</span>`; b.onclick = () => { s[2](cam.position.z); sync(); }; hs.append(b); dotsRef.push(b); return b; }), tv = new THREE.Vector3();
function spots() {
  const on = st.view === 'ext', z = cam.position.z < 0 ? -1 : 1; dots.forEach((b, i) => {
    const s = SPOTS[i]; tv.set(...body.warp(...s[1])); tv.y += body.lift; if (s[3]) tv.z *= z; let v = on; const dx = cam.position.x - tv.x, dy = cam.position.y - tv.y, dz = cam.position.z - tv.z, l = Math.hypot(dx, dy, dz);
    if (s[4]) v &&= (dx * s[4][0] + dy * s[4][1]) / l > .18; else v &&= Math.abs(dz) / l > .32; tv.project(cam); b.style.transform = `translate(${(tv.x + 1) * W / 2}px,${(1 - tv.y) * H / 2}px)`; if (b.hidden === !!v) b.hidden = !v;
  });
}

// ---- puntatore: trascina, zoom, tocca
const cv = $('#scene'), pts = new Map(), ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let moved = 0, pinch = 0;
const cast = (e, objs) => { nd.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(nd, cam); return ray.intersectObjects(objs, true); };
cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); if (pts.size === 1) moved = 0; pinch = 0; });
cv.addEventListener('pointermove', e => {
  const p = pts.get(e.pointerId); if (!p) { if (st.view === 'int' && e.pointerType === 'mouse') { const h = cast(e, [cabin.tablet, cabin.startBtn])[0]; cv.style.cursor = h ? 'pointer' : ''; } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (pts.size > 1) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orb.z = clamp(orb.z * pinch / d, .45, 1.5); pinch = d; moved = 99; }
  else if (moved > 5) { if (st.view === 'int' || D.on) { orb.yaw -= dx * .0032; orb.pit = clamp(orb.pit + dy * .0028, -.9, 1.1); } else { orb.az += dx * .0065; orb.el = clamp(orb.el + dy * .005, .02, 1.45); if (st.rot && moved > 12) { st.rot = 0; sync(); } } } poke();
});
const up = e => { if (!pts.delete(e.pointerId)) return; if (e.type === 'pointerup' && moved < 7 && !pts.size) tap(e); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); if (st.view !== 'int' && !D.on) orb.z = clamp(orb.z * Math.exp(e.deltaY * .0012), .45, 1.5); poke(); }, { passive: false });
function tap(e) {
  if (D.on && D.cam) return;
  const h = cast(e, [body.root]).find(h => h.object.userData.act !== 'glass' && !h.object.isPoints && !h.object.isInstancedMesh), a = h?.object.userData.act; if (!a) return;
  if (a === 'tablet') { if (h.uv && h.object === cabin.tablet) scr.tap(h.uv); } else if (D.on) return; else if (a === 'start') start(); else if (st.view === 'int') return;
  else if (a.startsWith('door')) st[a] = +!st[a]; else if (a === 'hood' || a === 'deck') { const q = vv(a === 'hood' ? 'bag' : 'eng'); go(st.view === q ? 'ext' : q); } else if (a.startsWith('wheel')) { const id = a.slice(5); if (st.view === 'wheel' && id === wheelId) st.wheel = +!st.wheel; else go('wheel', id); } else if (a === 'wing') st.wing = +!st.wing; else if (a === 'lights') st.lights = +!st.lights;
  sync();
}

function measure() { W = innerWidth; H = innerHeight; renderer.setPixelRatio(D.on ? Math.min(devicePixelRatio, coarse ? 1.5 : 1.75) * D.q : Math.min(devicePixelRatio, land ? 1.5 : 2)); renderer.setSize(W, H, false); cam.aspect = W / H; shift = st.view === 'drive' ? 0 : st.view === 'int' ? Math.min(110, H * .11) : ((H - $('#foot').getBoundingClientRect().top) - $('header').getBoundingClientRect().bottom * .8) / 2; poke(8); }
addEventListener('resize', measure);

// ---- ciclo
const q = new THREE.Quaternion(), qa = (o, s, a, b, c) => { o.quaternion.identity(); for (const [x, y, z, t] of [[1, 0, 0, a * s], [0, 0, 1, b], [0, 1, 0, c * s]]) o.quaternion.multiply(q.setFromAxisAngle(tv.set(x, y, z), t)); };
const ease = t => t * t * (3 - 2 * t); let last = performance.now(), sh = shift, sx = 46, scrT = 0;
function step(dt) {
  const k = r => still ? 1 : 1 - Math.exp(-dt * r); let anim = false;
  const mv = (n, to, sp) => { const d = to - cur[n]; if (!d) return; anim = true; cur[n] = still || Math.abs(d) < dt * sp ? to : cur[n] + Math.sign(d) * dt * sp; };
  for (const n of ['doorL', 'doorR', 'hood', 'deck']) mv(n, st[n], .8); mv('wing', st.wing, 1.3); mv('ex', st.ex, .9); mv('lights', st.lights, 3); for (const w of wheels) mv('w' + w.act.slice(5), st.wheel && w.act === 'wheel' + wheelId ? 1 : 0, .9);
  for (const [n, s] of [['R', 1], ['L', -1]]) { const t = ease(cur['door' + n]), out = Math.min(1, t * 2); qa(body.doors[n], s, -.35 * t, -.80 * Math.max(0, t * 1.25 - .25), .5 * out); }
  body.hood.rotation.z = .95 * ease(cur.hood); body.deck.rotation.z = .92 * ease(cur.deck); const wg = ease(cur.wing), X = ease(cur.ex); { const [a, b] = body.wingP; body.wing.position.set(a - .55 * X, b + .075 * wg + .55 * X, 0); }
  for (const [n, s] of [['R', 1], ['L', -1]]) { const d = body.doors[n]; d.inner.position.set(d.home.x, d.home.y + .1 * X, d.home.z + .75 * s * X); } body.hood.inner.position.set(body.hood.home.x + .35 * X, body.hood.home.y + .55 * X, 0); body.deck.inner.position.set(body.deck.home.x, body.deck.home.y + .75 * X, 0); body.wing.rotation.z = -.20 * wg; body.struts.forEach(o => o.position.copy(body.wing.position));
  const s = scr.s; for (const w of wheels) { const t = ease(cur['w' + w.act.slice(5)]); w.slide.position.z = .62 * Math.max(t, X * .9); w.spin.rotation.z -= (s.speed / 3.6 / .36 * dt + (t < 1 ? t * dt * .8 : 0)) * w.s; }
  if (anim) renderer.shadowMap.needsUpdate = true;
  // motore e strumenti
  if (D.on) drive(dt); else {
  const acc = st.on && st.gas; s.speed = Math.max(0, Math.min(342, s.speed + (acc ? 62 * (1 - s.speed / 380) : -(st.on ? 26 : 90)) * dt)); const g = Math.floor(s.speed / 45), rp = st.on ? (s.speed < 2 ? (acc ? 5200 : 850) : 2600 + (s.speed - g * 45) / 45 * 5400) : 0; s.rpm += (rp - s.rpm) * (1 - Math.exp(-dt * 9)); s.sweep = Math.max(0, s.sweep - dt * .8); cabin.steer.rotation.z = s.speed > 3 && !still ? Math.sin(s.dist / 90) * .12 : 0; if (st.on) s.dist += .6 * dt; }
  scr.tick(dt); if (D.snd.v) { const c = D.car; D.snd.update({ on: st.on, rpm: s.rpm, load: D.on ? c.thr : st.gas, v: D.on ? c.kmh / 3.6 : 0, slip: D.on ? c.slip : 0, inside: inside(), shift: D.on && c.cut > 0 && c.shift !== -1, hit: D.on ? c.hit : 0, grass: D.on && c.grass, rain: D.on ? WU.rain.value : 0, fire: D.on ? Math.min(1, dmg.light / 2.4) : 0 }); }
  if (Math.abs(cfg.wx - (D.storm || 0)) > .001 && outside()) { D.storm = (D.storm || 0) + clamp(cfg.wx - (D.storm || 0), -dt * .8, dt * .8); air(); anim = true; } if (land && !D.on) placeWorld(D.car, cfg.wx ? dt : 0);
  const live = s.speed > .1 || s.rpm > 20 || s.sweep > 0; scrT += dt; if (scrT > (D.on ? .07 : .05) && (live || inside()) && !(D.on && D.cam)) { scrT = 0; scr.drawCluster(); scr.drawTablet(); }
  // colori
  const c = k(6); M.paint.color.lerp(goal.paint, c); M.leather.color.lerp(goal.hide, c); M.quilt.color.lerp(goal.hide, c); M.rim.color.lerp(goal.rim, c); M.lip.color.lerp(goal.lip, c); M.caliper.color.lerp(goal.cal, c); M.rimIn.color.copy(M.rim.color).multiplyScalar(.36); M.ambient.color.lerp(goal.amb, c); glow.color.copy(M.ambient.color); cabin.crystal.material.emissive.copy(M.ambient.color); glow.intensity = st.night ? .55 : .12;
  const L = cur.lights; M.drl.emissiveIntensity = .45 + 3.2 * L; M.lens.emissiveIntensity = 5 * L; M.tail.emissiveIntensity = .3 + 1.5 * L + 2.6 * (D.on ? D.car.brk : 0); M.tailDim.emissiveIntensity = .06 + .5 * L + 1.2 * (D.on ? D.car.brk : 0); glow.position.y = .66 + body.lift; beams.forEach(b => b.material.opacity = L * (st.night ? .75 : .10)); flares.forEach(f => f.material.opacity = !f.userData.on ? 0 : L * (st.night ? .9 : .35) * clamp((cam.position.x - 1.8) / 3, 0, 1)); ringMat.color.set(st.night ? '#fff' : '#000'); tick.rotation.z = orb.az * -1;
  // camera
  if (st.rot && ['ext', 'home'].includes(st.view) && !pts.size) orb.az += dt * .16; const f = want(); if (D.on) { cam.fov = fov = f; cam.position.copy(pos.copy(P1)); aim.copy(A1); cam.lookAt(aim); if (D.roll) cam.rotateZ(D.roll); cam.setViewOffset(W, H, sx = 0, sh = 0, W, H); cam.updateMatrixWorld(); D.world.U.eye.value.copy(pos).applyMatrix4(D.pose.matrix); return true; }
  const kk = k(st.view === 'int' ? 5 : 4.5); pos.lerp(P1, kk); aim.lerp(A1, k(5)); if (st.view !== 'int') { tv.copy(pos).sub(aim); const D = P1.distanceTo(A1); if (tv.length() > .5 && pos.distanceTo(P1) < D) pos.copy(aim).add(tv.setLength(tv.length() + (D - tv.length()) * kk)); }
  fov += (f - fov) * k(4); sh += (shift - sh) * k(5); cam.fov = fov; cam.position.copy(pos); cam.lookAt(aim); sx += ((W > 1100 && st.view !== 'int' ? st.view === 'home' ? -20 : 46 : 0) - sx) * k(5); cam.setViewOffset(W, H, sx, sh, W, H); cam.updateMatrixWorld(); gloss.visible = st.view !== 'int' && !outside(); if (land) { fill.position.set(pos.x * .7 + pos.z * .5, 3.2, pos.z * .7 - pos.x * .5); D.world.U.eye.value.copy(pos).applyMatrix4(D.pose.matrix); if (cfg.wx) anim = true; }
  const far = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) > .0015, moving = pos.distanceTo(P1) > .0006 || aim.distanceTo(A1) > .0006 || Math.abs(fov - f) > .01 || Math.abs(sh - shift) > .2 || far(M.paint.color, goal.paint) || far(M.leather.color, goal.hide) || far(M.rim.color, goal.rim) || far(M.lip.color, goal.lip) || far(M.caliper.color, goal.cal) || far(M.ambient.color, goal.amb);
  return anim || live || moving || pts.size > 0 || (st.rot && ['ext', 'home'].includes(st.view)) || (st.view === 'int' && s.play && st.on);
}
const SB = new THREE.Vector3().copy(SUN), base = () => { sun.position.copy(land ? SB : SUN); gloss.material.uniforms.seed.value = 0; };
function refine(vw = W, vh = H, ox = sx, oy = sh) { // un campione in più: luce ampia, bordi più fini
  const [x, y, a, b] = jitter(fine.n), px = 1 / renderer.getPixelRatio(); land ? sun.position.set(SB.x + a * .7, SB.y, SB.z + b * .7) : sun.position.set(SUN.x + a * 5.2, SUN.y, SUN.z + b * 5.2); gloss.material.uniforms.seed.value = fine.n * 1.7; cam.setViewOffset(vw, vh, ox + x * px, oy + y * px, vw, vh); renderer.shadowMap.needsUpdate = true; fine.add(draw1);
}
let busy = false;
// un fotogramma dello showroom: in studio diretto, all'aperto con la stessa catena della guida
function draw1() { if (!land) { renderer.render(scene, cam); return; } const c = D.car; if (cfg.fx) { D.world.shadows(c.x, c.y, c.z, Math.cos(c.psi), -Math.sin(c.psi)); D.post.render(scene, cam, D.world.group.matrix, 1 / 60, false); } else { cam.layers.enable(0); cam.layers.enable(2); renderer.render(scene, cam); } }
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (D.on && !busy) { if (D.pause) return requestAnimationFrame(frame); step(dt); rideFrame(dt); }
  else if (!busy) { if (step(dt)) poke(3); if (dirty > 0) { dirty--; if (fine.n) { fine.n = 0; base(); renderer.shadowMap.needsUpdate = true; } draw1(); spots(); } else if (fine.n < FRAMES && !document.hidden) refine(); }
  if (!window.__stop) requestAnimationFrame(frame);
}
// fotografia ad alta definizione dell'inquadratura attuale
async function photo(w, h, n, tell = () => {}) {
  busy = true; tick.visible = false; const day = getComputedStyle(root).getPropertyValue(st.night ? '--deep' : '--paint').trim();
  try {
    renderer.setPixelRatio(1); renderer.setSize(w, h, false); cam.aspect = w / h; const ow = W, oh = H; W = w; H = h; want(); W = ow; H = oh; cam.position.copy(P1); cam.lookAt(A1); cam.updateMatrixWorld(); fine.n = 0;
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    for (let i = 0; i < n; i++) { refine(w, h, 0, st.view === 'int' ? 0 : h * .05); if (i === n - 1) { g.fillStyle = day; g.fillRect(0, 0, w, h); g.drawImage(renderer.domElement, 0, 0); } if (i % 3 === 2) { tell(Math.round((i + 1) / n * 100)); await wait(); } }
    return await new Promise(r => c.toBlob(r, 'image/jpeg', .95));
  } finally { tick.visible = true; fine.free(); fine.n = 0; base(); measure(); renderer.shadowMap.needsUpdate = true; busy = false; poke(10); }
}
const ph = $('#b-photo'); window.claude?.use?.('downloads').then(d => {
  if (!d) return; ph.hidden = false; const label = ph.querySelector('span'), say = t => { label.textContent = t; ph.title = t; };
  ph.onclick = async () => { if (busy) return; ph.classList.add('work'); try { const big = !coarse && renderer.capabilities.maxTextureSize >= 8192, b = await photo(big ? 3840 : 1920, big ? 2160 : 1080, big ? 64 : 40, p => say(p + '%')); await d.save({ filename: 'concept-' + MODELS[cfg.model].id + '.jpg', data: b }); say('Foto HD'); } catch (e) { say(e?.code || e?.name ? 'Non salvata' : 'Riprova'); setTimeout(() => say('Foto HD'), 2500); } finally { ph.classList.remove('work'); } };
}).catch(() => { });

// ---- guida: il mondo scorre sotto l'auto, che resta all'origine
const hud = { v: $('#h-v'), g: $('#h-g'), r: $('#h-r'), lap: $('#h-lap'), best: $('#h-best'), km: $('#h-km'), sl: $('#h-sl'), n: $('#h-n'), pos: $('#h-pos'), dot: $('#h-dot') }, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 5000); };
const clock = t => t == null ? '–' : `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
const flames = [1, -1].map(s => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareT, color: '#ff9a3c', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); o.position.set(-2.42, .535, .315 * s); o.scale.set(.62, .40, 1); body.root.add(o); return o; });
// riquadro dei pedali: seconda telecamera che vede solo gambe, pedali e pavimento
const feet = new THREE.PerspectiveCamera(46, 1.5, .02, 3); feet.position.set(.30, .57, -.02); feet.lookAt(.67, .27, -.37); feet.layers.set(1); for (const o of [...driver.meshes, cabin.rug, cabin.wall, sun, glow]) o.layers.enable(1); cabin.pedals.forEach(p => p.traverse(o => o.layers.enable(1)));
D.feet = !coarse; const pedalBox = $('#h-ped'), old = new THREE.Color();
function drawFeet() {
  const b = pedalBox.getBoundingClientRect(); if (!b.width) return; feet.position.y = .57 + body.lift; const x = b.left, y = H - b.bottom; feet.aspect = b.width / b.height; feet.updateProjectionMatrix(); renderer.getClearColor(old); const al = renderer.getClearAlpha(); renderer.autoClear = false; renderer.setScissorTest(true); renderer.setScissor(x, y, b.width, b.height); renderer.setViewport(x, y, b.width, b.height); renderer.setClearColor('#14161a', 1); renderer.clear(); const gi = glow.intensity, gc = glow.color.clone(), gp = glow.position.clone(); glow.color.set('#fff3e0'); glow.intensity = 1.5; glow.position.set(.36, .62, -.22); renderer.render(scene, feet); glow.intensity = gi; glow.color.copy(gc); glow.position.copy(gp); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.setClearColor(old, al); renderer.autoClear = true;
}
const wet = { value: 0 }, scars = { value: Array.from({ length: 6 }, () => new THREE.Vector4()) };
// scaglie metalliche sotto il trasparente: ogni granello devia un po' la luce, lo strato lucido sopra resta liscio
M.paint.onBeforeCompile = q => { q.uniforms.uWet = wet; q.uniforms.uScar = scars; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl=position;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFl;uniform vec4 uScar[6];uniform float uWet;float bh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5453);}').replace('#include <color_fragment>', '#include <color_fragment>\nfloat scr=0.;for(int i=0;i<6;i++){if(uScar[i].w<=0.)continue;float sd=1.-smoothstep(.15,1.,length(vFl-uScar[i].xyz)/uScar[i].w);vec3 sq=vec3(vFl.x*7.,vFl.y*85.+sin(vFl.x*9.)*2.,vFl.z*7.);vec3 sc=floor(sq);scr=max(scr,smoothstep(1.12-sd*1.05,1.22-sd*1.05,bh(sc)*.75+bh(floor(vFl*26.))*.35));}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.20,.21),scr*.85);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.62,scr);').replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nif(uWet>.01)for(int k=0;k<2;k++){vec3 bp=vFl*(k==0?62.:118.),bc=floor(bp);float bw=1.-smoothstep(.12,.6,length(fwidth(bp)));if(bw<=0.)continue;vec3 bd=bp-bc-.5-(vec3(bh(bc),bh(bc+3.),bh(bc+7.))-.5)*.3;float br=(.18+.24*bh(bc+11.))*step(bh(bc+17.),uWet*.62),bl=length(bd);if(bl<br){clearcoatNormal=normalize(clearcoatNormal+(viewMatrix*vec4(bd/br,0.)).xyz*1.1*bw);normal=normalize(mix(normal,clearcoatNormal,.5*bw));}}').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 fp=vFl*620.,fc=floor(fp);float fw=1.-smoothstep(.35,1.6,length(fwidth(fp)));vec3 fh=fract(sin(vec3(dot(fc,vec3(12.99,78.23,37.72)),dot(fc,vec3(39.35,11.14,83.16)),dot(fc,vec3(73.16,52.24,9.15))))*43758.5453)-.5;normal=normalize(normal+fh*.26*fw);}'); };
// luce morbida di riempimento per lo showroom di notte: arriva dal lato di chi guarda
const fill = new THREE.DirectionalLight('#ffe7c9', 0); scene.add(fill, fill.target);
const fireL = new THREE.PointLight('#ff7a28', 0, 26, 1.7); scene.add(fireL);
// tre luci vere che inseguono i lampioni più vicini: scorrono su carrozzeria e abitacolo
const practical = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb870', 0, 34, 1.8); l.visible = false; scene.add(l); return l; });
if (cfg.fx === null) cfg.fx = coarse ? 0 : 1; D.post = new Post(renderer, WU, coarse);
const sideM = [];
const wx = new Weather(WU, coarse); body.root.add(wx.glass, wx.arm, wx.crack); const dmg = new Damage(scars);
const mirror = (() => { const rt = new THREE.WebGLRenderTarget(512, 144, { type: THREE.HalfFloatType, samples: 2 }), c = new THREE.PerspectiveCamera(17, 512 / 144, .3, 1600), g = new THREE.Group(); c.position.set(-2.6, 1.25, 0); c.lookAt(-30, .4, 0); c.layers.enable(2); rt.texture.wrapS = THREE.RepeatWrapping; rt.texture.repeat.x = -1; const a = new THREE.Mesh(new THREE.BoxGeometry(.205, .062, .02), M.gloss), b = new THREE.Mesh(new THREE.PlaneGeometry(.195, .052), new THREE.MeshBasicMaterial({ map: rt.texture })); b.position.z = .0105; g.add(a, b); g.position.set(.36, 1.098, -.03); g.lookAt(-.12, 1.0, -.385); g.visible = false; body.root.add(g); return { rt, c, g, m: b.material }; })();
function shape() { // cosa si vede in prima persona, dall'esterno e nello showroom
  const f = D.on && !D.cam, o = outside(); [engine, body.deck, ...wheels.map(w => w.hub)].forEach(q => q.visible = !f); mirror.g.visible = f; sideM.forEach(q => q.material = f ? mirror.m : M.mirror); if (D.wreck) wheels.forEach(q => q.hub.visible = false); body.shell.visible = !D.wreck; if (D.wreck) engine.visible = false; cabin.group.visible = !D.wreck; plate.visible = !D.wreck; flares.forEach(q => q.visible = q.userData.on && !D.wreck); driver.visible = !!D.on && !D.wreck; driver.outside.visible = !!D.on && !!D.cam && !D.wreck; sm.visible = !f; contact.visible = !f && !D.wreck; const y = land ? .012 : o ? .03 : 0; contact.position.y = .001 + y * 1.6; for (const q of [contact, sm]) { q.material.polygonOffset = o; q.material.polygonOffsetFactor = -6; q.material.polygonOffsetUnits = -60; q.layers.set(o && cfg.fx ? 2 : 0); } sm.position.y = .002 + y; sm.scale.setScalar(o ? .5 : 1); studioO.forEach(q => q.visible = !o); gloss.visible = !o && st.view !== 'int'; if (D.world) D.world.group.visible = o; practical.forEach(l => l.visible = o); sun.layers.enable(2); if (D.post) D.post.first = true; root.dataset.cam = D.cam; root.classList.toggle('land', land); if (!o) { cam.layers.set(0); wx.update(0, 0); } cam.near = o ? .06 : .03; cam.far = o ? 3600 : 60; renderer.shadowMap.needsUpdate = true;
}
// ---- scelta della modalità, gara, classifica
const big = (t, ms = 900) => { const e = $('#h-big'); e.textContent = t; e.hidden = false; clearTimeout(big.t); big.t = setTimeout(() => e.hidden = true, ms); };
function mode(m) { D.mode = m; $('#hud').dataset.mode = m; $('#mode').hidden = m !== 'menu'; $('#res').hidden = true; $('#h-big').hidden = true; D.key = {}; D.tap = {}; if (m !== 'menu') { cv.focus({ preventScroll: true }); if (!coarse && !D.told) { D.told = 1; toast('W A S D per guidare, Spazio per derapare, C cambia visuale, Esc mette in pausa.'); } } }
function repair() {
  const w = D.wreck; D.seen = 0; dmg.repair(); if (D.car) { D.car.dm = D.car.pull = 0; D.car.impact = null; } if (D.camW !== undefined) { D.cam = D.camW; D.camW = undefined; } D.wreck = 0; $('#wreck').hidden = true; $('#hud').classList.remove('boom'); wx.crack.visible = false; wx.crack.material.opacity = 0; body.wing.visible = body.hood.visible = true; for (const m of body.mirrors) { m.visible = true; m.fold = 0; m.rotation.set(0, 0, 0); } rag?.clear(); cam.up.set(0, 1, 0); wheels.forEach(q => q.hub.rotation.x = 0); D.fx?.pm.uniforms.c.value.set(D.fxC || '#dfe2e4'); if (w) { D.fx.clear(); } fireL.intensity = 0; WU.fireP.value.w = 0; apply(); if (D.world) shape(); gauge();
}
// strumento tondo: la lancetta segue la velocità vera, l'arco interno i giri
const A0 = -130, A1D = 130; let dm = {}; function face() { const top = [320, 360, 420].find(q => q >= body.Z.v + 8) || 420, el = $('#h-dial'), P = (r, a) => { const q = (a - 90) * Math.PI / 180; return [(100 + r * Math.cos(q)).toFixed(2), (100 + r * Math.sin(q)).toFixed(2)]; }; if (dm.top === top) return; dm = { top }; let t = ''; for (let v = 0; v <= top; v += 10) { const a = A0 + (A1D - A0) * v / top, big = v % 40 === 0, mid = v % 20 === 0; t += `<path d="M${P(93, a)}L${P(big ? 80 : mid ? 85 : 88.500, a)}" stroke-width="${big ? 3 : 1.6}" ${v >= top - 40 ? 'class="hot"' : ''}/>`; if (big) { const [x, y] = P(67, a); t += `<text x="${x}" y="${y}">${v}</text>`; } } const arc = (r, a, b) => `M${P(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${P(r, b)}`;
  el.innerHTML = `<circle cx="100" cy="100" r="98" class="bg"/><g class="tk">${t}</g><path d="${arc(50, A0, A1D)}" class="rb"/><path d="${arc(50, A0 + 260 * 8200 / 9000, A1D)}" class="rh"/><path d="${arc(50, A0, A1D)}" class="rp" pathLength="100"/><g class="nd"><path d="M100 13L103 96L102 118H98L97 96Z"/></g><circle cx="100" cy="100" r="12" class="hb"/><circle cx="100" cy="100" r="5" class="hc"/>`; dm.n = el.querySelector('.nd'); dm.r = el.querySelector('.rp'); }
function dial(v, rpm) { if (!dm.n) face(); dm.n.style.transform = `rotate(${(A0 + (A1D - A0) * clamp(v / dm.top, 0, 1.03)).toFixed(2)}deg)`; dm.r.style.strokeDasharray = `${(clamp(rpm / 9000, 0, 1) * 100).toFixed(1)} 200`; if (dm.h !== rpm > 8200) { dm.h = rpm > 8200; dm.r.classList.toggle('red', dm.h); } set(hud.v, String(Math.round(v))); }
const gauge = () => { const d = Math.round(Math.min(1, dmg.level) * 100), e = $('#h-dm'); set(e, d + '%'); document.querySelectorAll('.dm').forEach(q => q.classList.toggle('zero', !d)); e.style.color = d > 65 ? '#ff6a55' : d > 30 ? '#ffc24d' : ''; };
let rag = null;
// un urto: v è la velocità con cui vai contro l'ostacolo, in m/s
function smash(h) {
  if (h.car) h.v *= .72; const part = h.car ? CONTACT : 1; // contro un'altra auto, che cede, il danno è un quarto; contro il guardrail resta pieno
  const c = D.car, cs = Math.cos(c.psi), sn = Math.sin(c.psi), n = { x: h.nx * cs - h.nz * sn, z: h.nx * sn + h.nz * cs }, now = performance.now(), V = { x: c.u * cs - c.v * sn, z: -c.u * sn - c.v * cs }, at = new THREE.Vector3(Math.abs(n.x) > .12 ? Math.sign(n.x) * 2.2 : 0, .5, Math.abs(n.z) > .12 ? Math.sign(n.z) * .95 : 0).applyMatrix4(D.pose.matrix), k = clamp(h.v / FATAL, 0, 1); if (h.v < 3.5 && now < (D.sT || 0)) return; D.sT = now + 160;
  dmg.burst(at, Math.round(4 + 60 * k), V, .5 + k * .6); if (h.v > 3) D.snd.crash(clamp(.12 + k * .75, 0, .9)); if (!cfg.crash) return;
  if (Math.abs(n.z) > .35 && h.v > 2) bump(n.z > 0 ? 0 : 1, .10 + h.v * .055, V); if (h.v < 3.6) return; const e = clamp((h.v - 3.2) / (FATAL - 3.2), 0, 1), f = Math.abs(n.x) > Math.abs(n.z) * .7 ? n.x > 0 ? 'f' : 'r' : 's'; dmg.level += (.05 + e * e * .85) * part; dmg.zone[f] += e; c.dm = Math.min(1, dmg.level); c.pull = clamp((c.pull || 0) + Math.sign(n.z) * -e, -1, 1);
  if ((h.v >= FATAL && !h.car) || dmg.level >= 1) { boom(h, n, at, V); return; }
  dmg.dent(body.root, body.shell, n, .035 + e * .36); renderer.shadowMap.needsUpdate = true; if (coarse) buzz(Math.round(30 + e * 120));
  const inv = D.pose.matrix, kick = new THREE.Vector3(V.x * .75 - h.nx * 1.5, 2 + e * 3.5, V.z * .75 - h.nz * 1.5), z = dmg.zone;
  if (z.r > .42 && body.wing.visible && cfg.wing < 3) { dmg.loose([body.wing, ...body.struts], c, inv, kick); body.wing.visible = false; body.struts.forEach(o => o.visible = false); }
  if (z.f > .60 && body.hood.visible) { dmg.loose([body.hood], c, inv, kick.clone().setY(5.5), 5); body.hood.visible = false; } if (Math.abs(n.x) > .5) { bump(0, e * .8, V); bump(1, e * .8, V); }
  if (z.f > .30) { wx.crack.visible = true; wx.crack.material.opacity = clamp(z.f * .7, .25, .8); } if (f !== 'r') { const q = wheels.find(q => q.front && q.s === (n.z >= 0 ? 1 : -1)); if (q && e > .45) q.hub.rotation.x = .10 * e * q.s; } gauge();
}
// specchietto: si ammacca e si ripiega all'indietro, poi si stacca
function bump(i, k, V) {
  const m = body.mirrors[i], s = i ? -1 : 1; if (!m?.visible || k < .05) return; m.fold = (m.fold || 0) + k; dmg.crumple(body.caps[i], Math.min(1, .35 + k)); renderer.shadowMap.needsUpdate = true;
  if (m.fold > 1.25) { m.rotation.set(0, 0, 0); m.updateWorldMatrix(true, true); dmg.loose([m], D.car, D.pose.matrix, new THREE.Vector3(V.x * .7, 3, V.z * .7), 14); m.visible = false; return; } const f = Math.min(1.05, m.fold); m.rotation.set(s * f * .28, -s * f * .95, -f * .18);
}
// un avversario colpito: lamiera piegata, scintille; quando il danno è pieno salta in aria
function rivalHit(h) {
  const r = h.r, W3 = D.world.group; r.g.updateMatrix(); const cs = Math.cos(r.g.rotation.y), sn = Math.sin(r.g.rotation.y), n = { x: h.nx * cs - h.nz * sn, z: h.nx * sn + h.nz * cs }, q = D.race.at(r.prog, r.d), V = { x: q.tx * r.v - q.tz * r.vd, z: q.tz * r.v + q.tx * r.vd }, at = tv.set(Math.abs(n.x) > .3 ? Math.sign(n.x) * 2.1 : 0, .5, Math.abs(n.z) > .3 ? Math.sign(n.z) * .95 : 0).applyMatrix4(r.g.matrix), far = Math.hypot(r.g.position.x - D.car.x, r.g.position.z - D.car.z);
  if (far < 160) dmg.burst(at, Math.round(8 + 60 * h.e), V, .5 + h.e * .7); if (!h.by && far < 90) D.snd.crash(clamp((.10 + h.e * .7) * (1 - far / 90), 0, .8)); if (h.boom) return rivalBoom(r, n, V, far);
  if (far > 120 || h.e < .04) return; if (!r.own) { r.own = true; for (const o of r.skin) o.geometry = o.geometry.clone(); } dmg.dent(r.body, r.body, n, .05 + h.e * .42, false);
}
// elenco degli eliminati, dal più recente
function fallen() { const l = D.mode === 'race' ? D.race.out : [], k = l.map(o => o.r.i).join(); if (fallen.k === k) return; fallen.k = k; $('#h-out').hidden = !l.length; $('#h-out ol').innerHTML = [...l].reverse().map(o => `<li><i style="background:${o.r.c}"></i><b>${esc(o.r.n)}</b><small>${esc(o.why)}, giro ${o.lap}</small></li>`).join(''); }
function rivalBoom(r, n, V, far) {
  const R = D.race, c = D.car; r.g.updateMatrix(); r.model.bits ||= split(r.model.geo); const y = r.body.position.y, L = r.model.bits.map(b => { const g = new THREE.Group(); for (const k in b.q) if (r.mt[k]) g.add(new THREE.Mesh(b.q[k], r.mt[k])); return { k: b.k, g, c: b.c.clone().setY(b.c.y + y), h: b.h }; }).filter(b => b.g.children.length);
  for (const w of r.wheels) { const g = new THREE.Group(); w.h.updateMatrix(); for (const o of [...w.sp.children, ...w.h.children.filter(o => o.isMesh)]) { const m = new THREE.Mesh(o.geometry, o.material); m.scale.setScalar(w.h.scale.x); if (w.s < 0) m.rotation.y = Math.PI; g.add(m); } const k = .36 * w.h.scale.x; L.push({ k: 'ruota', g, c: w.h.position.clone(), h: new THREE.Vector3(k, k, .14) }); }
  const n0 = dmg.bits.length; dmg.scatter(L, r.g.matrix, new THREE.Vector3(n.x * 1.7, .45, n.z * .85), V, new THREE.Vector3(0, .6, 0)); const mine = dmg.bits.slice(-L.length); for (const b of mine) b.hi = R.at(r.prog, r.d).i;
  const p = r.g.position; dmg.ignite({ x: p.x, y: r.y, z: p.z, hi: mine[0]?.hi }, mine, .6); dmg.burst({ x: p.x, y: r.y + .5, z: p.z }, 150, V, 1.3); for (let i = 0; i < 16; i++) D.fx.puff(p.x + (Math.random() - .5) * 2.4, r.y + .4 + Math.random(), p.z + (Math.random() - .5) * 2.4, (Math.random() - .5) * 4, (Math.random() - .5) * 4, 1 + Math.random(), .3);
  r.g.visible = false; D.snd.crash(clamp(1.05 - far / 220, .12, 1)); if (D.mode === 'race' && !D.wreck) big(r.n + ' è fuori!', 1700); const w = R.blast(r); if (w && !D.wreck) { c.hit = Math.max(c.hit, w.k); c.v += (Math.random() - .5) * w.k * 3; if (coarse) buzz(Math.round(60 * w.k)); }
}
// distruzione totale: l'auto resta dov'è, il resto vola
function boom(h, n, at, V) {
  const c = D.car; if (D.net && D.mode === 'race') { const R = D.race; R.me.dead = true; R.me.why = 'contro il guardrail'; R.out.push({ r: { n: 'Tu', c: '#' + goal.paint.getHexString(), i: -1 }, lap: R.lap, why: R.me.why }); } placeWorld(c, 0); dmg.level = 1; gauge(); D.wreck = .0001; D.wDir = Math.atan2(-n.z, -n.x); D.camW = D.cam; D.cam = 1; c.hold = true; c.u = c.v = c.r = 0; c.thr = c.brk = 0; D.key = {}; D.tap = {}; orb.yaw = orb.pit = 0; body.root.updateMatrixWorld(true);
  const TW = D.pose.matrix, HB = new THREE.Vector3(n.x * 1.7, .45, n.z * .85), list = (dmg.pre || []).map(b => ({ ...b, kit: true, c: b.c.clone().setY(b.c.y + body.lift) })); // carrozzeria
  for (const w of wheels) { list.push(...dmg.parts([[w.spin, 0]], TW).map(b => ({ ...b, k: 'ruota' })), ...dmg.parts([[w.disc, 0], [w.cal, 0]], TW)); } list.push(...dmg.parts([[engine, .40], [cabin.group, .52]], TW)); if (dmg.id === undefined) list.push(...dmg.parts([[body.shell, .8]], TW));
  dmg.scatter(list, TW, HB, { x: V.x, z: V.z }, new THREE.Vector3(-h.nx * 2.4, 0, -h.nz * 2.4));
  { const R = Math.random, a = R() * 6.283, sp = 3 + R() * 6.5; rag ||= new Ragdoll(dmg.g); driver.group.updateWorldMatrix(true, true); cabin.steer.updateWorldMatrix(true, true); rag.launch(driver, TW, new THREE.Vector3(V.x * .30 + Math.cos(a) * sp - h.nx * 2, 7.5 + R() * 4.5, V.z * .30 + Math.sin(a) * sp - h.nz * 2), new THREE.Vector3((R() - .5) * 12, (R() - .5) * 8, (R() - .5) * 12)); D.eye = null; D.fa = undefined; }
  dmg.burst(at, 230, V, 1.5); dmg.ignite({ x: c.x, y: c.y, z: c.z }, dmg.bits.slice(-list.length)); D.fxC = '#' + D.fx.pm.uniforms.c.value.getHexString(); D.fx.pm.uniforms.c.value.set('#2c2927'); for (let i = 0; i < 26; i++) D.fx.puff(c.x + (Math.random() - .5) * 2.6, c.y + .3 + Math.random(), c.z + (Math.random() - .5) * 2.6, (Math.random() - .5) * 5, (Math.random() - .5) * 5, 1 + Math.random(), .34);
  D.snd.crash(1); if (coarse) buzz([90, 40, 180]); $('#hud').classList.add('boom'); st.on = 0; const race = D.mode === 'race', S = Math.round(h.sp * 3.6), I = Math.round(h.v * 3.6); set($('#wreck h2'), 'Macchina distrutta'); set($('#w-t'), D.why = h.v >= FATAL && !h.car ? `Andavi a ${S} km/h e hai preso il guardrail con un colpo da ${I} km/h.` : `Troppi colpi: l’ultimo, a ${I} km/h, è stato quello di troppo.`); set($('#w-again'), D.net ? 'Vedi la classifica' : race ? 'Ricomincia la gara' : 'Riparti'); shape();
}
const again = () => { st.on = 1; scr.s.on = true; D.mode === 'race' ? gara() : free(); };
function menu() { face(); repair(); st.on = 1; D.race.off(); D.car.reset(6); D.car.hold = true; mode('menu'); labels(); $('#m-maps [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); $('#m-race').focus({ preventScroll: true }); }
function free() { face(); repair(); D.race.off(); D.car.reset(6); D.car.trip = 0; D.car.hold = false; mode('free'); }
function gara() { face(); repair(); crew(); D.race.clk = null; D.race.prep(D.level); D.car.thr = D.car.brk = 0; mode('race'); big('Pronti', 1200); }
D.level = 'medio'; const lev = document.querySelectorAll('#m-lev button'); lev.forEach(b => b.onclick = () => { D.level = b.dataset.l; lev.forEach(o => o.setAttribute('aria-pressed', o === b)); });
$('#m-race').onclick = () => play(gara); $('#r-again').onclick = () => D.net ? backToRoom() : play(gara); $('#m-free').onclick = $('#r-free').onclick = () => play(free); $('#r-menu').onclick = menu; $('#m-exit').onclick = () => go('home');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function results() {
  const R = D.race, o = R.order(), p = o.indexOf(R.me) + 1, w = o[0], run = R.cars.some(r => !r.dead && r.time == null), wait = run && (R.me.dead || (R.me.time != null && R.me.time > R.time));
  set($('#res h2'), R.me.dead ? 'Sei fuori gara' : wait ? 'Traguardo! Aspetto gli altri' : p === 1 ? 'Hai vinto!' : `Vince ${w.n}, tu sei ${p}º`); { const n = $('#r-note'); n.hidden = !R.me.pen; set(n, `Il tuo tempo comprende ${R.me.pen} secondi di penalità.`); }
  if (D.net) set($('#r-again'), D.net.host ? run ? 'Chiudi la gara per tutti' : 'Nuova gara' : 'Torna alla stanza'); else set($('#r-again'), 'Rivincita');
  const h = o.map((r, i) => `<li${r.me ? ' class="me"' : ''}><b>${i + 1}</b><i style="background:${r.me ? '#' + goal.paint.getHexString() : r.c}"></i><span>${esc(r.n)}</span><em>${r.time == null ? r.dead ? 'fuori gara' : 'in pista' : i && w.time != null ? '+' + (r.time - w.time).toFixed(1).replace('.', ',') + ' s' : clock(r.time)}</em></li>`).join(''); if (h !== results.h) $('#res ol').innerHTML = results.h = h;
}
function events(r) {
  if (r.state === 'off') { D.snd.others([]); return; } if (r.ev === 'tick') { big(String(Math.ceil(r.count)), 950); D.snd.beep(440, .18); } if (r.ev === 'go') { big('Via!', 1100); D.snd.beep(880, .5); } if (r.ev === 'lap') big(r.lap === LAPS ? 'Ultimo giro' : 'Giro ' + r.lap, 1800); if (r.ev === 'finish') { results(); $('#res').hidden = false; D.snd.beep(660, .15); setTimeout(() => D.snd.beep(990, .4), 170); }
  const c = D.car, l = r.cars.filter(o => !o.dead).map(o => { const dx = o.g.position.x - c.x, dz = o.g.position.z - c.z, f = dx * Math.cos(c.psi) - dz * Math.sin(c.psi), side = dx * Math.sin(c.psi) + dz * Math.cos(c.psi), d = Math.hypot(dx, dz); return { rpm: r.state === 'grid' ? 1100 + 900 * Math.abs(Math.sin(performance.now() / 700 + o.i)) : Race.rpm(o.v), dist: d, pan: clamp(side / Math.max(d, 3), -.9, .9), load: o.a > 0 ? 1 : 0 }; }).sort((a, b) => a.dist - b.dist).slice(0, 3); D.snd.others(l);
}
// notte automatica dove il luogo la chiede, e ritorno al giorno quando si cambia
function auto(n) { if (n && !st.night) { D.autoN = true; ACT.night(); } else if (!n && D.autoN) { D.autoN = false; if (st.night) ACT.night(); } sync(); labels(); }
// cielo, pioggia, neve: aggiorna gli shader del mondo e l'aderenza
function air() { const a = D.storm || 0, sn = D.world?.map.id === 'neve' ? 1 : 0; WU.storm.value = a * (sn ? .86 : 1); WU.rain.value = sn ? 0 : a; WU.flakes.value = sn; WU.wet.value = Math.max(WU.wet.base || 0, sn ? 0 : a * .95); WU.cover.value = Math.min(1, (WU.cover.base || 0) + (sn ? a * .14 : 0)); wet.value = sn ? 0 : a; if (D.car) D.car.wx = cfg.wx ? (sn ? .9 : .84) : 1; if (D.fx) D.fx.wet = sn ? a * .5 : a; if (a === 0 || a === 1) { for (const k of [2, 3]) { env[k]?.dispose(); env[k] = null; } setEnv(); } else sun.intensity = st.night ? land ? 2.6 : .06 : 2.6 * (1 - .93 * a); }
function storm(v) { cfg.wx = v; save(); if (outside() && D.world) { if (still) D.storm = v; air(); } labels(); poke(12); }
const wxName = () => MAPS[cfg.map].id === 'neve' ? ['Sereno', 'Nevicata'] : ['Sereno', 'Pioggia'];
// costruisce il circuito scelto, smontando quello di prima
async function loadMap() {
  const map = MAPS[cfg.map]; if (D.world?.map === map) return; const old = D.world; await wait(); const w = buildWorld(map, renderer, coarse); w.group.matrixAutoUpdate = false; w.group.visible = outside(); scene.add(w.group); if (!D.fx) D.fx = new Fx(); w.group.add(D.fx.g, wx.o, dmg.g); D.rv?.cars.forEach(c => w.group.add(c.g));
  if (old) old.dispose(); D.world = w; if (D.car) { D.car.t = w.T; D.car.best = D.car.last = null; } else { D.car = new Car(w.T); D.car.ph = { pw: 1, grip: 1, drift: 1, ...body.Z.ph }; } D.car.reset(6); if (D.rv) { D.race = new Race(w.T, D.car, D.rv.cars); D.race.off(); } D.fx.theme(THEME[map.id].cover, THEME[map.id].coverC); for (const k of [2, 3]) { env[k]?.dispose(); env[k] = null; } if (D.post) D.post.first = true; D.storm = cfg.wx; air();
  $('#h-path').setAttribute('d', 'M' + w.route.map(p => p.map(q => q.toFixed(0)).join(' ')).join('L') + 'Z'); const X = w.route.map(p => p[0]), Y = w.route.map(p => p[1]), a = Math.min(...X) - 60, b = Math.min(...Y) - 60; $('#h-map').setAttribute('viewBox', `${a} ${b} ${Math.max(...X) + 60 - a} ${Math.max(...Y) + 60 - b}`); set($('#h-where'), map.n); labels();
}
// gli avversari servono solo per guidare: si costruiscono alla prima partenza
async function rivals() { if (D.rv) return; await wait(); D.rv = buildRivals(M, D.world.group, flareT, tex(shade), coarse); marks(); D.race = new Race(D.world.T, D.car, D.rv.cars); D.race.off(); }
const marks = () => { document.querySelectorAll('.rv').forEach(e => e.remove()); $('#h-map').insertAdjacentHTML('beforeend', D.rv.cars.map(c => `<circle r="30" fill="${c.c}" stroke="#0e1113" stroke-width="8" class="rv"/>`).join('')); $('#h-map').append(hud.dot); };
// formazione in pista: i cinque avversari di sempre oppure gli amici della stanza
function crew(l = WHO) { const k = JSON.stringify(l); if ((D.rv.k || JSON.stringify(WHO)) === k) return; for (const c of D.rv.cars) { c.g.removeFromParent(); if (c.own) c.skin.forEach(o => o.geometry.dispose()); c.lab.material.map.dispose(); c.lab.material.dispose(); } D.rv.cars = D.rv.make(l); D.rv.k = k; D.race.cars = D.rv.cars; for (const c of D.rv.cars) D.world.group.add(c.g); marks(); setEnv(); D.yawS = 99; }
// prepara in anticipo le schegge del modello scelto, così l'esplosione non blocca il gioco
async function arm() {
  const id = Object.keys(OPT).map(k => cfg[k]).join('-') + '-' + cfg.model; if (!dmg.fire0) { dmg.fire0 = 1; try { renderer.compile(dmg.fm, cam, scene); } catch { } } if (!cfg.crash || dmg.id === id) return; await wait(); const b = buildBody(M, true, body.Z); b.wings.forEach((g, i) => g.visible = i === cfg.wing || (i === 0 && cfg.wing === 1)); b.struts.forEach(o => o.visible = cfg.wing < 2); for (const o of [b.roof, ...b.caps]) if (!o.userData.fix) o.material = [M.paint, M.carbon, M.gloss][cfg.trim]; b.livery.forEach((a, i) => a.forEach(o => o.visible = i === cfg.stripe - 1));
  scene.add(dmg.prepare(b, o => o.material === M.liner)); b.root.traverse(o => o.geometry?.dispose()); dmg.kit.visible = true; try { renderer.compile(dmg.kit, cam, scene); renderer.compile(dmg.fm, cam, scene); } catch { } dmg.kit.visible = false; dmg.id = id;
}
// se nel menu è stato scelto un altro circuito lo carica, poi parte
async function play(fn) { if (D.busy) return; if (D.world.map !== MAPS[cfg.map]) { D.busy = true; set($('#fade p'), 'Costruisco ' + MAPS[cfg.map].n + '…'); $('#fade').classList.add('on'); await new Promise(r => setTimeout(r, still ? 60 : 380)); try { await loadMap(); auto(!!MAPS[cfg.map].night); await rivals(); await arm(); scr.setRoute(D.world.route, D.world.city); setEnv(); shape(); fn(); step(.016); rideFrame(.016); } catch (e) { console.error(e); toast('Il percorso non si è caricato. Riprova.'); } await wait(); $('#fade').classList.remove('on'); D.busy = false; } else fn(); }
$('#m-maps').innerHTML = MAPS.map((m, i) => { const T = makeTrack(m, 14), X = T.P.map(p => p.x), Z = T.P.map(p => p.z), a = Math.min(...X), b = Math.min(...Z), w = Math.max(...X) - a, h = Math.max(...Z) - b, k = Math.max(w, h), t = THEME[m.id]; return `<button id="map-${i}" data-i="${i}" aria-pressed="${i === cfg.map}" style="--g:${t.cover > .5 ? '#7e94ab' : t.strata ? '#9a4d2b' : t.sea !== undefined ? '#1f6f8f' : t.street ? '#3a3350' : t.peak > 2 ? '#55708f' : '#5c7a35'}"><svg viewBox="${a - k * .09 - (k - w) / 2} ${b - k * .09 - (k * .72 - h) / 2} ${k * 1.18} ${k * .9}" aria-hidden="true"><path d="M${T.P.map(p => p.x.toFixed(0) + ' ' + p.z.toFixed(0)).join('L')}Z" stroke-width="${k * .032}"/></svg><b>${m.n}</b><span>${m.d}</span><small>${(T.L / 1000).toFixed(1).replace('.', ',')} km, dislivello ${Math.round(T.hi - T.lo)} m</small></button>`; }).join('');
$('#m-maps').onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg.map = +b.dataset.i; document.querySelectorAll('#m-maps button').forEach(o => o.setAttribute('aria-pressed', o === b)); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); save(); labels(); };
async function enter() {
  if (D.on || D.busy) return; D.busy = true; sound(); $('#fade').classList.add('on'); set($('#fade p'), D.world?.map === MAPS[cfg.map] ? '' : 'Costruisco il percorso…'); await new Promise(r => setTimeout(r, still ? 60 : 380));
  try {
    await loadMap(); await rivals(); await arm(); D.pause = 0; $('#pause').hidden = true; if (coarse && D.first === undefined) { D.cam = 1; D.first = 1; if (H > W) toast('Ruota il telefono: in orizzontale si vede di più.'); }
    st.wing = st.rot = 0; for (const k of ['doorL', 'doorR', 'hood', 'deck', 'ex']) st[k] = cur[k] = 0; for (const w of wheels) cur['w' + w.act.slice(5)] = 0; det.hidden = true; $('#more').setAttribute('aria-expanded', false);
    D.q = D.q || 1; D.ms = 16; D.on = 1; D.key = {}; D.tap = {}; D.car.reset(6); D.car.trip = 0; D.car.top = 0; land = false; go('drive'); auto(!!MAPS[cfg.map].night); cur.wing = 0; st.on = 1; scr.s.on = true; D.car.hold = true; scr.s.app = 'map'; scr.s.zoom = 1; cabin.startLamp.color.set('#ff4a30'); scr.setRoute(D.world.route, D.world.city); setEnv(); shape(); measure(); sync(); dots.forEach(b => b.hidden = true); menu(); fine.free(); fine.n = 0; step(.016); rideFrame(.016);
  } catch (e) { console.error(e); D.on = 0; go('home'); toast('Il percorso non si è caricato. Riprova.'); }
  await wait(); $('#fade').classList.remove('on'); D.busy = false;
}
function leave() { D.pause = D.soft = 0; if (D.race) D.race.clk = null; if (D.net) { D.net = null; $('#hud').classList.remove('net'); set($('#p-exit'), 'Garage'); Object.assign(cfg, D.kept); incidents(cfg.crash); save(); setTimeout(() => { if (!D.on && !D.world?.map.night) light(D.nite); }); if (room && !room.host) set($('#y-msg'), room.racing ? 'La gara è ancora in corso.' : ''); } repair(); $('#hud').classList.remove('paused'); $('#pause').hidden = true; D.race?.off(); D.snd.others([]); D.on = 0; D.key = {}; D.tap = {}; st.on = 0; scr.s.on = false; scr.s.gear = null; scr.s.speed = 0; cabin.startLamp.color.set('#7a1510'); scr.setRoute(null); wheels.forEach(w => w.hub.rotation.y = w.s < 0 ? Math.PI : 0); body.root.rotation.set(0, 0, 0); cabin.steer.rotation.z = 0; }
function home() { if (cfg.bg && D.world) park(); else studioOn(); }
const settle = () => { shape(); setEnv(); base(); measure(); fov = want(); pos.copy(P1); aim.copy(A1); sh = shift; scr.drawCluster(); poke(14); };
function studioOn() { land = false; auto(false); for (const k in M) M[k].envMapRotation?.set(0, 0, 0); settle(); }
// parcheggia l'auto in un punto panoramico del circuito e la usa come sfondo dello showroom
const SPOT = { colline: [905, 1.6, .30], passo: [1210, 1.4, .30], canyon: [2250, 1.4, .3], costa: [1010, -1.2, .35], neve: [905, 1.4, .3], citta: [300, 1.7, .30] };
function park() { const c = D.car, [s, d, a] = SPOT[D.world.map.id]; c.reset(6); c.place(s, d); c.psi += a; c.hold = true; c.pitch = undefined; c.y = undefined; c.pose(1); land = true; D.fx.clear(); auto(!!D.world.map.night); D.yawS = 99; placeWorld(c, 0); settle(); }
// il mondo si muove, l'auto resta all'origine
function placeWorld(c, dt) {
  const p = D.pose, W2 = D.world; p.position.set(c.x, c.y + (land ? .020 : 0), c.z); p.rotation.set(c.roll, c.psi, c.pitch, 'YZX'); p.updateMatrix(); W2.group.matrix.copy(p.matrix).invert(); W2.group.matrixWorldNeedsUpdate = true; W2.U.night.value = st.night; W2.U.lamps.value = cur.lights; W2.U.time.value += dt; W2.cull(c.x, c.z); { const L = W2.pick(c.at.s, c.x, c.z); practical.forEach((l, i) => { const e = L[i]; if (!e || !st.night) { l.intensity = 0; return; } const o = e[1]; l.position.set(o.x, o.y, o.z).applyMatrix4(W2.group.matrix); l.color.setRGB(...o.c); l.intensity = (land ? 190 : 150) * o.k * clamp(2 - l.position.length() / 17, 0, 1); }); } wx.update(dt, D.storm || 0, W2.map.id === 'neve' ? 1 : 0, c, .55 / H); if (D.wreck) wx.glass.visible = wx.arm.visible = wx.crack.visible = false;
  SB.copy(st.night ? tv.set(.5, .42, -.6) : W2.U.sunD.value).applyQuaternion(q.copy(p.quaternion).invert()).multiplyScalar(8); if (D.on || !fine.n) sun.position.copy(SB); if (Math.abs(c.psi - D.yawS) > .035) { D.yawS = c.psi; renderer.shadowMap.needsUpdate = true; for (const m in M) M[m].envMapRotation?.set(0, c.psi, 0); D.rv?.mats.forEach(m => m.envMapRotation.set(0, c.psi, 0)); }
}
// quota dell'asfalto: ogni pezzo ricorda il tratto di strada su cui si trova
const ground = (x, z, o) => { const p = locate(D.car.t, x, z, o?.hi ?? D.car.at.i); if (o) o.hi = p.i; return p.y + drop(p.d); };
function drive(dt) {
  D.cdt = (D.cdt || 0) + dt;
  if (D.wreck) { D.wreck += dt; dt *= D.wreck < 1.1 ? .28 : .9; if (D.wreck > 3 && !D.seen && (!rag?.on || rag.still > .5 || D.wreck > 6.5) && $('#wreck').hidden && D.mode !== 'menu') { $('#wreck').hidden = false; if (rag?.on) set($('#w-t'), D.why + ` Il pilota è volato a ${Math.max(1, Math.round(Math.hypot(rag.c.x - D.car.x, rag.c.z - D.car.z)))} metri, ma sta bene.`); $('#w-again').focus({ preventScroll: true }); } }
  const c = D.car, idle = D.mode === 'menu' || !!D.soft, k = idle ? {} : D.key, t = idle ? {} : D.tap, on = (...a) => +a.some(x => k[x]); if (D.wreck) c.hold = true; c.update(dt, D.wreck ? { gas: 0, brake: 0 } : { gas: Math.max(on('KeyW', 'ArrowUp'), t.gas || 0, coarse && cfg.auto && !idle && !t.brake ? 1 : 0), brake: Math.max(on('KeyS', 'ArrowDown', 'ShiftLeft', 'ShiftRight'), t.brake || 0), left: Math.max(on('KeyA', 'ArrowLeft'), t.left || 0), right: Math.max(on('KeyD', 'ArrowRight'), t.right || 0), hand: Math.max(on('Space'), t.hand || 0) });
  const race = D.race; race.update(dt); if (c.impact) { const h = c.impact; c.impact = null; if (!D.wreck && !idle) smash(h); } for (const h of race.hits.splice(0)) rivalHit(h); fallen(); if (race.fouls?.length) for (const f of race.fouls.splice(0)) { big('+' + f.sec + ' s', 1500); toast(`Penalità di ${f.sec} secondi: hai ${f.sec > 5 ? 'eliminato' : 'spinto'} ${f.r.n} contro il guardrail.`); D.snd.beep(220, .3); } if (rag?.on) { const o = rag.update(dt, (x, z) => ground(x, z, rag), (x, z) => { const p = locate(c.t, x, z, rag.hi ?? c.at.i), m = RAIL - .35; if (Math.abs(p.d) <= m) return null; const s = Math.sign(p.d), k = Math.abs(p.d) - m, nx = -p.tz * s, nz = p.tx * s; return { x: x - nx * k, z: z - nz * k, nx, nz }; }); if (o > 3) { D.snd.crash(Math.min(.22, o * .02)); D.fx.puff(rag.c.x, rag.c.y - .1, rag.c.z, .6, .3, .4, .22); } } dmg.update(dt, ground, H * renderer.getPixelRatio(), (...a) => D.fx.puff(...a)); { const L = dmg.light, F = WU.fireP.value; if (L > 0 || F.w > 0) { const f = dmg.at || c; F.set(f.x, f.y + .9, f.z, L); fireL.intensity = L * 9; fireL.position.set(f.x, f.y + 1, f.z).applyMatrix4(D.world.group.matrix); const e = WU.lp.value.length - 1; if (L > 0) { WU.lp.value[e].set(f.x, f.y + 1.2, f.z); WU.lc.value[e].set(.55 * L, .22 * L, .05 * L); } } } if (dmg.level > .55 && !D.wreck && Math.random() < dt * 26 * dmg.level) { const cs = Math.cos(c.psi), sn = Math.sin(c.psi); D.fx.puff(c.x - cs * 1.4, c.y + .95, c.z + sn * 1.4, (c.u * cs) * .35, -(c.u * sn) * .35, .5, .12 + .16 * dmg.level); } race.pose(dt, st.night); if (race.state !== 'off') for (const r of race.cars) if (!r.dead && r.dm > .38 && Math.random() < dt * 22 * r.dm) { const p = r.g.position, w = r.g.rotation.y, X = 1.3; D.fx.puff(p.x + Math.cos(w) * X, p.y + .95, p.z - Math.sin(w) * X, Math.cos(w) * r.v * .35, -Math.sin(w) * r.v * .35, .5, .10 + .16 * r.dm); } events(race);
  const s = scr.s, W2 = D.world; s.speed = c.kmh; s.rpm = c.rpm; s.gear = c.rev ? 'R' : c.kmh < 1.5 && c.thr < .1 ? 'N' : 'D' + c.gear; s.dist = c.at.s / W2.T.L * scr.len; s.sweep = 0;
  placeWorld(c, dt); { const up = Math.max(0, c.y - c.height(c.x, c.z)); contact.position.y = .049 - up; sm.position.y = .032 - up; } D.fx.update(dt, c, st.night, H * renderer.getPixelRatio()); cabin.wheel.rev(st.on ? clamp((c.rpm - 4200) / 4300, 0, 1) : 0, performance.now() / 1000);
  cabin.steer.rotation.z = clamp(c.steer * (3.4 + 6 / (1 + c.kmh / 60)), -.98, .98); driver.update(c.rev ? c.thr : Math.max(c.thr, on('KeyW', 'ArrowUp') * .3), c.brk, dt); const pop = c.cut > .05 && c.shift !== -1 && c.rpm > 6000 ? 1 : 0; flames.forEach((f, i) => { f.material.opacity += ((pop ? .55 + .45 * Math.sin(D.tick * 900 + i * 2) : 0) - f.material.opacity) * Math.min(1, dt * 30); }); for (const w of wheels) if (w.front) w.hub.rotation.y = (w.s < 0 ? Math.PI : 0) + c.steer; if (D.cam) renderer.shadowMap.needsUpdate = true;
  // prossima curva per il navigatore
  const P = W2.T.P, N = W2.T.N; let i = 1; while (i < 170 && Math.abs(P[(c.at.i + i) % N].k) < .0062) i++; const bend = P[(c.at.i + i) % N].k; scr.nav = { text: i >= 170 ? 'Prosegui dritto' : bend > 0 ? 'Curva a destra' : 'Curva a sinistra', dir: i >= 170 ? 0 : Math.sign(bend), m: Math.max(10, Math.round(i * W2.T.ds / 10) * 10), rem: (W2.T.L - c.at.s) / 1000 };
  if (coarse && !D.wreck) { if (c.hit > .3 && !(D.hitB > performance.now())) { D.hitB = performance.now() + 350; buzz(Math.round(20 + c.hit * 60)); } if (c.shift === 1) buzz(6); }
  // quadro a schermo
  dial(c.kmh, c.rpm); D.tick += dt; if (D.tick > .05) { D.tick = 0;  set(hud.g, s.gear.replace('D', '')); { const b = Math.round(Math.abs(c.beta) * 57.3), t = c.air && c.airT > .15 ? 'In volo' : c.drift > .4 && b > 9 ? 'Derapata ' + b + '°' : ''; const e = $('#h-drift'); if (t) { set(e, t); e.hidden = false; D.dt = .7; } else if ((D.dt = (D.dt || 0) - .05) <= 0) e.hidden = true; const g = Math.round(c.at.grade * 100 * Math.sign(c.tx * Math.cos(c.psi) - c.tz * Math.sin(c.psi))); set(hud.sl, (g > 0 ? 'Salita ' : g < 0 ? 'Discesa ' : 'Piano') + (g ? Math.abs(g) + '%' : '')); } if (D.mode === 'race') { set(hud.lap, clock(race.state === 'grid' ? 0 : race.me.time ?? race.time)); { const p = race.me.pen; document.querySelectorAll('.pen').forEach(e => e.hidden = !p); if (p) set($('#h-pen'), '+' + p + ' s'); } set(hud.best, race.laps.length ? clock(Math.min(...race.laps)) : '–'); set(hud.n, `${race.lap}/${LAPS}`); set(hud.pos, `${race.order().indexOf(race.me) + 1}/${race.cars.length + 1}`); if (!$('#res').hidden) results(); } else { set(hud.lap, clock(c.lap)); set(hud.best, clock(c.best)); } document.querySelectorAll('.rv').forEach((e, i) => { const g = D.rv.cars[i].g; e.style.display = D.mode === 'race' && !D.rv.cars[i].dead ? '' : 'none'; e.setAttribute('cx', g.position.x * W2.S + W2.ox); e.setAttribute('cy', g.position.z * W2.S + W2.oz); }); set(hud.km, (c.trip / 1000).toFixed(2).replace('.', ',') + ' km'); hud.dot.setAttribute('cx', c.x * W2.S + W2.ox); hud.dot.setAttribute('cy', c.z * W2.S + W2.oz); }
}
const qc = new THREE.Quaternion(), qd = new THREE.Quaternion(), ed = new THREE.Euler(), tw = new THREE.Vector3(), camH = {};
function driveCam() {
  const c = D.car, v = c.kmh, n = still ? 0 : 1, T = performance.now() / 1000; if (!pts.size) { const a = Math.exp(-.05); orb.yaw *= a; orb.pit *= a; }
  D.sway.lerp(tv.set(-c.ax * .0032, 0, c.ay * .0042), .09); D.squat = (D.squat || 0) + (clamp((c.load - 1) * -.030 - c.land * .055, -.075, .035) - (D.squat || 0)) * .16; const buzz = n * Math.min(1, v / 220) * (c.grass ? 5 : 1) + c.hit * 8 * n, by = (Math.sin(T * 47) + Math.sin(T * 71.3)) * .00065 * buzz;
  if (!D.cam) { cam.up.set(0, 1, 0); const y = orb.yaw + n * (clamp(c.r * .16, -.16, .16) * (1 - c.drift) + c.drift * clamp(c.beta * .55, -.42, .42)), p = orb.pit - .155 + n * c.ax * -.0009; P1.set(-.14 + D.sway.x * n, 1.012 + body.lift + by + D.squat * n, -.385 + D.sway.z * n); A1.set(Math.cos(p) * Math.cos(y), Math.sin(p), -Math.cos(p) * Math.sin(y)).add(P1); D.roll = n * clamp(c.ay * -.0016, -.02, .02); return (W / H < 1 ? 86 : 66) + n * Math.min(11, v * .038); }
  const dt = Math.min(.1, D.cdt || 0); D.cdt = 0; const ez = k => 1 - Math.exp(-dt * k);
  if (D.wreck) { // prima lo scoppio, poi la camera insegue il pilota
    const t = D.wreck, a = D.wDir + .75 - Math.min(t, 14) * .11, d = 6.2 + Math.min(3.2, t * .9), k0 = Math.exp(-t * 3.2) * n * .16; D.roll = 0; cam.up.set(0, 1, 0).applyQuaternion(qc.copy(D.pose.quaternion).invert()); const fly = rag?.on && t > .30;
    const eye = tw.set(Math.cos(a) * d, 1.5 + Math.min(1.3, t * .35), Math.sin(a) * d).applyMatrix4(D.pose.matrix), look = tv.set(0, .8, 0).applyMatrix4(D.pose.matrix);
    if (fly) { const s = t - .3, p = rag.c, dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz); const g = l > .8 ? Math.atan2(dz, dx) : Math.atan2(rag.v.z, rag.v.x); if (D.fa === undefined) { D.fa = g; const s0 = c.at.d + 1.5 * Math.sign(c.at.d), q = b => Math.abs(s0 - Math.cos(b) * c.at.tz * 4 + Math.sin(b) * c.at.tx * 4); D.fs = q(g + 1.4) < q(g - 1.4) ? 1 : -1; } else if (l > .8) D.fa += Math.atan2(Math.sin(g - D.fa), Math.cos(g - D.fa)) * ez(3); const f = D.fa + D.fs * (1.75 - .95 * Math.min(1, s / 4)) - Math.max(0, s - 5) * .05 * D.fs, r = 3.9 + 1.6 * Math.exp(-s * .8); eye.set(p.x + Math.cos(f) * r, p.y + .75 + .7 * Math.exp(-s * .5), p.z + Math.sin(f) * r); look.copy(p); look.y += $('#wreck').hidden ? .05 : -.85; }
    if (!D.eye) { D.eye = P1.clone().applyMatrix4(D.pose.matrix); D.look = A1.clone().applyMatrix4(D.pose.matrix); } D.eye.lerp(eye, ez(fly ? 3.4 : 9)); D.look.lerp(look, ez(fly ? 8 : 12)); { const g = ground(D.eye.x, D.eye.z, camH) + .42; if (D.eye.y < g) D.eye.y = g; const q = locate(c.t, D.eye.x, D.eye.z, camH.hi), m = RAIL + (fly ? -.5 : 6); if (Math.abs(q.d) > m) { const k = (Math.abs(q.d) - m) * Math.sign(q.d); D.eye.x += q.tz * k; D.eye.z -= q.tx * k; } }
    P1.copy(D.eye).applyMatrix4(D.world.group.matrix); A1.copy(D.look).applyMatrix4(D.world.group.matrix); A1.y += Math.sin(T * 61) * k0; A1.z += Math.sin(T * 53) * k0; D.wf = (D.wf || 52) + ((fly ? 44 : 52) - (D.wf || 52)) * ez(2); return W / H < 1 ? D.wf + 16 : D.wf; }
  // inseguimento morbido: la camera ha una sua inerzia, segue la direzione di marcia e non il muso
  { const dr = n * c.drift, tr = Math.atan2(c.v, Math.max(6, Math.abs(c.u))), to = n * clamp((1 - dr) * c.r * .16 + (.25 + .35 * dr) * tr, -.62, .62), w = 5.2 - 2.9 * dr; const K = Math.max(1, Math.ceil(dt / .02)), h = dt / K; for (let i = 0; i < K; i++) { D.lagV = (D.lagV || 0) + ((to - D.lag) * w * w - 2 * w * (D.lagV || 0)) * h; D.lag += D.lagV * h; }
    if (D.cp === undefined || Math.abs(D.cp - c.pitch) > .5) { D.cp = c.pitch; D.cr = c.roll; } D.cp += (c.pitch - D.cp) * ez(4.5); D.cr += (c.roll * .4 - D.cr) * ez(4); D.cd = (D.cd ?? 6.3) + (6.3 + v * .005 + dr * .75 + clamp(c.ax * .035, -.3, .3) * n - (D.cd ?? 6.3)) * ez(2.6); D.cl = (D.cl || 0) + (dr - (D.cl || 0)) * ez(1.8); D.cw = (D.cw || 0) + (clamp(-c.r * v * .00035, -.035, .035) * n - (D.cw || 0)) * ez(2.4); }
  const y = D.lag + orb.yaw, d = D.cd, y2 = D.lag * .75; D.roll = D.cw; P1.set(-Math.cos(y) * d, 1.95 + by * 2 + D.squat * 1.5 + D.cl * .12 - orb.pit * 2, Math.sin(y) * d); A1.set(1.4 * Math.cos(y2), .95, -1.4 * Math.sin(y2));
  qc.copy(D.pose.quaternion).invert().multiply(qd.setFromEuler(ed.set(D.cr, c.psi, D.cp, 'YZX'))); P1.applyQuaternion(qc); A1.applyQuaternion(qc); cam.up.set(0, 1, 0).applyQuaternion(qc); return (W / H < 1 ? 66 : 48) + n * (Math.min(16, v * .062) + D.cl * 3);
}
function rideFrame(dt) {
  D.n = (D.n || 0) + 1; if (!D.cam && D.n % 2) { const a = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; renderer.setRenderTarget(mirror.rt); renderer.render(D.world.group, mirror.c); renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = a; }
  const cr = D.car; if (cfg.fx) D.world.shadows(cr.x, cr.y, cr.z, Math.cos(cr.psi), -Math.sin(cr.psi)); if (cfg.fx) D.post.render(scene, cam, D.world.group.matrix, dt, !still); else { cam.layers.enable(0); cam.layers.enable(2); renderer.render(scene, cam); } if (D.feet && !D.cam) drawFeet();
  D.ms += (dt * 1000 - D.ms) * .03; if (D.n % 90 === 0 && !window.__stop) { const o = D.q; if (D.ms > 24 && D.q > .5) D.q = Math.max(.5, D.q - .15); else if (D.ms < 14 && D.q < 1) D.q = Math.min(1, D.q + .1); if (o !== D.q) measure(); if (cfg.fx && D.q <= .5 && D.ms > 34) { gfx(0); toast('Grafica alleggerita per restare fluidi. Puoi riattivarla dal menu.'); } }
}
const gfx = v => { cfg.fx = v; if (!v) D.post.free(); D.post.first = true; document.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === v)); if (outside()) shape(); save(); measure(); }; document.querySelectorAll('[data-g]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.g === cfg.fx); b.onclick = () => { D.q = 1; D.ms = 16; gfx(+b.dataset.g); measure(); }; });
const pedals = () => { D.feet = !D.feet; $('#hud').classList.toggle('nofeet', !D.feet); $('#d-ped').setAttribute('aria-pressed', D.feet); }; $('#d-ped').setAttribute('aria-pressed', D.feet); $('#hud').classList.toggle('nofeet', !D.feet); $('#d-ped').onclick = pedals;
const view2 = () => { if (D.wreck) return; D.cam = +!D.cam; orb.yaw = orb.pit = 0; shape(); }, mute = () => { D.snd.mute(!D.snd.muted); document.querySelectorAll('.mute').forEach(b => { b.setAttribute('aria-pressed', D.snd.muted); }); };
$('#d-cam').onclick = view2; document.querySelectorAll('.mute').forEach(b => b.onclick = mute); $('#w-again').onclick = () => { if (!D.net) return again(); results(); $('#wreck').hidden = true; D.seen = 1; $('#res').hidden = false; }; $('#w-inv').onclick = () => { incidents(0); again(); }; set($('#p-exit'), 'Garage'); $('#w-exit').onclick = () => go('home'); const reset = () => { if (D.wreck) return; if (D.mode === 'free') repair(); D.car.reset(); };
// ---- garage: scelta del modello, del luogo e del tempo
const SWATCH = { colline: 'linear-gradient(#8fb3d9 48%,#b79d4c 49%,#5c7a35)', passo: 'linear-gradient(#5d86bf 30%,#dfe8f2 31% 48%,#4c6130 49%)', canyon: 'linear-gradient(#ecc49a 42%,#a8512d 43% 62%,#c98652)', costa: 'linear-gradient(#7fb4de 44%,#1f6f8f 45% 66%,#a89a5c 67%)', neve: 'linear-gradient(#a9bdd4 46%,#f0f5fa 47%)', citta: 'radial-gradient(circle at 30% 34%,#ffcf7a 0 11%,transparent 24%),radial-gradient(circle at 74% 44%,#ff9d5c 0 9%,transparent 20%),linear-gradient(#141a33,#3a2a3a)' };
$('#g-models').innerHTML = MODELS.map((m, i) => `<button id="car-${i}" data-i="${i}" aria-pressed="false">${profile(m, HULL, CAB)}<b></b><span>${m.t}</span></button>`).join('');
$('#g-scene').innerHTML = [`<button data-i="-1" aria-pressed="false"><i style="background:linear-gradient(#e9ebea 60%,#c3c9c6 61%)"></i>Studio</button>`, ...MAPS.map((m, i) => `<button data-i="${i}" aria-pressed="false"><i style="background:${SWATCH[m.id]}"></i>${m.n}</button>`)].join('');
const shown = {}; function garage() {
  const m = MODELS[cfg.model]; document.querySelectorAll('#g-models button').forEach((b, i) => { b.setAttribute('aria-pressed', i === cfg.model); set(b.querySelector('b'), i === cfg.model ? cfg.name : cfg.cars[MODELS[i].id]?.name || MODELS[i].n); }); document.querySelectorAll('#g-scene button').forEach(b => b.setAttribute('aria-pressed', cfg.bg ? +b.dataset.i === cfg.map : b.dataset.i === '-1')); { const g = $('#g-place'), s = $('#g-scene button[aria-pressed=true]'); if (s) { g.querySelector('i').style.background = s.querySelector('i').style.background; set(g.querySelector('b'), s.textContent); set(g.querySelector('small'), [st.night ? 'notte' : 'giorno', cfg.bg ? wxName()[cfg.wx].toLowerCase() : ''].filter(Boolean).join(', ')); } }
  set($('#g-d'), m.d); $('#g-facts').innerHTML = [[m.cv, 'CV'], [m.v, 'km/h'], [String(m.a).replace('.', ',') + ' s', '0-100']].map(f => `<div><dd>${f[0]}</dd><dt>${f[1]}</dt></div>`).join(''); $('#g-bars').innerHTML = ['Velocità', 'Scatto', 'Tenuta', 'Derapata'].map((n, i) => `<li><span>${n}</span><i><b style="transform:scaleX(${m.bars[i] / 100})"></b></i></li>`).join('');
  if (shown.m !== cfg.model) { shown.m = cfg.model; const b = $('#car-' + cfg.model), l = $('#g-models'); l.scrollTo({ left: b.offsetLeft - (l.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); }
}
function labels() { const w = wxName(); document.querySelectorAll('[data-w]').forEach(b => { set(b, w[+b.dataset.w]); b.setAttribute('aria-pressed', +b.dataset.w === cfg.wx); }); document.querySelectorAll('.sum').forEach(e => set(e, [st.night ? 'Notte' : 'Giorno', w[cfg.wx].toLowerCase(), cfg.crash ? 'danni realistici' : 'invincibile'].join(', '))); if (st.view === 'home') garage(); }
const veil = async fn => { cv.classList.add('swap'); await new Promise(q => setTimeout(q, still ? 20 : 230)); try { await fn(); } finally { await wait(); cv.classList.remove('swap'); } };
// cambio di modello: sfuma, rimonta la carrozzeria, riappare
async function pick(i) {
  i = (i + MODELS.length) % MODELS.length; if (D.on || D.busy || busy || i === cfg.model) return; D.busy = true; save(); for (const k of ['doorL', 'doorR', 'hood', 'deck', 'wing', 'ex']) st[k] = cur[k] = 0; adopt(i); garage();
  try { await veil(async () => { await wait(); mount(i); seat(); apply(true); shape(); setEnv(); sync(); step(.016); fine.n = 0; draw1(); }); } catch (e) { console.error(e); toast('Questo modello non si è caricato. Riprova.'); } D.busy = false; labels();
}
// cambio di sfondo
async function scenery(i, first) {
  if (D.on || D.busy || busy) return; D.busy = true; if (i < 0) cfg.bg = 0; else { cfg.bg = 1; cfg.map = i; } save(); garage(); const note = $('#g-load'); if (i >= 0 && D.world?.map !== MAPS[i]) { set(note, 'Preparo ' + MAPS[i].n + '…'); note.hidden = false; await new Promise(q => setTimeout(q, 40)); }
  try { await veil(async () => { if (i < 0) { studioOn(); } else { await loadMap(); mapMenu(); park(); } step(.016); fine.n = 0; draw1(); }); } catch (e) { console.error(e); cfg.bg = 0; land = false; studioOn(); toast('Il paesaggio non si è caricato: resto in studio.'); } note.hidden = true; D.busy = false; labels(); fine.free(); poke(14);
}
// ---- incidenti sì o no, e pannello dei suoni
function incidents(v) { cfg.crash = v; save(); document.querySelectorAll('[data-crash]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.crash === v)); $('#hud').classList.toggle('safe', !v); if (!v && D.on && !D.wreck) repair(); if (v && D.on && dmg.id === undefined) arm(); labels(); }
document.querySelectorAll('[data-crash]').forEach(b => b.onclick = () => incidents(+b.dataset.crash));
const VOICE = { tutto: 'Volume generale', motore: 'Motore', rivali: 'Avversari', pioggia: 'Pioggia', aria: 'Vento e strada', gomme: 'Gomme', effetti: 'Urti e segnali' }, mixer = $('#mixer'); let backTo = null;
$('#x-list').innerHTML = Object.entries(VOICE).map(([k, n]) => `<label><span>${n}</span><output id="xo-${k}"></output><input type="range" min="0" max="100" step="5" data-v="${k}" id="x-${k}"></label>`).join('');
const faders = () => { for (const k in VOICE) { const e = $('#x-' + k); e.value = cfg.mix[k]; e.style.setProperty('--v', cfg.mix[k] + '%'); set($('#xo-' + k), cfg.mix[k] ? cfg.mix[k] + '%' : 'Muto'); } }; faders();
const hear = k => D.snd.preview(k, () => !!D.pause || !D.on).catch(() => { });
$('#x-list').addEventListener('input', e => { const k = e.target.dataset.v; cfg.mix[k] = +e.target.value; faders(); if (D.snd.muted) mute(); if (performance.now() > (hear.t || 0)) { hear.t = performance.now() + 220; hear(k); } }); $('#x-list').addEventListener('change', e => { save(); hear(e.target.dataset.v); });
const tab = n => { document.querySelectorAll('#x-tabs button').forEach(b => { const o = b.dataset.tab === n; b.setAttribute('aria-selected', o); b.tabIndex = o ? 0 : -1; }); document.querySelectorAll('.xp').forEach(p => p.hidden = p.id !== 'xp-' + n); }, sounds = (o, n) => { mixer.hidden = !o; if (o) { tab(n || 'audio'); labels(); sync(); backTo = document.activeElement; $('#x-close').focus({ preventScroll: true }); } else backTo?.focus?.({ preventScroll: true }); };
$('#x-close').onclick = () => sounds(false); $('#x-reset').onclick = () => { Object.assign(cfg.mix, MIX); save(); faders(); hear('tutto'); }; mixer.addEventListener('click', e => { if (e.target === mixer) sounds(false); }); mixer.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') sounds(false); else if (e.target.role === 'tab' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const l = [...document.querySelectorAll('#x-tabs button')], b = l[(l.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : 3)) % 4]; tab(b.dataset.tab); b.focus(); } else if (e.key === 'Tab') { const l = [...mixer.querySelectorAll('button,input')].filter(b => b.offsetParent && b.tabIndex >= 0), i = l.indexOf(e.target); if (e.shiftKey ? i <= 0 : i === l.length - 1) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); } } });
$('#x-tabs').onclick = e => { const b = e.target.closest('button'); if (b) tab(b.dataset.tab); };
document.querySelectorAll('.set').forEach(b => b.onclick = () => sounds(true, b.dataset.open));
const mapMenu = () => document.querySelectorAll('#m-maps button').forEach((o, i) => o.setAttribute('aria-pressed', i === cfg.map));
$('#g-models').onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); }; $('#g-scene').onclick = e => { const b = e.target.closest('button'); if (b && (cfg.bg ? +b.dataset.i !== cfg.map : b.dataset.i !== '-1')) scenery(+b.dataset.i); };
document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { const v = +b.dataset.w; if (v && !cfg.bg && !D.on) { cfg.wx = 1; scenery(cfg.map); return; } storm(v); if (D.pause) { D.storm = v; air(); step(.001); rideFrame(.016); } }); $('#g-edit').onclick = () => go('ext'); $('#g-go').onclick = enter;
// ---- comandi a schermo: pollici sui pedali, volante o frecce, vibrazione
const buzz = ms => { if (coarse) try { navigator.vibrate?.(ms); } catch { } };
document.querySelectorAll('#touch button[data-t]').forEach(b => { const n = b.dataset.t, f = v => e => { e.preventDefault(); if (v) { try { b.setPointerCapture(e.pointerId); } catch { } buzz(8); } b.classList.toggle('on', !!v); D.tap[n] = v; }; b.addEventListener('pointerdown', f(1)); for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(e, f(0)); b.addEventListener('contextmenu', e => e.preventDefault()); });
{ const w = $('#t-wheel'), g = w.querySelector('g'); let id = null, x0 = 0; const turnTo = v => { D.tap.left = v < 0 ? -v : 0; D.tap.right = v > 0 ? v : 0; g.style.transform = `rotate(${v * 95}deg)`; }; w.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; x0 = e.clientX; try { w.setPointerCapture(id); } catch { } g.style.transition = 'none'; }); w.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const v = clamp((e.clientX - x0) / 82, -1, 1); turnTo(Math.sign(v) * Math.abs(v) ** 1.25); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) w.addEventListener(n, e => { if (e.pointerId !== id) return; id = null; g.style.transition = ''; turnTo(0); }); }
const controls = () => { const h = $('#hud'); h.classList.toggle('wheel', !!cfg.steer); h.classList.toggle('auto', !!cfg.auto); document.querySelectorAll('[data-steer]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.steer === cfg.steer)); document.querySelectorAll('[data-auto]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.auto === cfg.auto)); };
document.querySelectorAll('[data-steer]').forEach(b => b.onclick = () => { cfg.steer = +b.dataset.steer; save(); controls(); }); document.querySelectorAll('[data-auto]').forEach(b => b.onclick = () => { cfg.auto = +b.dataset.auto; save(); controls(); }); controls();
// ---- stanza fra amici
let room = null; const party = $('#party'), ymsg = t => set($('#y-msg'), t), PUB = /(^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) && window.top === window, link = () => location.origin + location.pathname + '?stanza=' + room.code;
const mine = () => ({ n: nick(cfg.nick), m: cfg.model, c: '#' + goal.paint.getHexString(), w: cfg.wing, st: cfg.stripe ? cfg.stripe - 1 : -1 });
function openParty() { if (D.on) go('home'); party.hidden = false; $('#y-off').hidden = PUB; lobby(); if (!coarse) (room ? $('#y-close') : $('#y-name')).focus({ preventScroll: true }); }
const shutParty = () => { party.hidden = true; }; $('#y-close').onclick = shutParty; party.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') shutParty(); }); document.querySelectorAll('.pty').forEach(b => b.onclick = openParty);
$('#y-name').value = cfg.nick = nick(cfg.nick); $('#y-car').innerHTML = MODELS.map((m, i) => `<option value="${i}">${m.n}, ${m.t.toLowerCase()}</option>`).join(''); $('#y-map').innerHTML = MAPS.map((m, i) => `<option value="${i}">${m.n}</option>`).join('');
function lobby() {
  const r = room; $('#y-in').hidden = !!r || !PUB; $('#y-room').hidden = !r; set($('#g-party span'), r ? `Stanza ${r.code}, ${r.list.length} ${r.list.length === 1 ? 'pilota' : 'piloti'}` : 'Gioca con gli amici'); if (!r) return;
  set($('#y-c'), r.code); set($('#y-share'), navigator.share && coarse ? 'Invita gli amici' : 'Copia il link di invito'); set($('#y-n'), `Piloti, ${r.list.length} su ${MAX}`); $('#y-list').innerHTML = r.list.map(q => `<li><i style="background:${q.c}"></i><b>${esc(q.n)}${q.id === r.id ? ' (tu)' : ''}</b><span>${MODELS[q.m].n}</span></li>`).join('');
  $('#y-car').value = cfg.model; $('#y-map').value = cfg.map; $('#y-set').hidden = !r.host; document.querySelectorAll('#y-lev button').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === (cfg.bots ?? 'medio'))); $('#y-go').disabled = !!r.racing; set($('#y-go'), r.racing ? 'Gara in corso' : 'Inizia la gara'); if (!r.host) ymsg(r.racing ? 'Gara in corso: entri alla prossima.' : `Aspetta che ${r.list.find(q => q.id === 0)?.n || 'chi ha creato la stanza'} inizi la gara.`);
}
const WHY = { 'peer-unavailable': 'Questa stanza non esiste più. Chiedi un link nuovo.', piena: 'La stanza è piena: ci stanno sei piloti.', versione: 'Ricarica la pagina: c’è una versione nuova del gioco.' }, HOOK = {
  lobby, start: m => begin(m).catch(e => { console.error(e); toast('La gara non è partita. Riprova.'); }), go() { if (D.net) { D.net.t0 = room.t0; $('#h-big').hidden = true; big('Pronti', 1500); } }, state(s) { const r = D.net && D.race?.cars.find(c => c.slot === s.slot); if (r?.remote && (!r.net || s.t >= r.net.t)) r.net = s; },
  waiting: l => D.net && big('Aspetto ' + l.join(', '), 99999), left(q) { toast(q.n + ' è uscito dalla stanza.'); const r = D.net && D.race.cars.find(c => c.id === q.id && c.human); if (r) { r.remote = r.human = false; r.net = null; r.react = 0; r.yr = r.loss = 0; } },
  end() { if (D.net) { go('home'); openParty(); toast('La gara è finita: si torna nella stanza.'); } }, closed(w) { const was = room; room = null; clearInterval(pulse.t); if (D.net) go('home'); lobby(); if (w && was) { openParty(); ymsg(w === 'chiusa' ? 'Chi aveva creato la stanza l’ha chiusa.' : 'Collegamento perso con la stanza.'); } },
};
async function connect(code) {
  cfg.nick = nick($('#y-name').value); if (!cfg.nick) { ymsg('Scrivi prima il tuo nome.'); $('#y-name').focus(); return; } save(); sound(); const r = new Room(mine(), HOOK), b = [$('#y-new'), $('#y-join')]; b.forEach(e => e.disabled = true); ymsg(code ? 'Entro nella stanza…' : 'Creo la stanza…');
  try { if (code) { room = r; await r.join(code); } else { await r.create(); room = r; } ymsg(''); lobby(); clearInterval(pulse.t); pulse.t = setInterval(pulse, 66); } catch (e) { room = null; r.on = { ...HOOK, closed() { } }; r.close(); lobby(); ymsg(WHY[e.type || e.message] || 'Non riesco a collegarmi. Controlla la connessione e riprova.'); } b.forEach(e => e.disabled = false);
}
$('#y-new').onclick = () => connect(); $('#y-in').onsubmit = e => { e.preventDefault(); const c = $('#y-code').value.trim().toUpperCase(); if (/^[A-Z]{5}$/.test(c)) connect(c); else { ymsg('Il codice ha cinque lettere.'); $('#y-code').focus(); } };
$('#y-share').onclick = async () => { const u = link(); try { if (navigator.share && coarse) await navigator.share({ title: 'Concept Cars', text: 'Entra nella mia stanza e corri con me', url: u }); else { await navigator.clipboard.writeText(u); set($('#y-share'), 'Link copiato'); setTimeout(lobby, 2000); } } catch (e) { if (e?.name === 'AbortError') return; const i = $('#y-link'); i.hidden = false; i.value = u; i.focus(); i.select(); } };
$('#y-out').onclick = () => { const r = room; room = null; clearInterval(pulse.t); r?.close(); lobby(); ymsg(''); }; $('#y-car').onchange = async e => { await pick(+e.target.value); lobby(); }; $('#y-map').onchange = e => { cfg.map = +e.target.value; save(); mapMenu(); if (cfg.bg) scenery(cfg.map); }; $('#y-lev').onclick = e => { const b = e.target.closest('button'); if (b) { cfg.bots = b.dataset.b; save(); lobby(); } };
$('#y-go').onclick = () => {
  if (D.busy) return; const l = [...room.list].sort(() => Math.random() - .5), n = (cfg.bots ?? 'medio') ? MAX - l.length : 0, grid = [...WHO.slice(0, n).map((w, i) => ({ id: -1 - i, bot: true, n: w.n, c: w.c, m: w.m, w: MODELS[w.m].def.wing, st: w.st, k: w.k })), ...l];
  room.start({ map: cfg.map, lev: cfg.bots || 'medio', wx: cfg.wx, night: +!!(st.night || MAPS[cfg.map].night), crash: cfg.crash }, grid);
};
async function begin(m) {
  const r = room, s = m.set || {}, slot = m.grid.findIndex(g => g.id === r.id); if (slot < 0) return; while (D.busy || busy) await new Promise(q => setTimeout(q, 80)); if (room !== r) return; if (D.on) go('home'); shutParty(); sounds(false); D.kept = { crash: cfg.crash }; D.nite = +!!st.night;
  cfg.map = clamp(s.map | 0, 0, MAPS.length - 1); cfg.wx = +!!s.wx; cfg.crash = +!!s.crash; D.level = ['facile', 'medio', 'difficile'].includes(s.lev) ? s.lev : 'medio'; await enter(); if (!D.on || room !== r) { if (room !== r && D.on) go('home'); return; }
  D.net = { host: r.host, slot, t0: null }; $('#hud').classList.add('net'); set($('#p-exit'), 'Esci dalla gara'); incidents(cfg.crash); storm(cfg.wx); D.storm = cfg.wx; air(); light(+!!s.night);
  crew(m.grid.map((g, i) => ({ ...g, slot: i, human: !g.bot, k: g.k || 1, remote: !(g.bot && r.host) })).filter(g => g.slot !== slot)); face(); repair(); D.race.clk = () => D.net?.t0 == null ? -99 : (r.now() - D.net.t0) / 1000; D.race.wall = () => r.now(); D.race.prep(D.level, slot); D.car.thr = D.car.brk = 0; mode('race'); big('Aspetto gli altri', 99999); step(.016); rideFrame(.016); if (r.t0 != null) HOOK.go(); r.ready();
}
// quindici volte al secondo parte il mio stato; l'arbitro lo unisce a quello di tutti e lo rimanda
function pulse() {
  const r = room; if (!r) return; if (!D.on && !D.busy) { const k = JSON.stringify(mine()); if (pulse.k !== k) { pulse.k = k; r.profile(mine()); } } if (!D.net || D.net.t0 == null) return; const R = D.race, t = r.now(); const me = pack(R.wire(R.me, D.net.slot, t));
  if (!r.host) { if (r.up?.open) r.up.send({ k: 's', r: r.run, s: me }); return; } r.cast({ k: 's', r: r.run, c: [me, ...R.cars.map(c => c.remote ? c.net && pack(c.net) : pack(R.wire(c, c.slot, t))).filter(Boolean)] });
}
function backToRoom() { const h = room?.host; go('home'); if (h) room.end(); openParty(); }
addEventListener('pagehide', () => room?.close()); { const q = new URLSearchParams(location.search).get('stanza')?.toUpperCase(); if (q && /^[A-Z]{5}$/.test(q)) { $('#y-code').value = q; $('#y-in').classList.add('inv'); setTimeout(() => { openParty(); ymsg('Scrivi il tuo nome e premi Entra.'); }, 400); } }
// ---- pausa e schermo intero
function pause(v = !D.pause) { if (!D.on || D.mode === 'menu' || !$('#res').hidden || D.wreck) return; if (D.net) { v = v === !D.pause ? !D.soft : v; D.soft = v; } else D.pause = v; D.key = {}; D.tap = {}; $('#pause').hidden = !v; $('#hud').classList.toggle('paused', !!v); const x = D.net ? null : D.snd.ctx; if (x) v ? x.suspend() : x.resume(); if (v) $('#p-go').focus({ preventScroll: true }); else cv.focus({ preventScroll: true }); }
const resume = () => pause(false); $('#d-pause').onclick = () => pause(true); $('#p-go').onclick = resume; $('#p-again').onclick = () => { resume(); D.mode === 'race' ? gara() : free(); }; $('#p-menu').onclick = () => { resume(); menu(); }; $('#p-exit').onclick = () => { if (D.net) return backToRoom(); resume(); go('home'); };
$('#p-reset').onclick = () => { resume(); reset(); };
if (document.fullscreenEnabled || document.webkitFullscreenEnabled) document.querySelectorAll('.full').forEach(b => { b.hidden = false; b.onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else { await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => { }); } } catch { toast('Lo schermo intero non è disponibile qui.'); } }; });
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => { if (n === 'gesturestart' || coarse) e.preventDefault(); }, { passive: false });
const CODES = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight'];
addEventListener('keydown', e => { if (!D.on || e.ctrlKey || e.metaKey || e.altKey) return; if (D.mode === 'menu') { if (e.key === 'Escape') go('home'); return; } if (e.key === 'Escape') { pause(); return; } if (D.pause || D.soft) return; if (CODES.includes(e.code)) { if (e.code === 'Space' && e.target.closest?.('#hud button')) return; e.preventDefault(); D.key[e.code] = 1; return; } if (e.repeat) return; if (e.code === 'KeyC') view2(); else if (e.code === 'KeyM') mute(); else if (e.code === 'KeyR') reset(); else if (e.code === 'KeyP') pedals(); else if (e.code === 'KeyN') light(+!st.night); else if (e.code === 'KeyT') storm(+!cfg.wx); });
addEventListener('keyup', e => { D.key[e.code] = 0; }); addEventListener('blur', () => { D.key = {}; D.tap = {}; }); document.addEventListener('visibilitychange', () => { D.key = {}; const x = D.snd.ctx; if (x) document.hidden ? x.suspend() : D.pause || x.resume(); if (document.hidden && D.on && coarse) pause(true); });

seat(); setEnv(); apply(true); cards(); measure(); sync(); scr.drawCluster(); renderer.shadowMap.needsUpdate = true; sh = shift; if (still) want(), pos.copy(P1);
Promise.all(MODELS.map(m => document.fonts?.load(`${m.font.w} 40px ${m.font.f}`).catch(() => { }))).then(() => { badge(); scr.drawCluster(); scr.drawTablet(); poke(); });
await wait(); root.classList.add('ready'); requestAnimationFrame(t => { last = t; frame(t); }); labels(); incidents(cfg.crash); if (cfg.bg && !window.__studio) setTimeout(() => scenery(cfg.map, 1), 60);
window.__car = { get room() { return room; }, openParty, dmg, bump, get rag() { return rag; }, driver, smash, repair, incidents, sounds, pick, scenery, storm, pause, park, mount, shells, body, wx, draw1, MODELS, WU, mirror, gfx, D2: D, loadMap, play, MAPS, cam, scene, rr: (a, b) => renderer.render(a, b), info: renderer.info, gara, free, menu, results, pedals, driver, D, enter, rideFrame, view2, photo, fine, refine, poke, where: (u, v) => { tv.set((u - .5) * .336, (v - .5) * .21, 0); cabin.tablet.localToWorld(tv).project(cam); return [(tv.x + 1) * W / 2, (1 - tv.y) * H / 2]; }, st, cfg, go, step, sync, start, apply, cards, scr, ACT, orb, renderer, draw: (n = 0) => { base(); fine.n = 0; renderer.shadowMap.needsUpdate = true; draw1(); spots(); for (let i = 0; i < n; i++) refine(); } };
