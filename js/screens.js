// Schermi: strumentazione e tablet con navigatore, musica, clima
import { canvas, tex } from './materials.js';

const F = '"Red Hat Display", system-ui, sans-serif', GOLD = '#e2b661';
let ROUTE = [[300, 1500], [300, 1180], [620, 1180], [620, 860], [980, 860], [980, 560], [1300, 560], [1300, 240], [1560, 240]];
const lens = R => R.slice(1).map((p, i) => Math.hypot(p[0] - R[i][0], p[1] - R[i][1]));
let SEG = lens(ROUTE), LEN = SEG.reduce((a, b) => a + b); const TOWN = ROUTE;
const TRACKS = [['Notte sul lago', 'Sessione dimostrativa', 214], ['Curva d’oro', 'Sessione dimostrativa', 187], ['Settima marcia', 'Sessione dimostrativa', 242]];
export const AMBIENT = [['Ambra', '#ffb35c'], ['Ghiaccio', '#8fd6ff'], ['Rubino', '#ff4b4b'], ['Smeraldo', '#4fe0a0'], ['Ametista', '#b78bff']];

export class Screens {
  constructor() {
    this.s = { on: false, speed: 0, rpm: 0, dist: 0, app: 'map', tl: 21, tr: 21.5, track: 0, play: true, pos: 48, ambient: 0, zoom: 1, sweep: 0, night: false };
    this.c1 = canvas(1024, 384, () => {}); this.c2 = canvas(1280, 800, () => {}); this.clusterTex = tex(this.c1); this.tabletTex = tex(this.c2); this.hits = []; this.onAmbient = () => {};
    this.city = canvas(1800, 1800, (c, w) => {
      c.fillStyle = '#1d232b'; c.fillRect(0, 0, w, w); let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
      c.fillStyle = '#1f3a33'; c.beginPath(); c.roundRect(690, 930, 220, 200, 30); c.fill(); c.beginPath(); c.roundRect(1070, 250, 170, 250, 30); c.fill();
      c.strokeStyle = '#234a66'; c.lineWidth = 90; c.lineCap = 'round'; c.beginPath(); c.moveTo(-50, 700); c.bezierCurveTo(400, 560, 600, 420, 760, -50); c.stroke();
      for (let i = 0; i < 380; i++) { const x = 20 + Math.floor(R() * 22) * 80, y = 20 + Math.floor(R() * 22) * 80, a = 24 + R() * 28; c.fillStyle = R() < .5 ? '#2a323c' : '#262d36'; c.fillRect(x + 14, y + 14, a, 24 + R() * 28); }
      c.lineCap = 'butt'; for (let k = 0; k < 23; k++) { const big = k % 4 === 3; c.strokeStyle = big ? '#59636f' : '#38414c'; c.lineWidth = big ? 20 : 9; const q = 60 + k * 80; c.beginPath(); c.moveTo(q, 0); c.lineTo(q, w); c.moveTo(0, q); c.lineTo(w, q); c.stroke(); }
      c.strokeStyle = '#59636f'; c.lineWidth = 24; c.lineJoin = 'round'; c.beginPath(); ROUTE.forEach(p => c.lineTo(...p)); c.stroke();
    });
  }
  // passa dalla città dimostrativa al circuito vero e viceversa
  setRoute(R, img) { this.town ||= this.city; ROUTE = R || TOWN; SEG = lens(ROUTE); LEN = SEG.reduce((a, b) => a + b); this.city = img || this.town; this.nav = null; this.s.dist = 0; }
  at(d) { d = ((d % LEN) + LEN) % LEN; for (let i = 0; i < SEG.length; i++) { if (d <= SEG[i]) { const a = ROUTE[i], b = ROUTE[i + 1], t = d / SEG[i]; return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, a: Math.atan2(b[1] - a[1], b[0] - a[0]), i, left: SEG[i] - d }; } d -= SEG[i]; } }
  map(c, x, y, w, h, z, r = 0) {
    const p = this.at(this.s.dist), q = this.at(Math.max(0, this.s.dist % LEN - 40)); let d = p.a - q.a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const run = SEG[p.i] - p.left, k = p.i ? Math.min(1, run / 40) : 1, ang = q.a + d * (run < 40 ? k : 1);
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, r); c.clip(); c.fillStyle = '#1d232b'; c.fillRect(x, y, w, h); c.translate(x + w / 2, y + h * .66); c.scale(z, z); c.rotate(-Math.PI / 2 - ang); c.translate(-p.x, -p.y); c.drawImage(this.city, 0, 0);
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#3d2c10'; c.lineWidth = 20; const pth = () => { c.beginPath(); c.moveTo(p.x, p.y); ROUTE.slice(p.i + 1).forEach(q => c.lineTo(...q)); c.stroke(); }; pth(); c.strokeStyle = GOLD; c.lineWidth = 13; pth(); c.restore();
    c.save(); c.translate(x + w / 2, y + h * .66); c.fillStyle = '#fff'; c.shadowColor = '#000a'; c.shadowBlur = 14; c.beginPath(); c.moveTo(0, -26); c.lineTo(20, 22); c.lineTo(0, 11); c.lineTo(-20, 22); c.fill(); c.restore(); return p;
  }
  turn(p) { if (this.nav) return [this.nav.text, this.nav.dir]; const n = ROUTE[p.i + 2], a = ROUTE[p.i], b = ROUTE[p.i + 1]; if (!n) return ['Arrivo', 0]; const cr = (b[0] - a[0]) * (n[1] - b[1]) - (b[1] - a[1]) * (n[0] - b[0]); return cr > 0 ? ['Svolta a destra', 1] : ['Svolta a sinistra', -1]; }
  arrow(c, x, y, s, dir) { c.save(); c.translate(x, y); c.scale(dir || 1, 1); c.strokeStyle = GOLD; c.lineWidth = s * .16; c.lineCap = c.lineJoin = 'round'; c.beginPath(); if (dir) { c.moveTo(-s * .3, s * .5); c.lineTo(-s * .3, -s * .05); c.quadraticCurveTo(-s * .3, -s * .25, -s * .1, -s * .25); c.lineTo(s * .4, -s * .25); c.moveTo(s * .18, -s * .48); c.lineTo(s * .42, -s * .25); c.lineTo(s * .18, -s * .02); } else { c.arc(0, 0, s * .3, 0, 7); } c.stroke(); c.restore(); }
  txt(c, s, x, y, z, w = 500, col = '#fff', al = 'left') { c.font = `${w} ${z}px ${F}`; c.fillStyle = col; c.textAlign = al; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); }
  gauge(c, x, y, r, f, val, unit, labels) {
    const a0 = Math.PI * .78, a1 = Math.PI * 2.22; c.lineCap = 'butt'; c.lineWidth = 12; c.strokeStyle = '#26282d'; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke();
    const g = c.createLinearGradient(x - r, y, x + r, y); g.addColorStop(0, '#7a5a22'); g.addColorStop(1, '#ffd98a'); c.strokeStyle = g; c.beginPath(); c.arc(x, y, r, a0, a0 + (a1 - a0) * f); c.stroke();
    labels.forEach((l, i) => { const a = a0 + (a1 - a0) * i / (labels.length - 1), on = i / (labels.length - 1) <= f + .001; c.strokeStyle = on ? '#fff' : '#5c6068'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14)); c.lineTo(x + Math.cos(a) * (r - 24), y + Math.sin(a) * (r - 24)); c.stroke(); c.textBaseline = 'middle'; c.font = `500 17px ${F}`; c.textAlign = 'center'; c.fillStyle = on ? '#fff' : '#7d828b'; c.fillText(l, x + Math.cos(a) * (r - 42), y + Math.sin(a) * (r - 42)); });
    this.txt(c, val, x, y + 20, 62, 700, '#fff', 'center'); this.txt(c, unit, x, y + 50, 19, 500, '#9ba1ab', 'center');
  }
  drawCluster() {
    const c = this.c1.getContext('2d'), s = this.s, k = s.sweep; c.fillStyle = '#060708'; c.fillRect(0, 0, 1024, 384);
    if (!s.on) { this.txt(c, 'Premi il pulsante Start', 512, 205, 34, 500, '#a98a4e', 'center'); this.clusterTex.needsUpdate = true; return; }
    const p = this.map(c, 330, 0, 364, 384, 1.05); for (const [a, b, x] of [[1, 0, 330], [0, 1, 604]]) { const g = c.createLinearGradient(x, 0, x + 90, 0); g.addColorStop(0, `rgba(6,7,8,${a})`); g.addColorStop(1, `rgba(6,7,8,${b})`); c.fillStyle = g; c.fillRect(x, 0, 91, 384); }
    this.gauge(c, 180, 205, 158, Math.max(k, s.speed / 360), Math.round(s.speed) + '', 'km/h', [0, 60, 120, 180, 240, 300, 360]); this.gauge(c, 844, 205, 158, Math.max(k, s.rpm / 9000), (s.rpm / 1000).toFixed(1), 'giri × 1000', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const t = this.turn(p); c.fillStyle = '#0b0d10dd'; c.beginPath(); c.roundRect(397, 16, 230, 58, 29); c.fill(); this.arrow(c, 430, 46, 30, t[1]); this.txt(c, (this.nav ? this.nav.m : Math.max(10, Math.round(p.left / 10) * 10)) + ' m', 460, 55, 26, 700);
    const gear = s.gear ? s.gear : s.speed < 2 ? 'P' : 'D' + Math.min(8, 1 + Math.floor(s.speed / 45)); this.txt(c, gear, 512, 362, 30, 700, GOLD, 'center'); this.clusterTex.needsUpdate = true;
  }
  drawTablet() {
    const c = this.c2.getContext('2d'), s = this.s, H = this.hits = []; c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, 1280, 800); const hit = (x, y, w, h, f) => H.push([x, y, w, h, f]);
    const tabs = [['map', 'Mappa'], ['music', 'Musica'], ['climate', 'Clima']];
    tabs.forEach(([id, l], i) => { const x = 40 + i * 230, on = s.app === id; c.fillStyle = on ? GOLD : '#1b1d21'; c.beginPath(); c.roundRect(x, 700, 214, 76, 38); c.fill(); this.txt(c, l, x + 107, 749, 31, 700, on ? '#17130a' : '#d9dce1', 'center'); hit(x, 690, 214, 110, () => s.app = id); });
    this.txt(c, s.tl.toFixed(1) + '°', 1050, 751, 34, 700, '#fff', 'right'); this.txt(c, s.tr.toFixed(1) + '°', 1230, 751, 34, 700, '#fff', 'right'); c.fillStyle = '#3a3d43'; c.fillRect(1090, 715, 2, 48);
    if (s.app === 'map') {
      const p = this.map(c, 0, 0, 1280, 676, 1.55 * s.zoom), t = this.turn(p); c.fillStyle = '#0e1013ee'; c.beginPath(); c.roundRect(36, 36, 430, 148, 30); c.fill(); this.arrow(c, 104, 112, 74, t[1]); this.txt(c, (this.nav ? this.nav.m : Math.max(10, Math.round(p.left / 10) * 10)) + ' m', 172, 102, 50, 800); this.txt(c, t[0], 172, 146, 29, 500, '#c5cad2');
      const rem = this.nav ? this.nav.rem : (LEN - s.dist % LEN) / 100; c.fillStyle = '#0e1013ee'; c.beginPath(); c.roundRect(36, 540, 400, 104, 30); c.fill(); this.txt(c, this.nav ? 'Traguardo' : 'Belvedere', 68, 585, 31, 700); this.txt(c, `${Math.max(1, Math.round(rem * 1.2))} min · ${rem.toFixed(1).replace('.', ',')} km`, 68, 624, 27, 500, GOLD);
      [['+', 1.25, 440], ['−', .8, 548]].forEach(([l, k, y]) => { c.fillStyle = '#0e1013ee'; c.beginPath(); c.roundRect(1148, y, 96, 96, 30); c.fill(); this.txt(c, l, 1196, y + 66, 54, 500, '#fff', 'center'); hit(1140, y - 6, 112, 108, () => s.zoom = Math.min(1.9, Math.max(.6, s.zoom * k))); });
    } else if (s.app === 'music') {
      const t = TRACKS[s.track], g = c.createLinearGradient(70, 90, 500, 560); g.addColorStop(0, '#d8a448'); g.addColorStop(1, '#3b1d12'); c.fillStyle = g; c.beginPath(); c.roundRect(70, 90, 480, 480, 36); c.fill(); c.strokeStyle = '#fff5'; c.lineWidth = 3; for (let i = 1; i < 9; i++) { c.beginPath(); c.arc(310 + s.track * 40, 330, i * 26, 0, 7); c.stroke(); }
      this.txt(c, t[0], 620, 190, 58, 800); this.txt(c, t[1], 620, 242, 31, 500, '#9ba1ab');
      for (let i = 0; i < 30; i++) { const h = 14 + (s.play ? 70 * Math.abs(Math.sin(s.pos * 3.1 + i * .9) * Math.sin(s.pos * 1.7 + i * .37)) : 8); c.fillStyle = i / 30 < s.pos / t[2] ? GOLD : '#3a3d43'; c.beginPath(); c.roundRect(620 + i * 19.6, 345 - h / 2, 11, h, 5); c.fill(); }
      const mm = q => Math.floor(q / 60) + ':' + String(Math.floor(q % 60)).padStart(2, '0'); this.txt(c, mm(s.pos), 620, 440, 27, 500, '#9ba1ab'); this.txt(c, mm(t[2]), 1205, 440, 27, 500, '#9ba1ab', 'right');
      const next = d => { s.track = (s.track + d + 3) % 3; s.pos = 0; }; c.fillStyle = GOLD; c.beginPath(); c.arc(912, 535, 58, 0, 7); c.fill(); c.fillStyle = '#17130a'; if (s.play) { c.fillRect(890, 511, 15, 48); c.fillRect(919, 511, 15, 48); } else { c.beginPath(); c.moveTo(895, 508); c.lineTo(940, 535); c.lineTo(895, 562); c.fill(); }
      c.fillStyle = '#fff'; for (const d of [-1, 1]) { const x = 912 + d * 150; c.beginPath(); c.moveTo(x - 20 * d, 510); c.lineTo(x + 16 * d, 535); c.lineTo(x - 20 * d, 560); c.fill(); c.fillRect(x + (d > 0 ? 17 : -24), 510, 7, 50); hit(x - 70, 470, 140, 130, () => next(d)); } hit(842, 465, 140, 140, () => s.play = !s.play);
    } else {
      [['tl', 'Guidatore', 80], ['tr', 'Passeggero', 680]].forEach(([k, l, x]) => { this.txt(c, l, x, 120, 33, 500, '#9ba1ab'); this.txt(c, s[k].toFixed(1) + '°', x + 260, 290, 116, 800, '#fff', 'center'); [['−', -.5, x], ['+', .5, x + 420]].forEach(([t, d, X]) => { c.fillStyle = '#1b1d21'; c.beginPath(); c.roundRect(X, 200, 100, 100, 50); c.fill(); this.txt(c, t, X + 50, 268, 52, 500, '#fff', 'center'); hit(X - 20, 180, 140, 140, () => s[k] = Math.min(28, Math.max(16, s[k] + d))); }); });
      this.txt(c, 'Luce d’ambiente', 80, 440, 33, 500, '#9ba1ab'); AMBIENT.forEach(([n, col], i) => { const x = 130 + i * 230; c.fillStyle = col; c.beginPath(); c.arc(x, 530, 44, 0, 7); c.fill(); if (s.ambient === i) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(x, 530, 55, 0, 7); c.stroke(); } this.txt(c, n, x, 630, 27, 500, '#d9dce1', 'center'); hit(x - 90, 470, 180, 180, () => { s.ambient = i; this.onAmbient(i); }); });
    }
    this.tabletTex.needsUpdate = true;
  }
  get len() { return LEN; }
  tap(uv) { const x = uv.x * 1280, y = (1 - uv.y) * 800, h = this.hits.find(q => x >= q[0] && x <= q[0] + q[2] && y >= q[1] && y <= q[1] + q[3]); if (h) { h[4](); this.drawTablet(); } return !!h; }
  tick(dt) { const s = this.s; if (s.play && s.on) { s.pos += dt; if (s.pos > TRACKS[s.track][2]) { s.track = (s.track + 1) % 3; s.pos = 0; } } if (!this.nav) s.dist += s.speed / 3.6 * dt * .8; }
}
