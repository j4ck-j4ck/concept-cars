// Motore: nove registrazioni V8 a giri noti (1000-9000), sfumate l'una nell'altra seguendo il contagiri.
// Campioni: "v8f" di CryHam, da Stunt Rally 3 (CC BY 4.0), ritagliati qui in loop continui.
export class EngineSound {
  constructor() { this.muted = false; this.state = 'off'; }
  async start() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const x = this.ctx = new C(); this.out = x.createGain(); this.out.gain.value = 0; const lim = x.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .16; this.out.connect(lim).connect(x.destination);
      const g = (v, to) => { const n = x.createGain(); n.gain.value = v; n.connect(to); return n; }, f = (type, fr, q, to) => { const n = x.createBiquadFilter(); n.type = type; n.frequency.value = fr; n.Q.value = q; n.connect(to); return n; };
      this.cab = f('lowpass', 9000, .4, this.out); this.body = f('peaking', 135, .9, this.cab); this.body.gain.value = 4; this.load = f('lowpass', 3000, .5, this.body); this.eng = g(0, this.load);
      const len = x.sampleRate * 2, nb = x.createBuffer(1, len, x.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const noise = to => { const s = x.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(0, Math.random() * 1.5); return s; };
      this.wind = g(0, this.cab); this.windF = f('bandpass', 500, .5, this.wind); noise(this.windF); this.roll = g(0, this.cab); this.rollF = f('lowpass', 240, .6, this.roll); noise(this.rollF); this.sq = g(0, this.cab); this.sqF = f('bandpass', 980, 9, this.sq); this.sqF2 = f('bandpass', 1560, 12, this.sq); noise(this.sqF); noise(this.sqF2); this.tur = g(0, this.cab); this.turF = f('bandpass', 4200, 14, this.tur); noise(this.turF); this.rainF = f('highpass', 1500, .3, this.cab); this.rain = g(0, this.rainF); noise(this.rain); this.drum = g(0, this.cab); noise(f('bandpass', 620, .7, this.drum)); this.thud = g(0, this.cab); noise(f('lowpass', 170, 1, this.thud));
      this.loading = Promise.all(Array.from({ length: 9 }, async (_, i) => { const r = await fetch(new URL(`../audio/v8-${i + 1}.wav`, import.meta.url)); if (!r.ok) throw new Error('audio ' + r.status); return x.decodeAudioData(await r.arrayBuffer()); })).then(b => { this.v = b.map((buf, i) => { const s = x.createBufferSource(), k = x.createGain(); s.buffer = buf; s.loop = true; k.gain.value = 0; s.connect(k).connect(this.eng); s.start(); return { s, k, rpm: (i + 1) * 1000 }; }); });
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { });
    try { await this.loading; } catch (e) { this.loading = null; this.failed = true; throw e; }
  }
  // motori degli avversari più vicini: list = [{ rpm, dist, pan, load }]
  others(list) {
    if (!this.v) return; const x = this.ctx, t = x.currentTime; this.riv ||= [4, 5, 3].map(i => { const s = x.createBufferSource(), k = x.createGain(), p = x.createStereoPanner ? x.createStereoPanner() : x.createGain(); s.buffer = this.v[i].s.buffer; s.loop = true; k.gain.value = 0; s.connect(k).connect(p).connect(this.cab); s.start(0, i * .3); return { s, k, p, rpm: (i + 1) * 1000 }; });
    this.riv.forEach((v, i) => { const o = list[i]; v.k.gain.setTargetAtTime(o ? .42 * (.55 + .45 * o.load) / (1 + (o.dist / 9) ** 1.7) : 0, t, .07); if (o) { v.s.playbackRate.setTargetAtTime(o.rpm / v.rpm, t, .05); v.p.pan?.setTargetAtTime(o.pan, t, .08); } });
  }
  beep(f, d) { if (!this.ctx || this.muted) return; const x = this.ctx, o = x.createOscillator(), g = x.createGain(), t = x.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .01); g.gain.setValueAtTime(.22, t + d - .05); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(x.destination); o.start(t); o.stop(t + d); }
  mute(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : .85, this.ctx.currentTime, .05); }
  stop() { this.on = false; }
  // o: { rpm, load 0-1, v m/s, slip, inside, shift, hit, grass }
  update(o) {
    if (!this.ctx || !this.v) return; const t = this.ctx.currentTime, S = (p, v, k = .035) => p.setTargetAtTime(v, t, k), r = Math.max(700, o.rpm);
    if (o.on && !this.on) { this.on = true; } if (!o.on) this.on = false; S(this.out.gain, this.muted || o.pause ? 0 : .85, .06);
    const pos = Math.min(8.999, Math.max(0, r / 1000 - 1)), i = Math.min(7, Math.floor(pos)), f = Math.min(1, pos - i);
    this.v.forEach((e, k) => { S(e.k.gain, k === i ? Math.cos(f * Math.PI / 2) : k === i + 1 ? Math.sin(f * Math.PI / 2) : 0, .02); S(e.s.playbackRate, r / e.rpm, .018); });
    const n = Math.min(1, r / 9000), vol = o.on ? (.30 + .55 * n) * (.45 + .55 * o.load) * (o.shift ? .35 : 1) : 0; S(this.eng.gain, vol, o.shift ? .012 : o.on ? .045 : .16); S(this.load.frequency, 700 + 2400 * n + o.load * 7600, .06); S(this.cab.frequency, o.inside ? 3600 : 15000, .1); S(this.body.gain, o.inside ? 5.5 : 2.5, .1);
    const rn = o.rain || 0; S(this.rain.gain, rn * (o.inside ? .10 : .16) + rn * Math.min(1, o.v / 40) * .10, .2); S(this.drum.gain, rn * (o.inside ? .30 : .04), .2); const v = Math.min(1, o.v / 90); S(this.wind.gain, v * v * (o.inside ? .34 : .5), .1); S(this.windF.frequency, 260 + 900 * v, .1); S(this.roll.gain, Math.min(1, o.v / 30) * (o.grass ? 1.25 : .30), .08); S(this.rollF.frequency, o.grass ? 420 : 150 + 260 * v, .1);
    S(this.sq.gain, Math.min(.9, Math.max(0, o.slip - .1) * 1.5) * (o.grass ? .1 : 1) * Math.min(1, o.v / 6), .05); S(this.sqF.frequency, 860 + 160 * v + 60 * Math.sin(t * 9), .05); S(this.tur.gain, o.on ? o.load * Math.max(0, n - .25) * .30 : 0, .22); S(this.turF.frequency, 2600 + 4200 * n, .15); S(this.thud.gain, o.hit * 2.2, .015);
  }
}
