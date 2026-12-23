// =====================================================================
// Lecteur des musiques d'ambiance : une par jeu, dans son univers, en boucle et à volume bas.
// Les morceaux sont des compositions originales : partitions et enregistrement dans le dossier musiques/.
// Le fichier d'un jeu n'est téléchargé qu'en ouvrant ce jeu, et jamais si la musique est coupée.
// =====================================================================
const MUS = (() => {
  const LEN = /*DUREES*/{}; // durée exacte de chaque boucle (musiques/durees.json, ajouté par build.js)
  // ---------- Lecture ----------
  const VOL = .4; let cur = null, node = null, bufs = {}, busy = false, touched = false;
  const on = () => settings.sound !== false && settings.music !== false;
  function want() {
    if (!V || !on() || document.hidden || paused) return null;
    const g = V.game || '8a';
    if (g === 'moon') return $('#moonview').hidden || V.ph === 'over' ? null : ambWant === 'night' ? 'moonN' : 'moonD';
    if (g === '8a') return document.body.classList.contains('in8') ? (V.va === 'extreme' ? '8x' : '8a') : null;
    if (g === 'emporio' && settings.emMusic === false) return null;
    return LEN[g] && !$('#partyview').hidden ? g : null;
  }
  function stop() {
    const o = node; cur = null; node = null; if (!o) return;
    try { const t = actx.currentTime; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .25); o.s.stop(t + 1.5); } catch (e) {}
  }
  function start(id, b) {
    const c = ambCtx(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true;
    // Le fichier déborde un peu de chaque côté de la boucle : les décalages du mp3 ne s'entendent pas au raccord
    s.loopStart = .15; s.loopEnd = .15 + LEN[id];
    g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(VOL, c.currentTime + 1.5);
    s.connect(g); g.connect(c.destination); s.start(0, .15); cur = id; node = { s, g };
  }
  function tick() {
    const w = want();
    if (cur && cur !== w) stop();
    if (!w || cur === w || busy || !touched) return;
    if (bufs[w]) { try { start(w, bufs[w]); } catch (e) {} return; }
    busy = true;
    // On ne garde que les morceaux du jeu en cours (Moon en a deux) pour ménager la mémoire
    if (!(w.startsWith('moon') && Object.keys(bufs).every(k => k.startsWith('moon')))) bufs = {};
    fetch('musiques/' + w + '.mp3?v=' + LEN[w]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(a => new Promise((ok, ko) => { ambCtx().decodeAudioData(a, ok, ko); })).then(b => { bufs[w] = b; busy = false; tick(); })
      .catch(e => { console.warn('Musique', w, e); setTimeout(() => { busy = false; }, 15000); });
  }
  function label() { const b = $('#musbtn'); if (!b) return; const y = settings.music !== false; b.classList.toggle('off', !y); b.setAttribute('aria-pressed', y); b.title = y ? 'Couper la musique' : 'Remettre la musique'; b.setAttribute('aria-label', b.title); }
  // Un seul réglage pour tous les jeux ; le bouton « Musique » de Kingdom fait la même chose
  function toggle() {
    const inK = V && V.game === 'emporio', y = settings.music === false || (inK && settings.emMusic === false);
    settings.music = y; if (y) settings.emMusic = true;
    if (y && settings.sound === false) { settings.sound = true; soundLabel(); }
    saveSettings(); label(); tick();
    const k = $('#emmusic'); if (k) k.classList.toggle('off', !y);
  }
  // Les navigateurs n'autorisent le son qu'après un premier geste
  const wake = () => { touched = true; if (actx && actx.state === 'suspended' && on()) actx.resume(); tick(); };
  document.addEventListener('pointerdown', wake, true); document.addEventListener('keydown', wake, true);
  document.addEventListener('visibilitychange', tick);
  document.addEventListener('click', e => { if (e.target.closest('#musbtn')) toggle(); });
  setInterval(tick, 700); setTimeout(label, 0);
  return { toggle, get now() { return cur; } };
})();
