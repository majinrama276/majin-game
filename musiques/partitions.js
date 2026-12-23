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
  function kit(c, wet, cache, from, to) {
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
      snap: [mix([hiss(70, .6), .6], [wood(1700, 60), .6]), .14], clap: [hiss(28, .5), .18], hoofA: [wood(760, 70), .1], hoofB: [wood(560, 62), .1], tick: [wood(2100, 110), .06], tock: [wood(1500, 100), .06], bongoA: [drum(420, 380, 22, .1), .2], bongoB: [drum(300, 265, 17, .1), .25]
    };
    const hit = (n, t, vol, pan) => shot(buf('d' + n, D[n][1], D[n][0]), t, vol, pan);
    // On ne joue que les notes de la tranche demandée (voir render)
    const cut = f => (t, ...a) => { if (t >= from && t < to) f(t - from, ...a); };
    for (const k in I) I[k] = cut(I[k]);
    return { I, hit: (n, t, vol, pan) => cut(t2 => hit(n, t2, vol, pan))(t), rnd };
  }

  // ---------- Partitions ----------
  const west = (bpm, drums) => ({ bpm, bar: 8, wet: .3, form: 'aABA',
    A: ['Am Am F G Am F E E', 'E5/3 A4/1 C5/2 E5/2 | D5/1 C5/1 A4/6 | F5/3 E5/1 C5/2 A4/2 | B4/2 D5/2 G4/4 | E5/3 A4/1 C5/2 E5/2 | A5/3 G5/1 F5/4 | E5/3 D5/1 B4/2 G#4/2 | E5/6 r/2'],
    B: ['C G Am Em F C E E', 'G5/3 E5/1 G5/2 C6/2 | B5/3 A5/1 G5/4 | A5/2 E5/2 C5/2 E5/2 | G5/6 E5/2 | F5/3 E5/1 F5/2 A5/2 | G5/4 E5/4 | G#5/3 F5/1 E5/2 D5/2 | E5/6 r/2'],
    play(k, s) {
      k.lead(s.i === 2 ? 'surf' : 'whistle', .13); if (s.i === 3) k.lead('guitar', .16, -12, -.3);
      k.arp('guitar', [0, 2, 1, 2, 3, 2, 1, 2], .24, 48, -.3); if (s.i) k.arp('banjo', drums ? [3, 1, 2, 1, 3, 1, 2, 1] : [-1, 1, -1, 2, -1, 1, -1, 2], .07, 60, .4);
      k.bass('bass', '0...7...', .34); if (s.b) k.chords('strings', .04, 57);
      k.drum('hoofA', '..x...x...x...x.', .16, .2); k.drum('hoofB', 'x...x...x...x...', .16, -.2); k.drum('brush', 'x.xxX.xxx.xxX.xx', .07); if (drums) { k.drum('kick', 'x.......x.x.....', .3); k.drum('snare', '....x.......x...', .1); k.drum('shake', 'x.x.x.x.x.x.x.x.', .06, .3); }
    } });
  const T = {
    // 8 Américain : désert au coucher du soleil, guitare et sifflement ; l'Extrême part au galop
    '8a': west(98, false), '8x': west(118, true),
    // Moon, la nuit : boîte à musique dans la brume ; le jour : valse du village
    moonN: { bpm: 80, bar: 6, wet: .75, form: 'aABA',
      A: ['Dm Bb Gm A Dm Bb A Dm', 'D5/2 F5/2 A5/2 | A5/3 G5/1 F5/2 | G5/2 Bb5/2 D5/2 | C#5/4 E5/2 | F5/2 E5/2 D5/2 | D5/2 F5/2 Bb5/2 | A5/3 G5/1 E5/2 | D5/6'],
      B: ['Gm Dm A Dm Gm Dm Bb A', 'Bb5/4 G5/2 | A5/4 F5/2 | G5/2 E5/2 C#5/2 | D5/4 A4/2 | G5/2 A5/2 Bb5/2 | A5/2 F5/2 D5/2 | F5/3 E5/1 D5/2 | E5/4 C#5/2'],
      play(k, s) { k.lead('box', .16, 0, .1); k.chords('strings', .06, 50); k.bass('sub', '0.....', .05); k.arp('harp', s.i ? [0, -1, 1, -1, 2, -1] : [0, -1, -1, -1, 2, -1], .09, 50, -.3); if (s.b) k.lead('flute', .04, -12, -.2); } },
    moonD: { bpm: 104, bar: 6, wet: .35, form: 'aABA',
      A: ['G C G D Em C D G', 'B4/2 D5/2 G5/2 | E5/3 D5/1 C5/2 | B4/2 D5/2 B4/2 | A4/4 D5/2 | G5/2 F#5/2 E5/2 | E5/2 G5/2 E5/2 | D5/3 C5/1 A4/2 | G4/6'],
      B: ['Em Bm C G Am G Am D', 'E5/2 G5/2 B5/2 | A5/2 F#5/2 D5/2 | E5/3 D5/1 C5/2 | D5/4 B4/2 | C5/2 E5/2 A5/2 | G5/3 F#5/1 D5/2 | E5/2 C5/2 A4/2 | D5/6'],
      play(k, s) { k.lead('flute', .12, 0, .2); k.arp('nylon', [0, 1, 2, 3, 2, 1], .24, 48, -.25); k.bass('bass', '0.....', .3); if (s.i > 1) k.chords('pad', .05, 55); k.drum('tamb', '....x...x...', .04, .3); } },
    // Kingdom : danse de la cour, luth, flûte à bec, tambour et cors
    emporio: { bpm: 104, bar: 8, wet: .4, form: 'aABABa',
      A: ['Dm C Dm Am Dm C Am Dm', 'D5/2 E5/1 F5/1 A5/2 F5/2 | G5/2 E5/1 F5/1 G5/2 E5/2 | F5/2 E5/1 D5/1 A4/2 D5/2 | E5/6 A4/2 | D5/2 E5/1 F5/1 A5/2 D6/2 | C6/2 A5/1 G5/1 E5/2 G5/2 | A5/2 E5/1 F5/1 E5/1 D5/1 C5/2 | D5/6 r/2'],
      B: ['F C G Dm F C Am Dm', 'A5/3 G5/1 F5/2 A5/2 | G5/3 F5/1 E5/2 G5/2 | B5/2 A5/1 G5/1 D5/2 G5/2 | F5/2 E5/1 D5/1 A4/4 | C6/3 A5/1 F5/2 A5/2 | G5/2 E5/1 F5/1 G5/4 | A5/1 G5/1 E5/1 F5/1 E5/2 C5/2 | D5/6 r/2'],
      play(k, s) { k.lead(s.i === 3 ? 'fiddle' : 'flute', s.i === 3 ? .07 : .12, 0, .15); if (s.i > 1) k.lead('lute', .1, -12, -.4); k.arp('lute', [0, -1, 2, 1, 3, -1, 2, 1], .14, 50, -.3); if (s.b) { k.chords('horn', .06, 50); k.arp('harp', [0, 1, 2, 3, 4, 3, 2, 1], .08, 62, .4); } k.bass('bass', '0...7...', .3); k.drum('low', s.i ? 'x.....x.x.......' : 'x.......x.......', .17); k.drum('tamb', '....x.......x.x.', .06, .3); } },
    // Cavalcade : la course, violon et accordéon au galop
    chevaux: { bpm: 176, bar: 6, wet: .22, form: 'aABABA',
      A: ['G G C D G C D G', 'D5/2 G5/1 B5/2 G5/1 | A5/1 G5/1 E5/1 D5/3 | E5/2 G5/1 C6/2 B5/1 | A5/3 F#5/3 | D5/2 G5/1 B5/2 G5/1 | C6/1 B5/1 A5/1 G5/2 E5/1 | D5/1 E5/1 F#5/1 A5/2 F#5/1 | G5/5 r/1'],
      B: ['Em C G D Em C D D', 'B5/2 B5/1 B5/1 A5/1 G5/1 | C6/2 G5/1 E5/3 | D5/1 G5/1 B5/1 D6/2 B5/1 | A5/6 | G5/2 F#5/1 E5/2 B4/1 | E5/1 F#5/1 G5/1 C6/2 A5/1 | A5/1 B5/1 A5/1 F#5/1 E5/1 D5/1 | D5/3 D6/2 r/1'],
      play(k, s) { k.lead(s.b ? 'accordion' : 'fiddle', .09, 0, .15); if (s.i > 3) k.lead('flute', .06, 12, -.3); k.stab('banjo', '.xx.xx', .07, 55, -.35); k.stab('accordion', '..x..x', .025, 55, .3); k.bass('bass', '0..7..', .34); k.drum('hoofA', 'x...x.x...x.', .15, .2); k.drum('hoofB', '..x.....x...', .15, -.2); k.drum('kick', 'x.....x.....', .2); if (s.i) k.drum('brush', '......X.....', .14); if (s.i > 1) k.drum('tamb', '....x.....x.', .06, .3); } },
    // Black Zitoun : terrasse au bord de la mer, la nuit ; bouzouki et darbouka
    blackzitoun: { bpm: 94, bar: 8, wet: .35, form: 'aABA',
      A: ['E E F E Am G F E', 'E5/1 F5/1 G#5/2 F5/1 E5/1 B4/2 | E5/3 F5/1 E5/4 | A5/2 G#5/1 A5/1 C6/2 A5/2 | G#5/2 F5/1 G#5/1 E5/4 | A5/2 B5/1 C6/1 B5/2 A5/2 | B5/2 A5/1 G5/1 D5/4 | A5/2 G5/1 F5/1 C5/2 F5/2 | E5/3 F5/1 E5/4'],
      B: ['Am Dm G C Dm Am F E', 'E5/2 A5/2 C6/2 B5/1 A5/1 | A5/3 F5/1 D5/4 | D5/2 G5/2 B5/2 A5/1 G5/1 | G5/3 E5/1 C5/4 | F5/2 E5/1 D5/1 F5/2 A5/2 | E5/2 C5/2 A4/4 | C6/2 A5/1 F5/1 A5/2 G#5/1 A5/1 | G#5/3 F5/1 E5/4'],
      play(k, s) { k.trill('oud', .2, 0, .15); if (s.i > 1) k.lead('flute', .05, -12, -.3); k.arp('nylon', [0, 2, 1, 2, 3, 1, 2, 1], .13, 48, -.3); k.bass('bass', '0..0..7.', .32); if (s.b) k.chords('pad', .06, 55); k.drum('dum', 'x.......x.......', .3); k.drum('tek', '..x...x.....x...', .16, .25); if (s.i) k.drum('tek', '.......x.x....xx', .06, .3); k.drum('shake', 'x.x.x.x.x.x.x.x.', .04, -.3); } },
    // Bar-Ratin : cabaret de rats, swing à la trompette bouchée
    baratin: { bpm: 138, bar: 8, swing: .3, wet: .22, form: 'aABABA',
      A: ['Cm7 Fm7 Dh G7 Cm7 Ab7 G7 Cm6', 'r/1 G4/1 C5/1 Eb5/1 G5/3 Eb5/1 | F5/1 Eb5/1 C5/2 Ab4/2 r/2 | r/1 D5/1 F5/1 Ab5/1 G5/2 F5/2 | D5/1 Eb5/1 D5/1 B4/1 G4/2 r/2 | r/1 G4/1 C5/1 Eb5/1 G5/3 Bb5/1 | Ab5/2 Gb5/1 Eb5/1 C5/2 r/2 | r/1 B4/1 D5/1 F5/1 Eb5/1 D5/1 B4/2 | C5/4 r/4'],
      B: ['Fm7 Bb7 EbM7 AbM7 Dh G7 Cm7 G7', 'C6/3 Ab5/1 F5/2 Ab5/2 | Bb5/3 Ab5/1 F5/2 D5/2 | G5/3 F5/1 Eb5/2 Bb4/2 | C5/2 Eb5/2 G5/2 r/2 | Ab5/3 F5/1 D5/2 F5/2 | G5/2 F5/1 D5/1 B4/2 D5/2 | Eb5/1 D5/1 C5/1 G4/1 Eb5/2 C5/2 | D5/2 B4/2 G4/2 r/2'],
      play(k, s) { k.lead(s.i === 3 ? 'clarinet' : s.b ? 'vibes' : 'trumpet', s.b && s.i !== 3 ? .15 : .085, 0, .15); k.walk('bass', .4); k.stab('piano', '..x..x..|...x..x.', .06, 58, -.3); k.drum('ride', 'x...x.x.x...x.x.', .09, .3, true); k.drum('brush', '....X.......X...', .16); k.drum('kick', 'x.......x.......', .12); } },
    // Hunter of Zitoun : l'île, marimba et tambours, la menace rôde
    chasse: { bpm: 112, bar: 8, wet: .35, form: 'aABA',
      A: ['Dm Dm Bb C Dm Gm A A', 'A4/1 D5/1 F5/2 E5/1 D5/1 A4/2 | r/1 D5/1 F5/1 G5/1 A5/4 | Bb5/2 A5/1 F5/1 D5/2 F5/2 | G5/3 E5/1 C5/4 | A4/1 D5/1 F5/2 E5/1 D5/1 F5/2 | G5/2 Bb5/2 D6/2 Bb5/2 | A5/3 G5/1 E5/2 C#5/2 | E5/6 r/2'],
      B: ['F C Gm Dm Bb C A A', 'C6/3 A5/1 F5/2 A5/2 | G5/3 E5/1 C5/2 E5/2 | D5/2 G5/2 Bb5/3 A5/1 | A5/6 F5/2 | D6/3 C6/1 Bb5/2 F5/2 | E5/2 G5/2 C6/2 Bb5/2 | A5/2 C#6/2 E6/2 C#6/2 | A5/6 r/2'],
      play(k, s) { k.lead('flute', .11, 0, .1); k.arp('marimba', [0, 2, 3, 2, 1, 2, 3, 2], .15, 50, -.3); k.bass('sub', '0..0..0.', .07); k.bass('bass', '0..0..0.', .26); if (s.i > 1) k.chords(s.b ? 'horn' : 'strings', .05, 50); k.drum('low', 'x.....x...x.....', .17); k.drum('tom', '............x.x.', .16, -.3); k.drum('bongoA', '..x..x....x..x..', .1, .35); k.drum('shake', 'x.xxx.xxx.xxx.xx', .05, -.35); } },
    // Quiz : plateau télé, suspense et projecteurs
    quiz: { bpm: 122, bar: 8, wet: .2, form: 'aABA',
      A: ['Am Am F F Dm Dm E E', 'A5/1 r/1 A5/1 E5/1 r/1 C5/1 E5/2 | r/1 A5/1 r/1 B5/1 C6/2 A5/2 | F5/1 r/1 F5/1 C5/1 r/1 A4/1 C5/2 | r/1 F5/1 r/1 G5/1 A5/2 F5/2 | D5/1 r/1 D5/1 A4/1 r/1 F5/1 A5/2 | r/1 A5/1 r/1 G5/1 F5/2 D5/2 | E5/1 r/1 G#5/1 B5/1 r/1 G#5/1 E5/2 | B5/2 r/2 E5/1 r/3'],
      B: ['F G Am C F G E E', 'A5/3 G5/1 F5/2 C5/2 | B5/3 A5/1 G5/2 D5/2 | C6/3 B5/1 A5/2 E5/2 | G5/6 r/2 | A5/2 C6/2 A5/2 F5/2 | B5/2 D6/2 B5/2 G5/2 | G#5/2 B5/2 E6/2 B5/2 | E6/2 r/2 E5/1 r/3'],
      play(k, s) { k.lead('synth', .13, 0, .1); if (s.b) k.lead('glock', .06, 0, -.3); k.bass('pulse', '00000000', .09); k.chords('pad', .05, 55); k.drum('kick', 'x...x...x...x...', .13); k.drum('hat', '..x...x...x...x.', .07, .25); if (s.i) k.drum('clap', '....x.......x...', .1); k.drum('tick', 'x.......x.......', .06, -.4); k.drum('tock', '....x.......x...', .06, .4); } },
    // Pendu : sur la pointe des pieds, cordes pincées
    pendu: { bpm: 106, bar: 8, wet: .3, form: 'AABA',
      A: ['Gm Gm Cm D Gm Eb D7 Gm', 'G4/1 r/1 Bb4/1 r/1 D5/1 r/1 Bb4/1 r/1 | A4/1 Bb4/1 A4/1 F#4/1 G4/2 r/2 | C5/1 r/1 Eb5/1 r/1 G5/1 r/1 Eb5/1 r/1 | D5/1 Eb5/1 D5/1 C5/1 A4/2 r/2 | G4/1 r/1 Bb4/1 r/1 D5/1 r/1 G5/1 r/1 | G5/1 F5/1 Eb5/1 D5/1 Eb5/2 r/2 | C5/1 r/1 A4/1 r/1 F#4/1 r/1 A4/1 r/1 | G4/2 r/6'],
      B: ['Eb Bb Cm Gm Eb Cm D D', 'Bb5/3 G5/1 Eb5/2 r/2 | F5/3 D5/1 Bb4/2 r/2 | G5/1 r/1 Eb5/1 r/1 C5/1 r/1 Eb5/2 | D5/4 r/4 | Bb4/1 r/1 Eb5/1 r/1 G5/2 Bb5/2 | Ab5/1 G5/1 Eb5/1 C5/1 G5/2 r/2 | F#5/1 r/1 A5/1 r/1 C6/1 r/1 A5/1 r/1 | D5/2 r/6'],
      play(k, s) { k.lead(s.b ? 'clarinet' : 'pizz', s.b ? .075 : .34, 0, .1); if (s.i === 1 || s.i === 3) k.lead('glock', .05, 12, .3); k.stab('pizz', '..x...x.', .13, 55, -.3); k.bass('bass', '0...7...', .32); k.drum('tick', 'x...x...x...x...', .05, .3); k.drum('tock', '..x...x...x...x.', .04, -.3); if (s.i) k.drum('brush', '....x.......x...', .06); } },
    // Dessine et devine : atelier joyeux, ukulélé et carillon
    dessin: { bpm: 116, bar: 8, wet: .22, form: 'aABA',
      A: ['C Am F G C Em G7 C', 'G5/2 E5/1 G5/1 C6/2 G5/2 | A5/2 E5/1 C5/1 E5/4 | F5/2 A5/1 C6/1 A5/2 F5/2 | G5/3 D5/1 D5/4 | G5/2 E5/1 G5/1 C6/2 E6/2 | D6/2 B5/1 G5/1 B5/4 | B5/2 A5/1 G5/1 D5/2 F5/2 | C6/4 r/4'],
      B: ['F C G Am F C D7 G', 'A5/1 C6/1 r/1 A5/1 F5/2 r/2 | G5/1 C6/1 r/1 G5/1 E5/2 r/2 | D5/1 G5/1 r/1 B5/1 D6/2 B5/2 | C6/4 A5/4 | A5/1 C6/1 r/1 A5/1 F5/2 r/2 | G5/1 C6/1 r/1 G5/1 E5/2 C5/2 | D5/2 F#5/2 A5/2 C6/2 | B5/4 G5/2 r/2'],
      play(k, s) { k.lead(s.b ? 'whistle' : 'glock', s.b ? .11 : .13, 0, .15); if (s.i === 3) k.lead('whistle', .06, 0, -.2); k.stab('uke', 'x.xx.xxx', .15, 60, -.3); k.bass('bass', '0...7...', .32); k.drum('kick', 'x.......x.......', .2); k.drum('clap', '....x.......x...', s.i ? .09 : .04); k.drum('shake', 'x.x.x.x.x.x.x.x.', .06, .3); } },
    // L'Intrus : salon feutré, qui ment ?
    intrus: { bpm: 88, bar: 8, swing: .18, wet: .4, form: 'aABA',
      A: ['Fm7 Fm7 DbM7 C7 Fm7 Bbm7 C7 Fm7', 'C5/3 Ab4/1 F4/4 | r/2 Ab4/1 Bb4/1 C5/2 Eb5/2 | F5/3 Eb5/1 C5/2 Ab4/2 | G4/2 Bb4/2 C5/4 | C5/3 Eb5/1 F5/2 Ab5/2 | Ab5/1 F5/1 Db5/2 Bb4/4 | G4/2 Bb4/1 Db5/1 C5/2 E4/2 | F4/6 r/2'],
      B: ['DbM7 Eb Cm7 Fm7 Bbm7 C7 Fm7 C7', 'Ab5/3 F5/1 Db5/2 F5/2 | G5/3 Eb5/1 Bb4/4 | Eb5/2 D5/1 C5/1 G4/2 C5/2 | Ab4/2 C5/2 F5/4 | Db5/2 F5/2 Ab5/2 F5/2 | E5/2 G5/2 Bb5/3 G5/1 | Ab5/2 F5/2 C5/4 | Bb4/2 G4/2 E4/4'],
      play(k, s) { k.lead('vibes', .15, 0, .15); if (s.b) k.lead('trumpet', .03, -12, -.2); k.stab('rhodes', 'x..x....', .07, 53, -.25); k.walk('bass', .34); k.drum('snap', '....x.......x...', .12, .25); k.drum('brush', 'x...X.x.x...X.x.', .06, 0, true); } },
    // Les Indics : planque d'espions, guitare qui tremble et bongos
    indics: { bpm: 128, bar: 8, wet: .3, form: 'aABA',
      A: ['Em Em Am Em C B7 Em Em', 'E4/2 G4/1 B4/1 D5/2 B4/2 | A4/1 G4/1 E4/6 | A4/2 C5/1 E5/1 G5/2 E5/2 | D5/1 B4/1 G4/6 | E5/3 D5/1 C5/2 G4/2 | D#5/3 C5/1 B4/2 F#4/2 | E4/1 F#4/1 G4/1 B4/1 E5/4 | r/8'],
      B: ['Am D G C Am Em B7 B7', 'C5/4 E5/4 | F#5/3 E5/1 D5/4 | B4/4 D5/4 | E5/3 D5/1 C5/4 | A5/3 G5/1 E5/2 C5/2 | B4/2 E5/2 G5/4 | F#5/2 D#5/2 A5/2 F#5/2 | B5/4 r/4'],
      play(k, s) { k.lead('surf', .15, 0, .1); if (s.b) k.lead('vibes', .06, 0, -.3); k.bass('bass', '0.037.a.', .36); if (s.i) k.stab('rhodes', '...x..x.', .05, 55, -.3); if (s.b) k.chords('strings', .035, 55); k.drum('bongoA', 'x.x...x.x.x...xx', .09, .35); k.drum('bongoB', '....x.......x...', .13, .35); k.drum('hat', 'x...x...x...x...', .05, -.3); k.drum('kick', 'x.....x.x.......', .2); k.drum('snap', '....x.......x...', .07, -.2); } },
    // Petit Bac : bossa légère, pour réfléchir sans stresser
    bac: { bpm: 122, bar: 8, wet: .28, form: 'aABA',
      A: ['DM7 Bm7 Em7 A7 DM7 F#m7 Em7 A7', 'F#5/3 E5/1 D5/2 A4/2 | r/1 D5/2 E5/1 F#5/4 | G5/3 F#5/1 E5/2 B4/2 | r/1 C#5/2 D5/1 E5/4 | F#5/3 A5/3 F#5/2 | E5/3 C#5/1 A4/4 | B4/2 D5/1 E5/1 G5/2 E5/2 | C#5/3 B4/1 A4/4'],
      B: ['GM7 A7 F#m7 Bm7 Em7 A7 DM7 DM7', 'B5/3 A5/1 G5/2 D5/2 | C#6/3 B5/1 A5/2 E5/2 | A5/3 E5/1 C#5/4 | D5/2 F#5/2 B5/4 | G5/1 F#5/1 E5/2 B4/2 E5/2 | E5/2 C#5/2 G5/3 E5/1 | F#5/6 E5/2 | D5/4 r/4'],
      play(k, s) { k.lead(s.b ? 'vibes' : 'flute', s.b ? .13 : .1, 0, .15); k.stab('nylon', 'x..x..x.|..x..x..', .11, 54, -.3); k.bass('bass', '0..77..0', .32); k.drum('shake', 'xxxxxxxxxxxxxxxx', .04, .3); k.drum('tock', 'x.....x.....x...|....x.....x.....', .06, -.3); k.drum('kick', 'x.....xxx.....xx', .13); } },
    // Patate chaude : tic, tac, ça va exploser
    bombe: { bpm: 148, bar: 8, wet: .18, form: 'aABA',
      A: ['Am Am E E Am Dm E Am', 'A4/1 C5/1 E5/1 C5/1 A4/1 C5/1 E5/2 | F5/1 E5/1 D#5/1 E5/1 C5/2 r/2 | G#4/1 B4/1 E5/1 B4/1 G#4/1 B4/1 E5/2 | F5/1 E5/1 D5/1 B4/1 G#4/2 r/2 | A4/1 C5/1 E5/1 A5/1 E5/1 C5/1 A4/2 | D5/1 F5/1 A5/1 F5/1 D5/2 r/2 | E5/1 D5/1 B4/1 G#4/1 B4/1 D5/1 E5/2 | A4/2 r/2 A5/1 r/3'],
      B: ['F C Dm Am F Dm E E', 'C5/1 r/1 F5/1 r/1 A5/1 G5/1 F5/2 | E5/1 r/1 G5/1 r/1 C6/2 r/2 | D5/1 r/1 F5/1 r/1 A5/1 G5/1 F5/2 | E5/1 r/1 C5/1 r/1 A4/2 r/2 | A5/1 A5/1 r/1 A5/1 C6/2 A5/2 | F5/1 F5/1 r/1 F5/1 A5/2 F5/2 | E5/1 F5/1 G#5/1 A5/1 B5/1 C6/1 D6/1 B5/1 | E6/2 r/2 E5/2 r/2'],
      play(k, s) { k.lead(s.b ? 'trumpet' : 'clarinet', .08, 0, .1); if (s.i > 1) k.lead('pizz', .16, 0, -.3); k.stab('pizz', '.x.x.x.x', .13, 57, -.3); k.bass('bass', '0.7.0.7.', .32); k.drum('tick', 'x...x...x...x...', .14, -.35); k.drum('tock', '..x...x...x...x.', .11, .35); k.drum('kick', 'x...x...x...x...', .17); if (s.i) k.drum('snare', '..x...x...x...xx', .05); } },
    // Memory : valse de velours, célesta et harpe
    memory: { bpm: 98, bar: 6, wet: .5, form: 'aABA',
      A: ['F Dm Gm C F Bb C F', 'C5/2 F5/2 A5/2 | A5/3 G5/1 F5/2 | Bb5/2 A5/1 G5/1 D5/2 | G5/4 E5/2 | C5/2 F5/2 C6/2 | D6/2 C6/1 Bb5/1 F5/2 | G5/2 Bb5/2 E5/2 | F5/4 r/2'],
      B: ['Bb C Am Dm Gm C F C', 'D6/3 C6/1 Bb5/2 | C6/3 Bb5/1 G5/2 | A5/2 C6/2 E5/2 | F5/4 D5/2 | G5/2 Bb5/2 D6/2 | E6/3 D6/1 C6/2 | A5/2 C6/2 F5/2 | G5/4 r/2'],
      play(k, s) { k.lead('box', .14, 0, .15); k.arp('harp', [0, 2, 3, 4, 3, 2], .13, 48, -.3); k.bass('bass', '0.....', .26); k.chords('pad', .06, 55); if (s.i === 3) k.lead('flute', .05, -12, -.2); } }
  };

  // ---------- Du papier au son ----------
  function play(c, def, cache, from, to) {
    const K = kit(c, def.wet, cache, from, to), u = 60 / def.bpm / 2, R = def.bar; // une unité = une croche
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
        // Tremblement du bouzouki sur les notes longues
        trill(inst, v, tr = 0, p = 0) { if (!sung) return; let x = base * R; for (const [n, d] of m) { if (n != null) { if (d < 3) note(inst, x, n + tr, d + .5, v, p); else for (let q = 0; q < d * 2 - 1; q++) K.I[inst](time(x) + q * u / 2, n + tr, u * .8, v * (q ? .5 + .2 * Math.sin(q) : 1), p); } x += d; } },
        arp(inst, pat, v, lo, p) { each((cd, x) => { const w = voic(cd, lo); pat.forEach((q, j) => { if (q >= 0) note(inst, x + j, w[q], 3, v * (j ? .85 : 1.1), p); }); }); },
        stab(inst, pat, v, lo, p) { each((cd, x, n) => { const w = close(cd, lo); [...alt(pat, n)].forEach((q, j) => { if (q === 'x') w.forEach((n, g) => K.I[inst](time(x + j) + g * .009, n, u * .9, v * (.9 + K.rnd() * .2), p)); }); }); },
        chords(inst, v, lo, p) { each((cd, x) => close(cd, lo).forEach((n, g) => note(inst, x, n, R, v, p == null ? (g - 1) * .3 : p))); },
        // Basse : 0 = fondamentale, 3, 7, a (10) = intervalles au-dessus (adaptés à l'accord)
        bass(inst, pat, v) { each((cd, x) => { const r = near(cd.r, 33); [...pat].forEach((q, j) => { if (q === '.') return; let e = j + 1; while (e < pat.length && pat[e] === '.') e++; const iv = q === '0' ? 0 : q === '7' ? cd.q[2] : q === '3' ? cd.q[1] : 10; note(inst, x + j, r + iv, e - j, v * (j ? .85 : 1), 0); }); }); },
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
