// Circuiti: punti di controllo [x, z, quota] in metri reali. bumps = dossi { a: a che punto, h: altezza, w: larghezza }
export const HALF = 5, RAIL = 7.7; // mezza carreggiata, guardrail
export const MAPS = [
  { id: 'colline', n: 'Colline', d: 'Veloce e scorrevole', grip: 1, wave: L => { const w = 2 * Math.PI / L; return s => 24 + 15 * Math.sin(w * s - 1.2) + 7 * Math.sin(2 * w * s + .9) + 2.6 * Math.sin(5 * w * s); }, bumps: [],
    C: [[-220, -20], [40, 0], [330, 0], [600, 10], [800, 95], [850, 270], [720, 400], [540, 455], [470, 590], [545, 740], [480, 880], [300, 900], [130, 790], [40, 650], [-120, 590], [-290, 690], [-480, 740], [-630, 640], [-610, 460], [-500, 330], [-560, 170], [-720, 80], [-740, -90], [-600, -190], [-410, -120]] },
  { id: 'passo', n: 'Passo alpino', d: 'Tornanti e salite', grip: 1, bumps: [{ a: 19.4, h: 1.1, w: 15 }, { a: 28.5, h: 1.2, w: 15 }],
    C: [[-300, 0, 20], [-60, 0, 20], [180, 0, 22], [380, 20, 28], [520, 90, 38], [500, 190, 49], [340, 215, 61], [180, 215, 73], [80, 270, 82], [130, 345, 91], [280, 350, 102], [450, 350, 115], [560, 405, 124], [530, 485, 132], [380, 500, 143], [200, 500, 156], [60, 545, 165], [10, 650, 172], [-100, 735, 176], [-260, 745, 175], [-420, 695, 167], [-560, 640, 155], [-640, 530, 142], [-565, 430, 129], [-410, 400, 117], [-310, 325, 106], [-370, 245, 95], [-520, 245, 81], [-680, 205, 66], [-760, 90, 50], [-680, -30, 36], [-500, -40, 25]] },
  { id: 'canyon', n: 'Canyon rosso', d: 'Dossi e salti', grip: .98, bumps: [{ a: 1.45, h: 2.5, w: 17 }, { a: 2.35, h: 3.0, w: 18 }, { a: 3.25, h: 2.7, w: 15 }, { a: 7.6, h: 2.0, w: 15 }, { a: 11.5, h: 2.1, w: 14 }, { a: 14.5, h: 3.1, w: 16 }, { a: 18.5, h: 3.0, w: 16 }, { a: 22.6, h: 1.9, w: 14 }],
    C: [[-500, 0, 30], [-200, 0, 30], [120, 0, 36], [420, 0, 30], [680, 60, 24], [800, 220, 30], [720, 380, 44], [520, 420, 58], [300, 380, 52], [120, 460, 40], [160, 620, 32], [360, 700, 38], [420, 860, 50], [260, 980, 60], [20, 960, 52], [-160, 840, 36], [-140, 660, 28], [-320, 540, 38], [-540, 600, 56], [-740, 520, 64], [-760, 320, 50], [-620, 220, 38], [-720, 90, 31]] },
  { id: 'costa', n: 'Costiera', d: 'A picco sul mare', grip: 1, bumps: [{ a: 10.5, h: 1.3, w: 15 }, { a: 14.5, h: 1.4, w: 15 }],
    C: [[-600, 20, 18], [-380, -10, 16], [-180, 30, 22], [0, -10, 31], [180, 40, 39], [360, 0, 34], [540, 50, 24], [720, 10, 20], [880, 90, 27], [900, 240, 42], [780, 340, 57], [600, 320, 68], [460, 400, 76], [300, 350, 71], [140, 420, 60], [-40, 360, 65], [-200, 440, 78], [-380, 380, 71], [-520, 460, 58], [-700, 400, 45], [-780, 250, 32], [-740, 110, 22]] },
  { id: 'neve', n: 'Valle innevata', d: 'Poca aderenza, si derapa', grip: .58, bumps: [{ a: 11.4, h: 1.0, w: 14 }],
    C: [[-400, 0, 30], [-150, -20, 32], [100, 10, 37], [300, -40, 44], [480, 30, 52], [500, 180, 59], [340, 240, 65], [200, 180, 66], [60, 260, 60], [120, 420, 50], [300, 470, 43], [420, 600, 41], [300, 740, 49], [80, 720, 60], [-60, 600, 68], [-220, 640, 71], [-380, 760, 63], [-560, 680, 51], [-560, 500, 40], [-400, 400, 34], [-380, 240, 30], [-560, 160, 28], [-600, 30, 29]] },
  { id: 'citta', n: 'Centro di notte', d: 'Lampioni, vetrine, asfalto umido', grip: .94, night: true, bumps: [{ a: 1.5, h: .5, w: 12 }, { a: 13.5, h: .6, w: 13 }],
    C: [[-420, 0, 10], [-200, 0, 10], [40, 0, 11], [240, 10, 13], [330, 90, 16], [330, 240, 20], [250, 330, 23], [70, 340, 25], [-20, 420, 24], [-20, 560, 20], [80, 640, 17], [280, 640, 15], [430, 560, 14], [560, 600, 13], [620, 740, 11], [520, 860, 10], [260, 880, 10], [0, 860, 11], [-200, 800, 13], [-240, 640, 16], [-260, 440, 17], [-330, 300, 14], [-520, 250, 11], [-620, 120, 9], [-560, 20, 9]] },
];

const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function makeTrack(map = MAPS[0], step = 4) {
  const C = map.C, n = C.length, raw = [], K = 60; for (let i = 0; i < n; i++) for (let k = 0; k < K; k++) { const p = [-1, 0, 1, 2].map(j => C[(i + j + n) % n]), t = k / K; raw.push([0, 1, 2].map(q => cr(p[0][q] || 0, p[1][q] || 0, p[2][q] || 0, p[3][q] || 0, t))); }
  const cum = [0]; for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[raw.length], N = Math.round(L / step), ds = L / N, P = []; let j = 0;
  for (let i = 0; i < N; i++) { const s = i * ds; while (cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j]), a = raw[j], b = raw[(j + 1) % raw.length]; P.push({ s, x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: a[2] + (b[2] - a[2]) * t }); }
  if (map.wave) { const f = map.wave(L); for (const p of P) p.y = f(p.s); }
  else for (let r = 0; r < 60; r++) { const y = P.map(p => p.y); P.forEach((p, i) => p.y = (y[(i - 1 + N) % N] + 2 * y[i] + y[(i + 1) % N]) / 4); } // raccordi verticali morbidi
  for (const b of map.bumps) { const s0 = cum[Math.floor(b.a * K)]; for (const p of P) { let d = p.s - s0; if (d > L / 2) d -= L; if (d < -L / 2) d += L; p.y += b.h * Math.exp(-.5 * (d / b.w) ** 2); } }
  const at = i => P[(i + N) % N];
  P.forEach((p, i) => { const a = at(i - 1), b = at(i + 1), d = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / d; p.tz = (b.z - a.z) / d; p.g = (b.y - a.y) / (2 * ds); });
  const k0 = P.map((p, i) => (at(i - 1).tx * at(i + 1).tz - at(i - 1).tz * at(i + 1).tx) / (2 * ds)); // >0 curva a destra
  P.forEach((p, i) => { let s = 0; for (let m = -4; m <= 4; m++) s += k0[(i + m + N) % N]; p.k = s / 9; p.kv = (at(i + 1).g - at(i - 1).g) / (2 * ds); });
  const Y = P.map(p => p.y); return { map, P, N, ds, L, lo: Math.min(...Y), hi: Math.max(...Y) };
}
// quota e pendenza continue fra due punti (Hermite): senza gradini l'auto non saltella
export function ramp(T, i, t) { const p = T.P[i % T.N], q = T.P[(i + 1) % T.N], h = T.ds, t2 = t * t, t3 = t2 * t; return { y: (2 * t3 - 3 * t2 + 1) * p.y + (t3 - 2 * t2 + t) * h * p.g + (3 * t2 - 2 * t3) * q.y + (t3 - t2) * h * q.g, g: ((6 * t2 - 6 * t) * (p.y - q.y)) / h + (3 * t2 - 4 * t + 1) * p.g + (3 * t2 - 2 * t) * q.g }; }

// punto più vicino: cerca attorno all'ultimo indice noto; d>0 = lato destro
export function locate(T, x, z, hint = -1) {
  let b = 1e9, bi = 0; const all = hint < 0, n = all ? T.N : 25; for (let m = 0; m < n; m++) { const i = all ? m : (hint - 12 + m + T.N) % T.N, p = T.P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; bi = i; } }
  let p = T.P[bi], along = (x - p.x) * p.tx + (z - p.z) * p.tz; if (along < 0) { bi = (bi - 1 + T.N) % T.N; p = T.P[bi]; along = (x - p.x) * p.tx + (z - p.z) * p.tz; }
  const q = T.P[(bi + 1) % T.N], cx0 = q.x - p.x, cz0 = q.z - p.z, t = Math.min(1, Math.max(0, ((x - p.x) * cx0 + (z - p.z) * cz0) / (cx0 * cx0 + cz0 * cz0))), cx = p.x + cx0 * t, cz = p.z + cz0 * t; let tx = p.tx + (q.tx - p.tx) * t, tz = p.tz + (q.tz - p.tz) * t; const l = Math.hypot(tx, tz); tx /= l; tz /= l; const v = ramp(T, bi, t);
  return { i: bi, s: p.s + t * T.ds, d: (z - cz) * tx - (x - cx) * tz, tx, tz, y: v.y, k: p.k + (q.k - p.k) * t, grade: v.g };
}
// profilo trasversale: asfalto piatto, banchina che scende appena
export const drop = d => { const a = Math.abs(d); return a < HALF + .4 ? 0 : -.05 * (a - HALF - .4); };
