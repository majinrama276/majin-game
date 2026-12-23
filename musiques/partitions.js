// =====================================================================
// Musiques d'ambiance : une par jeu, dans son univers.
// Compositions originales de Majin Game, jouées par des instruments synthétisés : aucun enregistrement d'autrui, aucun droit à payer.
// Ce fichier n'est PAS dans la page : « node musiques/generer.js » le joue et enregistre les .mp3 que le site charge (voir musique.js).
// Écriture : « A4/2 » = la 4 pendant 2 croches, « r/2 » = silence ; un accord par mesure ; A = couplet, B = refrain.
// form : A ou B avec la mélodie, a ou b = accompagnement seul.
// =====================================================================
const PARTITIONS = (() => {
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pc = s => PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
  const midi = s => { const m = /^([A-G][#b]?)(\d)$/.exec(s); return 12 * (+m[2] + 1) + pc(m[1]); };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], m6: [0, 3, 7, 9], h: [0, 3, 6, 10] };
  const chord = s => { const m = /^([A-G][#b]?)(.*)$/.exec(s), r = (pc(m[1]) + 12) % 12; return { r, q: QUAL[m[2]] }; };
  const melody = s => s.trim().split(/[\s|]+/).map(x => { const [n, d] = x.split('/'); return [n === 'r' ? null : midi(n), +d]; });
  // Hasard toujours identique : le morceau est le même pour tout le monde
  const rng = seed => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  // ---------- Instruments ----------
  function kit(c, wet, cache, from, to, tr) {
    const sr = c.sampleRate, rnd = rng(7), fixe = k => rng([...k].reduce((n, x) => n * 31 + x.charCodeAt(0) >>> 0, 7));
    const dry = c.createGain(), send = c.createGain(); dry.connect(c.destination); send.gain.value = wet;
    const ir = c.createBuffer(2, sr * 1.8 | 0, sr), hz0 = fixe('salle');
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < d.length; i++) { y += .45 * (hz0() * 2 - 1 - y); d[i] = y * Math.pow(1 - i / d.length, 3); } }
    const verb = c.createConvolver(); verb.buffer = ir; send.connect(verb); verb.connect(c.destination);
    const pans = {}; let alea = rnd;
    const out = p => { p = Math.round((p || 0) * 10) / 10; if (!pans[p]) { if (c.createStereoPanner) { const n = c.createStereoPanner(); n.pan.value = p; n.connect(dry); n.connect(send); pans[p] = n; } else { const n = c.createGain(); n.connect(dry); n.connect(send); pans[p] = n; } } return pans[p]; };
    const buf = (k, len, fn) => { if (!cache[k]) { const b = c.createBuffer(1, Math.max(1, len * sr | 0), sr); alea = fixe(k); fn(b.getChannelData(0)); cache[k] = b; } return cache[k]; };
    const shot = (b, t, vol, pan, rate = 1, dur) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.setValueAtTime(vol, t); if (dur) { g.gain.setValueAtTime(vol, t + dur); g.gain.exponentialRampToValueAtTime(vol * .001 + 1e-5, t + dur + .12); } s.connect(g); g.connect(out(pan)); s.start(t); if (dur) s.stop(t + dur + .15); };
    // Corde pincée (Karplus-Strong) : guitare, luth, banjo, contrebasse… selon la brillance et la tenue
    const pluck = (name, bright, sus, len) => (t, m, d, vol, pan) => {
      const q = Math.round(m / 3) * 3, f = hz(q), N = Math.max(2, Math.round(sr / f - .5));
      const b = buf(name + q, len, x => { let y = 0; const e = new Float32Array(N); let mean = 0; for (let i = 0; i < N; i++) { y += bright * (alea() * 2 - 1 - y); e[i] = y; mean += y / N; } let pk = 0; for (let i = 0; i < N; i++) { e[i] -= mean; pk = Math.max(pk, Math.abs(e[i])); } for (let i = 0; i < N; i++) x[i] = e[i] / (pk || 1); const k = Math.pow(.001, 1 / (sus * f)); for (let i = N; i < x.length; i++) x[i] = k * .5 * (x[i - N] + (i > N ? x[i - N - 1] : 0)); const fade = sr * .05 | 0; for (let i = 0; i < fade; i++) x[x.length - 1 - i] *= i / fade; });
      shot(b, t, vol, pan, hz(m) / (sr / (N + .5)), Math.min(d, len - .2));
    };
    // Son tenu : une ou plusieurs ondes, filtre, vibrato
    const held = o => (t, m, d, vol, pan) => {
      const g = c.createGain(), f = hz(m), at = o.att || .02, rel = o.rel || .08, e = Math.max(t + at + .01, t + d);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + at); g.gain.linearRampToValueAtTime(vol * (o.sus || .8), e); g.gain.linearRampToValueAtTime(0, e + rel);
      let dst = g;
      if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = o.q || .5; l.frequency.setValueAtTime(o.lp[0], t); l.frequency.linearRampToValueAtTime(o.lp[1], t + (o.lp[2] || .1)); l.connect(g); dst = l; }
      let vib = null; if (o.vib && d > .22) { vib = c.createOscillator(); vib.frequency.value = o.vib[0]; const v = c.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(o.vib[1], t + Math.min(d, .35)); vib.connect(v); vib.start(t); vib.stop(e + rel); vib = v; }
      for (const [type, mul, vv, cents] of o.w) { const s = c.createOscillator(), a = c.createGain(); s.type = type; s.frequency.value = f * mul; s.detune.value = cents || 0; a.gain.value = vv; if (vib) vib.connect(s.detune); s.connect(a); a.connect(dst); s.start(t); s.stop(e + rel + .02); }
      if (o.air) { const n = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); n.buffer = noise(); n.loop = true; b.type = 'bandpass'; b.frequency.value = f * 2; b.Q.value = 3; a.gain.value = o.air; n.connect(b); b.connect(a); a.connect(g); n.start(t, rnd()); n.stop(e + rel); }
      if (o.trem) { const l = c.createOscillator(), a = c.createGain(), v = c.createGain(); l.frequency.value = o.trem[0]; a.gain.value = o.trem[1]; v.gain.value = 1 - o.trem[1]; l.connect(a); a.connect(v.gain); g.connect(v); v.connect(out(pan)); l.start(t); l.stop(e + rel); } else g.connect(out(pan));
    };
    // Lame ou cloche frappée : quelques harmoniques qui s'éteignent
    const bell = (parts, len) => (t, m, d, vol, pan) => { const f = hz(m); for (const [mul, a, k] of parts) { if (f * mul > sr * .45) continue; const s = c.createOscillator(), g = c.createGain(); s.frequency.value = f * mul; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + .004); g.gain.exponentialRampToValueAtTime(vol * a * .001 + 1e-6, t + len * k); s.connect(g); g.connect(out(pan)); s.start(t); s.stop(t + len * k + .02); } };
    const noise = () => buf('noise', 1.5, x => { for (let i = 0; i < x.length; i++) x[i] = alea() * 2 - 1; });
    const I = {
      guitar: pluck('gu', .55, 2.2, 2.2), nylon: pluck('ny', .3, 1.8, 2), lute: pluck('lu', .7, 1.5, 1.6), banjo: pluck('ba', .95, .7, .9), oud: pluck('ou', .6, 1.1, 1.3), uke: pluck('uk', .4, .8, 1), pizz: pluck('pi', .2, .35, .5), bass: pluck('bs', .16, 2.4, 1.8), harp: pluck('ha', .35, 3, 2.4),
      whistle: held({ w: [['sine', 1, 1], ['sine', 2, .06]], vib: [5.4, 22], att: .05, rel: .1, air: .25 }),
      flute: held({ w: [['sine', 1, .8], ['triangle', 1, .25], ['sine', 2, .14]], vib: [5, 11], att: .045, rel: .09, air: .35 }),
      fiddle: held({ w: [['sawtooth', 1, .5], ['sawtooth', 1, .3, 6]], lp: [1500, 3000, .08], vib: [5.8, 13], att: .035, rel: .09 }),
      strings: held({ w: [['sawtooth', 1, .35, -7], ['sawtooth', 1, .35, 7], ['sawtooth', .5, .15]], lp: [500, 1300, .5], att: .35, rel: .5 }),
      accordion: held({ w: [['sawtooth', 1, .32, -9], ['sawtooth', 1, .32, 9], ['square', 2, .08]], lp: [1800, 2600, .05], att: .03, rel: .07 }),
      clarinet: held({ w: [['square', 1, .5], ['sine', 1, .4]], lp: [1200, 1900, .06], vib: [5, 7], att: .03, rel: .07 }),
      trumpet: held({ w: [['sawtooth', 1, .7], ['square', 1, .12]], lp: [700, 2500, .07], q: 2.2, vib: [5.5, 13], att: .03, rel: .06 }),
      horn: held({ w: [['sawtooth', 1, .5, -4], ['sawtooth', 1, .4, 5]], lp: [300, 1100, .18], att: .09, rel: .2 }),
      surf: held({ w: [['sawtooth', 1, .4], ['triangle', 1, .5]], lp: [3200, 900, .5], trem: [6.5, .35], att: .006, rel: .15, sus: .3 }),
      synth: held({ w: [['square', 1, .35], ['sawtooth', 1, .3, 8]], lp: [3400, 900, .16], att: .005, rel: .08, sus: .5 }),
      pulse: held({ w: [['sawtooth', 1, .5], ['square', 2, .2]], lp: [1500, 380, .14], att: .005, rel: .04, sus: .4 }),
      sub: held({ w: [['sine', 1, .9], ['triangle', 1, .25]], att: .012, rel: .07, sus: .7 }),
      pad: held({ w: [['triangle', 1, .4, -6], ['triangle', 1, .4, 6], ['sine', .5, .2]], lp: [600, 1200, .8], att: .5, rel: .7 }),
      organ: held({ w: [['sine', 1, .6], ['sine', 2, .3], ['sine', 3, .15]], att: .01, rel: .05, trem: [6, .12] }),
      piano: bell([[1, .7, 1], [2, .3, .7], [3, .16, .5], [4, .08, .35], [5, .04, .25]], 1.6),
      rhodes: bell([[1, .8, 1], [2, .12, .6], [7, .06, .12], [14, .02, .05]], 1.9),
      vibes: bell([[1, .8, 1], [4, .16, .35], [10, .04, .08]], 2.4),
      marimba: bell([[1, .9, .5], [4, .22, .16], [9.2, .06, .05]], .9),
      glock: bell([[1, .7, 1], [2.76, .22, .45], [5.4, .1, .2]], 1.3),
      xylo: bell([[1, .8, .28], [3, .35, .1], [6.1, .12, .04]], .8),
      steel: bell([[1, .7, .8], [2, .45, 1], [3, .12, .4], [4.02, .16, .3]], .9),
      kalimba: bell([[1, .9, 1], [2.9, .1, .12], [5.8, .06, .05]], 1.5),
      honky: bell([[1, .5, 1], [1.008, .45, 1], [2, .3, .6], [3.01, .2, .4], [4, .12, .3], [6, .06, .15]], .9),
      theremin: held({ w: [['sine', 1, .9], ['sine', 2, .12], ['sine', 3, .04]], vib: [5.2, 42], att: .22, rel: .4 }),
      harmonica: held({ w: [['square', 1, .3], ['sawtooth', 1, .3, 7], ['square', 2, .12]], lp: [1500, 3400, .06], vib: [6, 20], att: .03, rel: .05 }),
      fuzz: held({ w: [['sawtooth', 1, .5], ['sawtooth', 1.498, .35], ['square', .5, .25]], lp: [2600, 1300, .1], att: .004, rel: .04, sus: .5 }),
      brass: held({ w: [['sawtooth', 1, .45, -6], ['sawtooth', 1, .45, 6], ['sawtooth', 2, .12]], lp: [900, 4200, .04], att: .018, rel: .05, sus: .7 }),
      tuba: held({ w: [['triangle', 2, .7], ['sawtooth', 2, .3], ['sine', 1, .3]], lp: [500, 1100, .04], att: .02, rel: .05, sus: .5 }),
      bandoneon: held({ w: [['sawtooth', 1, .35, 3], ['square', 1, .25, -3], ['sawtooth', 2, .12]], lp: [700, 2000, .09], att: .025, rel: .05 }),
      bassoon: held({ w: [['sawtooth', 1, .5], ['square', 2, .18]], lp: [450, 1050, .05], q: 3, vib: [5, 9], att: .035, rel: .07 }),
      kazoo: held({ w: [['sawtooth', 1, .3], ['square', 1, .3, 14], ['sawtooth', 3, .12]], lp: [1700, 2900, .04], q: 4, vib: [6.5, 24], att: .02, rel: .05 }),
      vielle: held({ w: [['sawtooth', 1, .4, -4], ['sawtooth', 2, .16, 4], ['square', 1, .1]], lp: [900, 1700, .2], q: 2, att: .12, rel: .25 }),
      cello: held({ w: [['sawtooth', 1, .5], ['sawtooth', 1, .2, 9]], lp: [260, 800, .8], vib: [4.6, 12], att: .5, rel: .9 }),
      box: bell([[1, .7, 1], [2, .18, .6], [5.1, .12, .25], [8.2, .04, .1]], 1.8)
    };
    // ---------- Percussions ----------
    const E = (x, i, k) => Math.exp(-i / sr * k);
    const drum = (f0, f1, k, nz = 0, len = .4) => x => { let ph = 0; for (let i = 0; i < x.length; i++) { const e = Math.exp(-i / sr * 28); ph += 2 * Math.PI * (f1 + (f0 - f1) * e) / sr; x[i] = Math.sin(ph) * E(x, i, k) + nz * (alea() * 2 - 1) * E(x, i, 60); } };
    const hiss = (k, hp, att = 0) => x => { let p = 0, q = 0; for (let i = 0; i < x.length; i++) { const n = alea() * 2 - 1; q = hp * (q + n - p); p = n; const s = i / sr; x[i] = q * (att && s < att ? s / att : Math.exp(-(s - att) * k)); } };
    const wood = (f, k) => x => { for (let i = 0; i < x.length; i++) x[i] = (Math.sin(2 * Math.PI * f * i / sr) * .7 + Math.sin(2 * Math.PI * f * 2.42 * i / sr) * .3) * E(x, i, k); };
    const mix = (...f) => x => { const y = new Float32Array(x.length); for (const [fn, a] of f) { y.fill(0); fn(y); for (let i = 0; i < x.length; i++) x[i] += y[i] * a; } };
    const D = {
      kick: [drum(150, 48, 11, .1), .4], tom: [drum(170, 95, 9), .45], low: [drum(110, 62, 6, .08), .7], dum: [drum(160, 82, 10, .15), .4], tek: [mix([wood(900, 70), .5], [hiss(55, .7), .7]), .12],
      snare: [mix([drum(240, 180, 24), .5], [hiss(22, .6), .6]), .25], brush: [hiss(20, .5, .03), .28], hat: [hiss(75, .85), .09], ride: [mix([hiss(16, .92), .5], [wood(5200, 14), .22]), .35], shake: [hiss(45, .8, .025), .12], tamb: [mix([hiss(20, .92), .7], [wood(6400, 24), .3]), .2],
      snap: [mix([hiss(70, .6), .6], [wood(1700, 60), .6]), .14], clap: [hiss(28, .5), .18], hoofA: [wood(760, 70), .1], hoofB: [wood(560, 62), .1], tick: [wood(2100, 110), .06], tock: [wood(1500, 100), .06], cloche: [mix([wood(1180, 26), .7], [wood(1770, 34), .3]), .2], glas: [mix([wood(196, 1.7), .7], [wood(233, 2.2), .4], [wood(587, 3), .15]), 2.4], bongoA: [drum(420, 380, 22, .1), .2], bongoB: [drum(300, 265, 17, .1), .25]
    };
    const hit = (n, t, vol, pan) => shot(buf('d' + n, D[n][1], D[n][0]), t, vol, pan);
    // On ne joue que les notes de la tranche demandée (voir render)
    const cut = f => (t, ...a) => { if (t >= from && t < to) f(t - from, ...a); };
    for (const k in I) { const f = cut(I[k]); I[k] = (t, m, ...a) => f(t, m + (tr || 0), ...a); }
    return { I, hit: (n, t, vol, pan) => cut(t2 => hit(n, t2, vol, pan))(t), rnd };
  }

  // ---------- Partitions ----------
  const T = {
    // 8 Américain Classique : désert au coucher du soleil, sifflement et guitare
    '8a': { bpm: 96, bar: 8, wet: .32, form: 'aABA',
      A: ['Am Am F G Am F E E', 'E5/3 A4/1 C5/2 E5/2 | D5/1 C5/1 A4/6 | F5/3 E5/1 C5/2 A4/2 | B4/2 D5/2 G4/4 | E5/3 A4/1 C5/2 E5/2 | A5/3 G5/1 F5/4 | E5/3 D5/1 B4/2 G#4/2 | E5/6 r/2'],
      B: ['C G Am Em F C E E', 'G5/3 E5/1 G5/2 C6/2 | B5/3 A5/1 G5/4 | A5/2 E5/2 C5/2 E5/2 | G5/6 E5/2 | F5/3 E5/1 F5/2 A5/2 | G5/4 E5/4 | G#5/3 F5/1 E5/2 D5/2 | E5/6 r/2'],
      play(k, s) {
        k.lead(s.b ? 'guitar' : 'whistle', s.b ? .4 : .13); if (s.b) k.lead('whistle', .05, 0, .3);
        k.arp('guitar', [0, 2, 1, 2, 3, 2, 1, 2], .24, 48, -.3); k.bass('bass', '0...7...', .34);
        k.drum('hoofA', '..x...x...x...x.', .16, .2); k.drum('hoofB', 'x...x...x...x...', .16, -.2);
      } },
    // 8 Américain Extrême : saloon au néon, boogie-woogie à l'harmonica
    '8x': { bpm: 172, bar: 8, swing: .3, wet: .15, form: 'ABA',
      A: ['E7 A7 E7 E7 A7 A7 E7 E7 B7 A7 E7 B7', 'r/1 B4/1 D5/1 E5/3 D5/1 B4/1 | C#5/2 E5/1 G5/3 E5/2 | G5/1 G#5/1 B5/2 G#5/1 E5/3 | r/4 D5/1 B4/1 E5/2 | r/1 E5/1 G5/1 A5/3 G5/1 E5/1 | C#5/2 E5/1 C#5/1 A4/4 | G5/1 G#5/1 B5/2 D6/2 B5/2 | G#5/2 E5/2 r/4 | F#5/1 A5/1 B5/2 A5/1 F#5/3 | E5/1 G5/1 A5/2 G5/1 E5/3 | G5/1 G#5/1 E5/2 D5/1 B4/1 E5/2 | D#5/2 F#5/2 B4/4'],
      B: ['E7 A7 E7 E7 A7 A7 E7 E7 B7 A7 E7 B7', 'E5/1 G#5/1 B5/1 C#6/1 D6/1 C#6/1 B5/1 G#5/1 | A5/1 C#6/1 E6/1 C#6/1 G5/1 E5/1 C#5/2 | E6/1 E6/1 D6/1 B5/1 E6/1 E6/1 D6/1 B5/1 | G#5/1 B5/1 G#5/1 E5/1 D5/2 E5/2 | A5/1 A5/1 G5/1 E5/1 A5/1 A5/1 G5/1 E5/1 | C#6/1 A5/1 G5/1 E5/1 C#5/2 A4/2 | E5/1 G#5/1 B5/1 C#6/1 D6/1 C#6/1 B5/1 G#5/1 | E6/2 B5/2 G#5/2 E5/2 | F#5/1 B5/1 D#6/1 B5/1 A5/1 F#5/1 D#5/2 | E5/1 A5/1 C#6/1 A5/1 G5/1 E5/1 C#5/2 | E5/1 G5/1 G#5/1 B5/1 E6/4 | B5/2 A5/2 F#5/2 D#5/2'],
      play(k, s) { k.lead(s.b ? 'honky' : 'harmonica', s.b ? .22 : .1, 0, .1); k.bass('fuzz', '0033776a', .06); k.bass('bass', '0033776a', .3); if (!s.b) k.stab('honky', '..x...x.|.x..x.x.', .05, 56, -.35); k.drum('kick', 'x...x...x...x...', .3); k.drum('snare', '....X.......X...', .16); k.drum('ride', 'x...x.x.x...x.x.', .07, .3, true); } },
    // Moon, la nuit : boîte à musique dans la brume ; le jour : valse du village
    moonN: { bpm: 58, bar: 8, wet: 1.1, form: 'aABAB',
      A: ['Cm Ab Fm G', 'G5/6 Ab5/2 | Eb5/8 | F5/4 Ab5/2 G5/2 | D5/6 B4/2'],
      B: ['Cm Db Cm G', 'C6/5 B5/1 G5/2 | F5/4 Ab5/4 | G5/8 | B4/4 D5/4'],
      play(k, s) { k.lead('theremin', .1, 0, .15); k.drone('cello', 'C2 G2', .11, -.2); k.chords('cello', .045, 48); k.drum('low', 'x..x............', .4); k.drum('glas', 'x...............|................', .13, -.4); if (s.b) k.ost('box', 'r/3 Eb6/1 r/4 r/6 D6/2 r/16', .05, .5); } },
    moonD: { bpm: 140, bar: 6, wet: .25, form: 'aABABA',
      A: ['G Em C D G Em Am D', 'G5/2 D5/1 B4/2 D5/1 | E5/2 G5/1 B5/3 | C6/2 B5/1 A5/2 G5/1 | F#5/2 A5/1 D5/3 | G5/2 D5/1 B4/2 D5/1 | E5/2 G5/1 B5/2 G5/1 | A5/1 G5/1 E5/1 C5/3 | D5/6'],
      B: ['C G Am Em C G D G', 'E5/1 G5/1 C6/1 C6/3 | B5/2 G5/1 D5/3 | C5/1 E5/1 A5/1 A5/3 | G5/2 E5/1 B4/3 | E5/1 G5/1 C6/1 E6/2 C6/1 | D6/2 B5/1 G5/3 | F#5/1 G5/1 A5/1 C6/2 A5/1 | G5/6'],
      play(k, s) { k.lead('fiddle', .1, 0, .15); k.stab('guitar', 'x.xx.x', .12, 52, -.3); k.drone('fiddle', 'G3 D4', .018, -.4); k.drum('kick', 'x.....x.....', .1); k.drum('clap', '......x.....', s.i > 1 ? .1 : 0.03, .2); } },
    // Kingdom : danse de la cour, luth, flûte à bec, tambour et cors
    emporio: { bpm: 104, bar: 8, wet: .4, form: 'aABABa',
      A: ['Dm C Dm Am Dm C Am Dm', 'D5/2 E5/1 F5/1 A5/2 F5/2 | G5/2 E5/1 F5/1 G5/2 E5/2 | F5/2 E5/1 D5/1 A4/2 D5/2 | E5/6 A4/2 | D5/2 E5/1 F5/1 A5/2 D6/2 | C6/2 A5/1 G5/1 E5/2 G5/2 | A5/2 E5/1 F5/1 E5/1 D5/1 C5/2 | D5/6 r/2'],
      B: ['F C G Dm F C Am Dm', 'A5/3 G5/1 F5/2 A5/2 | G5/3 F5/1 E5/2 G5/2 | B5/2 A5/1 G5/1 D5/2 G5/2 | F5/2 E5/1 D5/1 A4/4 | C6/3 A5/1 F5/2 A5/2 | G5/2 E5/1 F5/1 G5/4 | A5/1 G5/1 E5/1 F5/1 E5/2 C5/2 | D5/6 r/2'],
      play(k, s) { k.lead('flute', .12, 0, .15); k.drone('vielle', 'D3 A3', .03, .3); if (s.i > 1) k.lead('lute', .1, -12, -.4); k.arp('lute', [0, -1, 2, 1, 3, -1, 2, 1], .14, 50, -.3); if (s.b) { k.chords('horn', .06, 50); k.arp('harp', [0, 1, 2, 3, 4, 3, 2, 1], .08, 62, .4); } k.bass('bass', '0...7...', .3); k.drum('low', s.i ? 'x.....x.x.......' : 'x.......x.......', .17); k.drum('tamb', '....x.......x.x.', .06, .3); } },
    // Cavalcade : l'hippodrome en fête, fanfare de cuivres et caisse claire
    chevaux: { bpm: 156, bar: 8, wet: .16, form: 'ABABA',
      A: ['Bb Bb Eb F Bb Gm F Bb', 'F5/1 F5/1 F5/1 D5/1 Bb4/2 F4/2 | D5/1 D5/1 D5/1 F5/1 Bb5/4 | G5/1 G5/1 G5/1 Eb5/1 Bb4/2 G4/2 | C5/2 Eb5/2 F5/4 | F5/1 F5/1 F5/1 D5/1 Bb4/2 D5/2 | G5/1 A5/1 Bb5/2 D6/4 | C6/1 A5/1 F5/1 A5/1 G5/2 C5/2 | Bb5/2 r/2 Bb4/2 r/2'],
      B: ['Eb Bb F Bb Eb Bb C F', 'G5/1 Bb5/1 G5/1 Bb5/1 Eb6/4 | D6/1 Bb5/1 F5/1 Bb5/1 D6/4 | C6/1 A5/1 F5/1 A5/1 C6/2 Eb6/2 | D6/2 Bb5/2 F5/4 | G5/1 Bb5/1 G5/1 Bb5/1 Eb6/4 | D6/1 F6/1 D6/1 Bb5/1 F5/4 | E5/1 G5/1 C6/1 E6/1 C6/2 G5/2 | F5/1 F5/1 F5/1 F5/1 A5/2 C6/2'],
      play(k, s) { k.lead('brass', s.b ? .06 : .11, 0, .1); if (s.b) k.lead('glock', .1, 0, .3); else k.lead('brass', .04, -12, -.3); k.bass('tuba', '0...7...', .13); k.stab('brass', '..x...x.', .022, 55, -.3); k.drum('snare', 'x...x.xxx...x.xx', .08); k.drum('kick', 'x.......x.......', .12); k.drum('hoofA', 'x.xxx.xxx.xxx.xx', .1, .4); k.drum('tamb', '....x.......x...', .09, -.3); } },
    // Black Zitoun : terrasse au bord de la mer, la nuit ; bouzouki et darbouka
    blackzitoun: { bpm: 94, bar: 8, wet: .35, form: 'aABA',
      A: ['E E F E Am G F E', 'E5/1 F5/1 G#5/2 F5/1 E5/1 B4/2 | E5/3 F5/1 E5/4 | A5/2 G#5/1 A5/1 C6/2 A5/2 | G#5/2 F5/1 G#5/1 E5/4 | A5/2 B5/1 C6/1 B5/2 A5/2 | B5/2 A5/1 G5/1 D5/4 | A5/2 G5/1 F5/1 C5/2 F5/2 | E5/3 F5/1 E5/4'],
      B: ['Am Dm G C Dm Am F E', 'E5/2 A5/2 C6/2 B5/1 A5/1 | A5/3 F5/1 D5/4 | D5/2 G5/2 B5/2 A5/1 G5/1 | G5/3 E5/1 C5/4 | F5/2 E5/1 D5/1 F5/2 A5/2 | E5/2 C5/2 A4/4 | C6/2 A5/1 F5/1 A5/2 G#5/1 A5/1 | G#5/3 F5/1 E5/4'],
      play(k, s) { k.trill('oud', .26, 0, .1); if (s.i > 1) k.lead('oud', .16, -12, -.3); if (!s.i) k.ost('oud', 'E4/1 r/1 E4/1 F4/1 E4/1 r/1 D4/1 r/1', .2); k.drone('vielle', 'E3 B3', .022, -.2); k.bass('oud', '0..0..7.', .28); k.drum('dum', 'x.......x.......', .3); k.drum('tek', '..x...x.....x...', .16, .25); if (s.i) k.drum('tek', '.......x.x....xx', .06, .3); k.drum('shake', 'x.x.x.x.x.x.x.x.', .04, -.3); } },
    // Bar-Ratin : cabaret de rats, swing à la trompette bouchée
    baratin: { bpm: 138, bar: 8, swing: .3, wet: .22, form: 'aABABA',
      A: ['Cm7 Fm7 Dh G7 Cm7 Ab7 G7 Cm6', 'r/1 G4/1 C5/1 Eb5/1 G5/3 Eb5/1 | F5/1 Eb5/1 C5/2 Ab4/2 r/2 | r/1 D5/1 F5/1 Ab5/1 G5/2 F5/2 | D5/1 Eb5/1 D5/1 B4/1 G4/2 r/2 | r/1 G4/1 C5/1 Eb5/1 G5/3 Bb5/1 | Ab5/2 Gb5/1 Eb5/1 C5/2 r/2 | r/1 B4/1 D5/1 F5/1 Eb5/1 D5/1 B4/2 | C5/4 r/4'],
      B: ['Fm7 Bb7 EbM7 AbM7 Dh G7 Cm7 G7', 'C6/3 Ab5/1 F5/2 Ab5/2 | Bb5/3 Ab5/1 F5/2 D5/2 | G5/3 F5/1 Eb5/2 Bb4/2 | C5/2 Eb5/2 G5/2 r/2 | Ab5/3 F5/1 D5/2 F5/2 | G5/2 F5/1 D5/1 B4/2 D5/2 | Eb5/1 D5/1 C5/1 G4/1 Eb5/2 C5/2 | D5/2 B4/2 G4/2 r/2'],
      play(k, s) { k.lead(s.b ? 'piano' : 'trumpet', s.b ? .24 : .085, 0, .15); k.walk('bass', .4); k.stab('piano', '..x..x..|...x..x.', .06, 58, -.3); k.drum('ride', 'x...x.x.x...x.x.', .09, .3, true); k.drum('brush', '....X.......X...', .16); k.drum('kick', 'x.......x.......', .12); } },
    // Hunter of Zitoun : l'île sauvage, steel drum, tambours à douze temps et conque de guerre
    chasse: { bpm: 178, bar: 12, wet: .3, form: 'aABAABA',
      A: ['Gm Gm F Gm', 'r/2 D5/1 F5/2 G5/1 r/1 Bb5/2 G5/3 | D5/3 F5/2 G5/4 r/3 | C6/2 Bb5/1 G5/2 F5/1 A5/3 F5/3 | G5/6 r/6'],
      B: ['Eb F Gm D', 'G4/3 Bb4/3 Eb5/6 | F5/3 C5/3 A4/6 | Bb4/2 D5/1 G5/3 F5/2 D5/1 Bb4/3 | F#4/3 A4/3 D5/6'],
      play(k, s) { if (s.b) k.lead('horn', .16, -12); else k.lead('steel', .22, 0, .15); if (!s.b) k.ost('marimba', 'G4/1 r/1 D5/1 G4/1 r/1 F5/1 r/1 D5/1 G4/1 r/1 D5/1 r/1', .12, -.35); k.bass('bass', '0.....0.....', .25); k.drum('low', s.b ? 'x.....x.....x.x.x.x.x.x.' : 'x...........x.....x.....', .13); k.drum('tom', '......x.x.........x.x...', .13, -.3); k.drum('bongoA', '..x.x...x.x...x.x...x.xx', .13, .35); k.drum('cloche', 'x...x...x.x...x...x...x.', .08, .5); } },
    // Quiz : plateau télé, suspense et projecteurs
    quiz: { bpm: 128, tr: -3, bar: 8, wet: .2, form: 'aABA',
      A: ['Am Am F F Dm Dm E E', 'A5/1 r/1 A5/1 E5/1 r/1 C5/1 E5/2 | r/1 A5/1 r/1 B5/1 C6/2 A5/2 | F5/1 r/1 F5/1 C5/1 r/1 A4/1 C5/2 | r/1 F5/1 r/1 G5/1 A5/2 F5/2 | D5/1 r/1 D5/1 A4/1 r/1 F5/1 A5/2 | r/1 A5/1 r/1 G5/1 F5/2 D5/2 | E5/1 r/1 G#5/1 B5/1 r/1 G#5/1 E5/2 | B5/2 r/2 E5/1 r/3'],
      B: ['F G Am C F G E E', 'A5/3 G5/1 F5/2 C5/2 | B5/3 A5/1 G5/2 D5/2 | C6/3 B5/1 A5/2 E5/2 | G5/6 r/2 | A5/2 C6/2 A5/2 F5/2 | B5/2 D6/2 B5/2 G5/2 | G#5/2 B5/2 E6/2 B5/2 | E6/2 r/2 E5/1 r/3'],
      play(k, s) { k.lead('synth', .13, 0, .1); k.arp('synth', [0, 3, 1, 4, 2, 5, 1, 3], .035, 69, -.4); if (s.b) k.lead('glock', .06, 0, -.3); k.bass('pulse', '00000000', .09); k.chords('pad', .05, 55); k.drum('kick', 'x...x...x...x...', .13); k.drum('hat', '..x...x...x...x.', .07, .25); if (s.i) k.drum('clap', '....x.......x...', .1); k.drum('tick', 'x.......x.......', .06, -.4); k.drum('tock', '....x.......x...', .06, .4); } },
    // Pendu : danse des squelettes, xylophone, orgue et basson
    pendu: { bpm: 158, bar: 6, wet: .4, form: 'aABABA',
      A: ['Gm Gm D D Cm D Gm Gm', 'G5/1 r/1 D5/1 r/1 Bb4/1 r/1 | G5/1 A5/1 Bb5/2 G5/2 | F#5/1 r/1 D5/1 r/1 A4/1 r/1 | F#5/1 G5/1 A5/2 F#5/2 | Eb5/1 D5/1 C5/1 D5/1 Eb5/1 G5/1 | F#5/2 A5/2 C6/2 | Bb5/1 A5/1 G5/1 F#5/1 G5/1 D5/1 | G5/2 r/4'],
      B: ['Eb Bb Cm Gm Eb Cm D D', 'G4/4 Bb4/2 | F4/4 D4/2 | Eb4/2 G4/2 C5/2 | Bb4/4 G4/2 | G4/4 Bb4/2 | C5/2 Ab4/2 G4/2 | F#4/2 G4/2 A4/2 | D4/6'],
      play(k, s) { k.lead(s.b ? 'bassoon' : 'xylo', s.b ? .16 : .3, 0, .1); k.bass('pizz', '0.....', .5); k.stab('organ', '..x.x.', .028, 55, -.3); k.drum('tock', 'x.x.x.x.x.x.', s.b ? .1 : .03, .4); } },
    // Dessine et devine : atelier joyeux, ukulélé et carillon
    dessin: { bpm: 116, bar: 8, wet: .22, form: 'aABA',
      A: ['C Am F G C Em G7 C', 'G5/2 E5/1 G5/1 C6/2 G5/2 | A5/2 E5/1 C5/1 E5/4 | F5/2 A5/1 C6/1 A5/2 F5/2 | G5/3 D5/1 D5/4 | G5/2 E5/1 G5/1 C6/2 E6/2 | D6/2 B5/1 G5/1 B5/4 | B5/2 A5/1 G5/1 D5/2 F5/2 | C6/4 r/4'],
      B: ['F C G Am F C D7 G', 'A5/1 C6/1 r/1 A5/1 F5/2 r/2 | G5/1 C6/1 r/1 G5/1 E5/2 r/2 | D5/1 G5/1 r/1 B5/1 D6/2 B5/2 | C6/4 A5/4 | A5/1 C6/1 r/1 A5/1 F5/2 r/2 | G5/1 C6/1 r/1 G5/1 E5/2 C5/2 | D5/2 F#5/2 A5/2 C6/2 | B5/4 G5/2 r/2'],
      play(k, s) { k.lead(s.b ? 'kazoo' : 'glock', s.b ? .055 : .14, 0, .15); if (s.i === 3) k.lead('kazoo', .03, -12, -.2); k.stab('uke', 'x.xx.xxx', .15, 60, -.3); k.bass('bass', '0...7...', .32); k.drum('kick', 'x.......x.......', .2); k.drum('clap', '....x.......x...', s.i ? .09 : .04); k.drum('shake', 'x.x.x.x.x.x.x.x.', .06, .3); } },
    // L'Intrus : tango des menteurs, bandonéon et piano
    intrus: { bpm: 116, bar: 8, wet: .3, form: 'aABA',
      A: ['Dm A7 A7 Dm Gm Dm E7 A7', 'A5/3 G5/1 F5/1 E5/1 D5/2 | E5/3 F5/1 E5/1 C#5/1 A4/2 | G5/3 F5/1 E5/1 C#5/1 Bb4/2 | A4/2 D5/1 E5/1 F5/4 | Bb5/3 A5/1 G5/1 F5/1 D5/2 | A5/3 G5/1 F5/2 D5/2 | E5/1 G#5/1 B5/1 D6/1 C6/1 B5/1 G#5/2 | A5/2 r/1 E5/1 C#5/2 A4/2'],
      B: ['Bb F Gm Dm Bb Gm A7 Dm', 'D6/4 Bb5/2 F5/2 | C6/4 A5/4 | Bb5/2 A5/1 G5/1 D5/4 | F5/1 E5/1 F5/1 A5/1 D5/4 | D5/1 F5/1 Bb5/1 D6/1 F6/2 D6/2 | D6/2 Bb5/2 G5/4 | C#6/2 E6/2 G5/2 E5/2 | D5/4 r/2 D5/1 r/1'],
      play(k, s) { k.lead('bandoneon', .1, s.b ? -12 : 0, .1); if (s.b) k.lead('piano', .1, 0, .3); k.stab('piano', 'x..x..x.|x.x.x.x.', .06, 50, -.3); k.stab('pizz', 'x.x.x.x.', .1, 45, .3); k.bass('bass', '0..0..7.', .4); k.drum('brush', '............x.xX', .09); } },
    // Les Indics : planque d'espions, guitare qui tremble et bongos
    indics: { bpm: 138, bar: 8, wet: .3, form: 'aABA',
      A: ['Em Em Am Em C B7 Em Em', 'E4/2 G4/1 B4/1 D5/2 B4/2 | A4/1 G4/1 E4/6 | A4/2 C5/1 E5/1 G5/2 E5/2 | D5/1 B4/1 G4/6 | E5/3 D5/1 C5/2 G4/2 | D#5/3 C5/1 B4/2 F#4/2 | E4/1 F#4/1 G4/1 B4/1 E5/4 | r/8'],
      B: ['Am D G C Am Em B7 B7', 'C5/4 E5/4 | F#5/3 E5/1 D5/4 | B4/4 D5/4 | E5/3 D5/1 C5/4 | A5/3 G5/1 E5/2 C5/2 | B4/2 E5/2 G5/4 | F#5/2 D#5/2 A5/2 F#5/2 | B5/4 r/4'],
      play(k, s) { k.lead('surf', .15, 0, .1); k.bass('guitar', '0.037.a.', .3); k.bass('sub', '0.037.a.', .05); if (s.i) k.stab('organ', '...x..x.|......xx', .035, 52, -.3); k.drum('bongoA', 'x.xx..x.x.xx..xx', .15, .4); k.drum('bongoB', '....x.x.....x.x.', .2, .4); k.drum('shake', 'xxxxxxxxxxxxxxxx', .05, -.35); } },
    // Petit Bac : bossa légère, pour réfléchir sans stresser
    bac: { bpm: 122, bar: 8, wet: .28, form: 'aABA',
      A: ['DM7 Bm7 Em7 A7 DM7 F#m7 Em7 A7', 'F#5/3 E5/1 D5/2 A4/2 | r/1 D5/2 E5/1 F#5/4 | G5/3 F#5/1 E5/2 B4/2 | r/1 C#5/2 D5/1 E5/4 | F#5/3 A5/3 F#5/2 | E5/3 C#5/1 A4/4 | B4/2 D5/1 E5/1 G5/2 E5/2 | C#5/3 B4/1 A4/4'],
      B: ['GM7 A7 F#m7 Bm7 Em7 A7 DM7 DM7', 'B5/3 A5/1 G5/2 D5/2 | C#6/3 B5/1 A5/2 E5/2 | A5/3 E5/1 C#5/4 | D5/2 F#5/2 B5/4 | G5/1 F#5/1 E5/2 B4/2 E5/2 | E5/2 C#5/2 G5/3 E5/1 | F#5/6 E5/2 | D5/4 r/4'],
      play(k, s) { k.lead('vibes', .15, 0, .15); k.stab('nylon', 'x..x..x.|..x..x..', .11, 54, -.3); k.bass('bass', '0..77..0', .32); k.drum('shake', 'xxxxxxxxxxxxxxxx', .04, .3); k.drum('tock', 'x.....x.....x...|....x.....x.....', .06, -.3); k.drum('kick', 'x.....xxx.....xx', .13); } },
    // Patate chaude : panique à sept temps, clarinette et fanfare des Balkans, tic tac
    bombe: { bpm: 200, bar: 7, wet: .14, form: 'aABABA',
      A: ['D D Eb D Gm Cm Eb D', 'D5/1 Eb5/1 F#5/2 G5/1 F#5/1 Eb5/1 | D5/2 D5/2 r/3 | G5/1 F#5/1 Eb5/2 F#5/1 Eb5/1 D5/1 | F#5/2 A5/2 D5/3 | Bb5/1 A5/1 G5/2 A5/1 G5/1 F#5/1 | Eb5/2 G5/2 C6/3 | Bb5/1 A5/1 G5/1 F#5/1 Eb5/3 | D5/4 r/3'],
      B: ['Gm Gm Cm D Gm Cm D D', 'G5/2 G5/2 Bb5/3 | A5/1 Bb5/1 A5/1 G5/1 D5/3 | Eb5/1 G5/1 C6/2 Bb5/3 | A5/2 F#5/2 D5/3 | G5/1 A5/1 Bb5/1 C6/1 D6/3 | C6/1 Bb5/1 G5/1 Eb5/1 C5/3 | D5/1 Eb5/1 F#5/1 G5/1 A5/1 Bb5/1 C6/1 | D6/4 r/3'],
      play(k, s) { k.lead('clarinet', .13, 0, .1); if (s.i > 2) k.lead('clarinet', .05, -12, -.3); k.bass('tuba', '0.7.0..', .12); k.stab('horn', '.x.x.xx', .035, 55, -.3); k.drum('tick', 'x...x...x.....', .16, -.35); k.drum('tock', '..x...x.....x.', .13, .35); k.drum('dum', 'x...x...x.....', .13); k.drum('tek', '..x...x...x.xx', .12, .2); } },
    // Memory : calme de l'eau, kalimba à cinq temps, sans batterie
    memory: { bpm: 88, bar: 10, wet: .7, form: 'aABAB',
      A: ['EbM7 AbM7 Cm7 AbM7', 'G5/4 Bb5/6 | C6/4 Eb6/2 C6/4 | Bb5/6 G5/4 | Eb5/10'],
      B: ['Fm7 Cm7 AbM7 Bb', 'Ab5/4 C6/6 | Bb5/4 G5/6 | C6/2 Eb6/4 C6/4 | D6/6 F5/4'],
      play(k, s) { k.lead('rhodes', .12, 0, .2); k.arp('kalimba', [0, 2, 4, 1, 3, 5, 2, 4, 3, 1], .16, 60, -.25); k.chords('pad', .05, 51); } }
  };

  // ---------- Du papier au son ----------
  function play(c, def, cache, from, to) {
    const K = kit(c, def.wet, cache, from, to, def.tr), u = 60 / def.bpm / 2, R = def.bar; // une unité = une croche
    const parts = { A: def.A, B: def.B }; let bar = 0;
    const time = x => { const f = Math.floor(x); return (x + (def.swing && f % 2 ? def.swing * (1 - (x - f)) : 0)) * u; };
    [...def.form].forEach((L, i) => {
      const b = L.toUpperCase() === 'B', sung = L === L.toUpperCase(), [ch, mel] = parts[b ? 'B' : 'A'], cs = ch.split(' ').map(chord), m = melody(mel);
      const base = bar, near = (r, lo) => lo + ((r - lo) % 12 + 12) % 12;
      const note = (inst, x, n, d, v, p) => K.I[inst](time(x) + K.rnd() * .008, n, d * u * .94, v * (.9 + K.rnd() * .2), p);
      // Notes d'un accord rangées à partir de la hauteur lo
      const voic = (cd, lo) => { const v = []; for (let o = 0; v.length < 6; o++) for (const q of cd.q) v.push(near(cd.r, lo) + q + 12 * o); return v; };
      const close = (cd, lo) => cd.q.map(q => near((cd.r + q) % 12, lo)).sort((a, z) => a - z);
      const each = fn => cs.forEach((cd, n) => fn(cd, (base + n) * R, n));
      // « motif|autre motif » : une mesure sur deux
      const alt = (pat, n) => { const q = pat.split('|'); return q[n % q.length]; };
      const k = {
        lead(inst, v, tr = 0, p = 0) { if (!sung) return; let x = base * R; for (const [n, d] of m) { if (n != null) note(inst, x, n + tr, d, v * (x % R ? .92 : 1.05), p); x += d; } },
        // Motif répété pendant toute la section, même sans la mélodie
        ost(inst, str, v, p = 0) { const q = melody(str); for (let x = base * R; x < (base + cs.length) * R;) for (const [n, d] of q) { if (n != null) note(inst, x, n, d, v, p); x += d; } },
        // Bourdon : des notes tenues, mesure après mesure
        drone(inst, notes, v, p = 0) { each((cd, x) => notes.split(' ').forEach(n => note(inst, x, midi(n), R * 1.05, v, p))); },
        // Tremblement du bouzouki sur les notes longues
        trill(inst, v, tr = 0, p = 0) { if (!sung) return; let x = base * R; for (const [n, d] of m) { if (n != null) { if (d < 3) note(inst, x, n + tr, d + .5, v, p); else for (let q = 0; q < d * 2 - 1; q++) K.I[inst](time(x) + q * u / 2, n + tr, u * .8, v * (q ? .5 + .2 * Math.sin(q) : 1), p); } x += d; } },
        arp(inst, pat, v, lo, p) { each((cd, x) => { const w = voic(cd, lo); pat.forEach((q, j) => { if (q >= 0) note(inst, x + j, w[q], 3, v * (j ? .85 : 1.1), p); }); }); },
        stab(inst, pat, v, lo, p) { each((cd, x, n) => { const w = close(cd, lo); [...alt(pat, n)].forEach((q, j) => { if (q === 'x') w.forEach((n, g) => K.I[inst](time(x + j) + g * .009, n, u * .9, v * (.9 + K.rnd() * .2), p)); }); }); },
        chords(inst, v, lo, p) { each((cd, x) => close(cd, lo).forEach((n, g) => note(inst, x, n, R, v, p == null ? (g - 1) * .3 : p))); },
        // Basse : 0 = fondamentale, 3, 7, 6 (sixte), a (10) = intervalles au-dessus (adaptés à l'accord)
        bass(inst, pat, v) { each((cd, x) => { const r = near(cd.r, 33); [...pat].forEach((q, j) => { if (q === '.') return; let e = j + 1; while (e < pat.length && pat[e] === '.') e++; const iv = q === '0' ? 0 : q === '7' ? cd.q[2] : q === '3' ? cd.q[1] : q === '6' ? 9 : 10; note(inst, x + j, r + iv, e - j, v * (j ? .85 : 1), 0); }); }); },
        // Contrebasse qui marche : une note par temps, la dernière glisse vers l'accord suivant
        walk(inst, v) { each((cd, x, n) => { const r = near(cd.r, 33), nx = near((cs[n + 1] || cs[0]).r, 33), l = [r, r + cd.q[1], r + cd.q[2], nx + (nx > r + cd.q[2] ? -1 : 1)]; l.forEach((q, j) => note(inst, x + j * 2, q, 2, v * (j % 2 ? .85 : 1), 0)); }); },
        // Batterie en doubles croches : x = normal, X = accentué
        drum(name, pat, v, p, sw) { each((cd, x, n) => [...alt(pat, n)].forEach((q, j) => { if (q !== '.' && j < R * 2) K.hit(name, time(x + j / 2) + (sw ? 0 : K.rnd() * .004), v * (q === 'X' ? 1.6 : 1) * (.85 + K.rnd() * .3), p); })); }
      };
      def.play(k, { i, b });
      bar += cs.length;
    });
    return bar * R * u;
  }
  const length = def => [...def.form].reduce((n, L) => n + def[L.toUpperCase()][0].split(' ').length, 0) * def.bar * 60 / def.bpm / 2;
  // Calcule la boucle par tranches de 4 s ; la résonance de la fin est reversée au début pour que ça s'enchaîne sans coupure
  async function render(id, sr = 32000) {
    const def = T[id], L = length(def), n = Math.round(L * sr), out = [new Float32Array(n), new Float32Array(n)], cache = {}, step = 4, tail = 4.5;
    for (let a = 0; a < L; a += step) {
      const c = new OfflineAudioContext(2, (step + tail) * sr, sr); play(c, def, cache, a, a + step);
      const r = await c.startRendering(), o = Math.round(a * sr);
      for (let ch = 0; ch < 2; ch++) { const x = r.getChannelData(ch), y = out[ch]; for (let i = 0; i < x.length; i++) y[(o + i) % n] += x[i]; }
    }
    // Même volume ressenti pour tous les morceaux : les graves, que les téléphones ne rendent pas, comptent peu ; les pointes sont arrondies
    let sum = 0, peak = 0; const k = Math.exp(-2 * Math.PI * 200 / sr);
    for (const y of out) { let p = 0, h = 0, q = 0, w = 0; for (let i = 0; i < n; i++) { h = k * (h + y[i] - p); p = y[i]; w = k * (w + h - q); q = h; sum += w * w; } }
    const g = .085 / Math.sqrt(sum / (2 * n)), knee = .55;
    for (const y of out) for (let i = 0; i < n; i++) { const v = y[i] * g, a = Math.abs(v); y[i] = a > knee ? Math.sign(v) * (knee + (1 - knee) * Math.tanh((a - knee) / (1 - knee)) * .85) : v; peak = Math.max(peak, Math.abs(y[i])); }
    return { out, n, sr, peak };
  }
  return { T, melody, length, render };
})();
